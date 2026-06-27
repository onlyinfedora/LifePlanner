/**
 * Life Planner Orchestration Controller
 */

import { useState, useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, onSnapshot, collection, query, where, addDoc, setDoc, updateDoc } from "firebase/firestore";
import { auth, db } from "./services/firebase";
import { Task, UserProfile } from "./types";
import { requestNotificationPermission, showBrowserNotification } from "./services/notification";
import { motion, AnimatePresence } from "motion/react";

// Components
import Auth from "./components/Auth";
import Sidebar from "./components/Sidebar";
import Dashboard from "./components/Dashboard";
import Plans from "./components/Plans";
import CalendarView from "./components/CalendarView";
import Statistics from "./components/Statistics";
import Profile from "./components/Profile";
import Settings from "./components/Settings";
import OverdueAlerts from "./components/OverdueAlerts";
import LifeReplay from "./components/LifeReplay";
import { THEME_PRESETS, VisualStyleTheme } from "./utils/theme";

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [currentView, setCurrentView] = useState<"home" | "plans" | "calendar" | "statistics" | "profile" | "settings" | "replay">("home");
  const [theme, setTheme] = useState<VisualStyleTheme>("indigo-modern");
  const [language, setLanguage] = useState<"vi" | "en">("vi");
  const [initializing, setInitializing] = useState(true);

  // Keep track of notified task IDs in current session to prevent alerts fatigue
  const [alertedTasks, setAlertedTasks] = useState<Set<string>>(new Set());

  // 1. Firebase Auth listener and subsequent listeners instantiation
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (authUser) => {
      if (authUser) {
        setUser(authUser);
        
        // Setup user profile document listener
        const userDocRef = doc(db, "users", authUser.uid);
        const unsubscribeUser = onSnapshot(userDocRef, (docSnap) => {
          if (docSnap.exists()) {
            setUserProfile({ uid: authUser.uid, ...docSnap.data() } as UserProfile);
          } else {
            // fallback profile in case profile registration is delayed
            setUserProfile({
              uid: authUser.uid,
              email: authUser.email || "",
              fullName: authUser.displayName || "Người lập kế hoạch",
              avatar: "🦊 Cáo Trí Tuệ",
              createdAt: new Date().toISOString()
            });
          }
        });

        // Setup real-time Tasks listener
        const tasksQuery = query(collection(db, "tasks"), where("userId", "==", authUser.uid));
        const unsubscribeTasks = onSnapshot(tasksQuery, (snapshot) => {
          const loadedTasks = snapshot.docs.map(docSnap => ({
            id: docSnap.id,
            ...docSnap.data()
          })) as any[];
          
          setTasks(loadedTasks);
        });

        // Setup settings theme and language listener
        const settingsDocRef = doc(db, "settings", authUser.uid);
        const unsubscribeSettings = onSnapshot(settingsDocRef, (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            if (data.theme) {
              setTheme(data.theme as VisualStyleTheme);
            }
            if (data.language) {
              setLanguage(data.language as "vi" | "en");
            }
          }
        });

        return () => {
          unsubscribeUser();
          unsubscribeTasks();
          unsubscribeSettings();
        };

      } else {
        setUser(null);
        setUserProfile(null);
        setTasks([]);
        setInitializing(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  // 2. Clear initial load once profile loads
  useEffect(() => {
    if (user && userProfile) {
      setInitializing(false);
    } else if (!user) {
      setInitializing(false);
    }
  }, [user, userProfile]);

  // 3. System Theme Application Loop (adds .dark to Cyberpunk or Luxury gold)
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("dark");

    if (theme === "cyberpunk-neon" || theme === "luxury-gold") {
      root.classList.add("dark");
    }
  }, [theme]);

  // 4. Request Notifications triggers on login
  useEffect(() => {
    if (user) {
      requestNotificationPermission();
    }
  }, [user]);

  // 4.5. Cleanup old memory images for the new year (2027)
  useEffect(() => {
    if (!user || tasks.length === 0) return;
    
    const cleanedFlag = sessionStorage.getItem("hasCleanedUp2027");
    if (cleanedFlag === "true") return;
    
    const runCleanup = async () => {
      const today = new Date();
      if (today >= new Date("2027-01-02T00:00:00")) {
        const batchUpdates = tasks.filter(t => t.completionImage && t.completedAt && t.completedAt.startsWith("2026"));
        if (batchUpdates.length > 0) {
          for (const t of batchUpdates) {
             try {
               const taskRef = doc(db, "tasks", t.id);
               await updateDoc(taskRef, { completionImage: null });
             } catch (e) {
               console.error("Cleanup error:", e);
             }
          }
        }
      }
      sessionStorage.setItem("hasCleanedUp2027", "true");
    };
    
    runCleanup();
  }, [user, tasks.length > 0]);

  // 5. Precise time reminder checking (runs every 15 seconds)
  useEffect(() => {
    if (!user || !tasks.length) return;

    const reminderTimer = setInterval(() => {
      const now = new Date();
      const todayStr = now.toISOString().split("T")[0];
      const currentTimeStr = now.toLocaleTimeString("vi-VN", { hour12: false, hour: "2-digit", minute: "2-digit" });

      tasks.forEach((t) => {
        // Calculate minutes difference
        if (t.completed || alertedTasks.has(t.id) || t.startDate !== todayStr) return;

        try {
          const [taskHr, taskMin] = t.startTime.split(":").map(Number);
          const taskTimeMinutes = taskHr * 60 + taskMin;
          const currentTimeMinutes = now.getHours() * 60 + now.getMinutes();

          // Trigger on exact timing alert
          if (taskTimeMinutes === currentTimeMinutes) {
            showBrowserNotification(
              `🔔 Kế Hoạch Sắp Bắt Đầu!`, 
              `Nhiệm vụ "${t.title}" của bạn đang đúng giờ diễn ra (${t.startTime}). Hãy chuẩn bị sẵn sàng!`
            );
            setAlertedTasks((prev) => new Set([...prev, t.id]));
          }
          
          // Trigger if warning is valid (for instance, 15 minutes before)
          const warningMinutes = 15;
          if (taskTimeMinutes - currentTimeMinutes === warningMinutes) {
            showBrowserNotification(
              `⏰ Kế Hoạch Chuẩn Bị Bắt Đầu (Trước ${warningMinutes} phút)`, 
              `Chuẩn bị tiến hành: "${t.title}" lúc ${t.startTime}.`
            );
            setAlertedTasks((prev) => new Set([...prev, t.id]));
          }

          // Warning for overdue tasks
          if (currentTimeMinutes - taskTimeMinutes === 60) { // 1h overdue
            showBrowserNotification(
              `🚨 Cảnh Báo Quá Hạn`,
              `Kế hoạch "${t.title}" từ lúc ${t.startTime} hôm nay vẫn chưa được đánh dấu hoàn thành.`
            );
            setAlertedTasks((prev) => new Set([...prev, t.id]));
          }

        } catch (err) {
          // fail-safely bypass parsing exceptions for empty date format margins
        }
      });
    }, 15000);

    return () => clearInterval(reminderTimer);
  }, [user, tasks, alertedTasks]);

  // Reload profile helper
  const handleRefreshProfile = () => {
    if (!user) return;
    // Tigger state reload implicitly by rechecking snapshots
  };

  // Add Task callback triggered from Dashboard
  const handleQuickAddTask = async (taskTitle: string) => {
    if (!user?.uid) return;
    try {
      const today = new Date().toISOString().split("T")[0];
      const payload = {
        userId: user.uid,
        title: taskTitle,
        details: "Được thêm nhanh trực tiếp từ bảng điều khiển Dashboard",
        category: "Cá nhân",
        priority: "Bình thường",
        startDate: today,
        endDate: today,
        startTime: "09:00",
        endTime: "10:00",
        completed: false,
        createdAt: new Date().toISOString()
      };
      await addDoc(collection(db, "tasks"), payload);
    } catch (err) {
      console.error(err);
    }
  };

  const handleThemeChange = async (newTheme: VisualStyleTheme) => {
    setTheme(newTheme);
    if (user?.uid) {
      try {
        await setDoc(doc(db, "settings", user.uid), {
          theme: newTheme,
          language: language
        }, { merge: true });
      } catch (err) {
        console.error("Failed to save theme in Firestore settings:", err);
      }
    }
  };

  const handleLanguageChange = async (newLang: "vi" | "en") => {
    setLanguage(newLang);
    if (user?.uid) {
      try {
        await setDoc(doc(db, "settings", user.uid), {
          theme: theme,
          language: newLang
        }, { merge: true });
      } catch (err) {
        console.error("Failed to save language in Firestore settings:", err);
      }
    }
  };

  const handleAuthSuccess = (authenticatedUser: any) => {
    setUser(authenticatedUser);
  };

  if (initializing) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center font-sans">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-indigo-600 border-solid mx-auto"></div>
          <p className="text-slate-650 dark:text-slate-350 text-sm font-bold">LifePlanner - Đang tải tài liệu kế hoạch...</p>
        </div>
      </div>
    );
  }

  // Not logged in -> Show Authentication View
  if (!user) {
    return <Auth onSuccess={handleAuthSuccess} />;
  }

  // View Router Render controller
  const renderMainContent = () => {
    switch (currentView) {
      case "plans":
        return <Plans userProfile={userProfile} tasks={tasks} language={language} theme={theme} />;
      case "calendar":
        return <CalendarView userProfile={userProfile} tasks={tasks} language={language} theme={theme} />;
      case "statistics":
        return <Statistics tasks={tasks} language={language} theme={theme} />;
      case "profile":
        return <Profile userProfile={userProfile} onRefreshProfile={handleRefreshProfile} language={language} theme={theme} tasks={tasks} />;
      case "replay":
        return (
          <>
            <Dashboard 
              userProfile={userProfile} 
              tasks={tasks} 
              onAddTask={() => setCurrentView("plans")} 
              onNavigate={setCurrentView}
              language={language}
              theme={theme}
            />
            <LifeReplay tasks={tasks} language={language} onClose={() => setCurrentView("home")} />
          </>
        );
      case "settings":
        return (
          <Settings 
            tasks={tasks} 
            onThemeChange={handleThemeChange} 
            currentTheme={theme} 
            language={language}
            onLanguageChange={handleLanguageChange}
          />
        );
      case "home":
      default:
        return (
          <Dashboard 
            userProfile={userProfile} 
            tasks={tasks} 
            onAddTask={handleQuickAddTask} 
            onNavigate={(view) => setCurrentView(view)}
            language={language}
            theme={theme}
          />
        );
    }
  };

  const activePreset = THEME_PRESETS[theme] || THEME_PRESETS["indigo-modern"];

  return (
    <div className={`min-h-screen ${activePreset.bgColor} flex flex-col lg:flex-row transition-colors duration-300 font-sans`} id="main-layout">
      
      {/* Drawer menu and persistent desktop menu sidebar */}
      <Sidebar 
        currentView={currentView} 
        onNavigate={(newView) => setCurrentView(newView)} 
        userProfile={userProfile} 
        language={language}
        theme={theme}
      />

      {/* Main interactive router canvas screen wrapper */}
      <main className="flex-1 overflow-x-hidden min-h-screen pb-12">
        <OverdueAlerts tasks={tasks} language={language} theme={theme} />
        
        <AnimatePresence mode="wait">
          <motion.div
            key={currentView}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            {renderMainContent()}
          </motion.div>
        </AnimatePresence>
      </main>

    </div>
  );
}
