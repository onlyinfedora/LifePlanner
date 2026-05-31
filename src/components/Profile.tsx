import React, { useState, useEffect } from "react";
import { 
  UserCircle, 
  Shield, 
  Calendar, 
  User, 
  Save, 
  CheckCircle2, 
  Hash, 
  Activity, 
  Award, 
  Sparkles, 
  Flame, 
  Target, 
  ListTodo
} from "lucide-react";
import { doc, updateDoc, setDoc } from "firebase/firestore";
import { db } from "../services/firebase";
import { motion, AnimatePresence } from "motion/react";
import { TRANSLATIONS } from "../utils/translation";
import { THEME_PRESETS, VisualStyleTheme } from "../utils/theme";
import { Task } from "../types";

interface ProfileProps {
  userProfile: any;
  onRefreshProfile: () => void;
  language: "vi" | "en";
  theme: VisualStyleTheme;
  tasks?: Task[];
}

export default function Profile({ 
  userProfile, 
  onRefreshProfile,
  language,
  theme,
  tasks = []
}: ProfileProps) {
  const [fullName, setFullName] = useState("");
  const [age, setAge] = useState<number>(25);
  const [gender, setGender] = useState("Nam");
  const [avatar, setAvatar] = useState("🦊 Cáo Trí Tuệ");
  const [visionPurpose, setVisionPurpose] = useState("");
  
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  const lang = language || "vi";
  const activeTheme = theme || "indigo-modern";
  const t = TRANSLATIONS[lang];
  const activePreset = THEME_PRESETS[activeTheme] || THEME_PRESETS["indigo-modern"];

  // Populate data on mount / refresh
  useEffect(() => {
    if (userProfile) {
      setFullName(userProfile.fullName || "");
      setAge(userProfile.age || 25);
      setGender(userProfile.gender || "Nam");
      setAvatar(userProfile.avatar || "🦊 Cáo Trí Tuệ");
      setVisionPurpose(userProfile.visionPurpose || (lang === "vi" ? "Sống có mục tiêu, lập kế hoạch rõ ràng để tự do tự tại" : "Live intentionally, plan precisely, stay completely free"));
    }
  }, [userProfile, lang]);

  const AVATARS = [
    "🦊 Cáo Trí Tuệ", "🦁 Sư Tử Quyết Tâm", "🐼 Gấu Nhã Nhặn", 
    "🦉 Cú Chuyên Cần", "🐰 Thỏ Năng Động", "🐳 Cá Voi Bao Dung"
  ];

  // Calculatings gamified XP & Levels
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(x => x.completed).length;
  const xpPoints = (completedTasks * 100) + (totalTasks * 25);
  
  // Each Level is 300 XP
  const calculatedLevel = Math.floor(xpPoints / 300) + 1;
  const currentXPProgress = xpPoints % 300;
  const xpPercent = Math.min(100, Math.floor((currentXPProgress / 300) * 100));

  // Determine title text based on calculated level
  const getLevelTitle = (lvl: number) => {
    if (lvl === 1) return lang === "vi" ? "Nhà Kiến Tạo Tập Sự" : "Novice Planner";
    if (lvl === 2) return lang === "vi" ? "Chiến Binh Kỷ Luật" : "Discipline Warrior";
    if (lvl === 3) return lang === "vi" ? "Kiến Trúc Sư Thời Gian" : "Time Architect";
    if (lvl === 4) return lang === "vi" ? "Bậc Thầy Hiệu Suất" : "Productivity Master";
    return lang === "vi" ? "Huyền Thoại Quản Trị" : "Management Legend";
  };

  // Determine locked badges status based on stats
  const achievements = [
    {
      id: "meet-1",
      title: t.achiev1Title,
      desc: t.achiev1Desc,
      emoji: "🏹",
      unlocked: completedTasks >= 1
    },
    {
      id: "meet-3",
      title: t.achiev2Title,
      desc: t.achiev2Desc,
      emoji: "🛡️",
      unlocked: completedTasks >= 3
    },
    {
      id: "meet-10",
      title: t.achiev3Title,
      desc: t.achiev3Desc,
      emoji: "👑",
      unlocked: totalTasks >= 10
    }
  ];

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile?.uid) return;
    setLoading(true);
    setSuccess(null);

    try {
      const docRef = doc(db, "users", userProfile.uid);
      const payload = {
        fullName: fullName.trim(),
        age: Number(age),
        gender,
        avatar,
        visionPurpose: visionPurpose.trim(),
        email: userProfile.email // preserve email
      };
      
      await updateDoc(docRef, payload);
      setSuccess(lang === "vi" ? "Lưu dữ liệu hồ sơ cá nhân thành công!" : "Profile database updated successfully!");
      onRefreshProfile(); // Tell parent to reload from source
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error("updateDoc failed, attempting setDoc fallback:", err);
      try {
        const docRef = doc(db, "users", userProfile.uid);
        await setDoc(docRef, {
          uid: userProfile.uid,
          fullName: fullName.trim(),
          age: Number(age),
          gender,
          avatar,
          visionPurpose: visionPurpose.trim(),
          email: userProfile.email,
          createdAt: userProfile.createdAt || new Date().toISOString()
        });
        setSuccess(lang === "vi" ? "Đã đồng bộ hồ sơ cá nhân thành công!" : "Profile registered and synchronised successfully!");
        onRefreshProfile();
        setTimeout(() => setSuccess(null), 3000);
      } catch (innerErr) {
        console.error(innerErr);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto px-4 py-6 md:px-8 font-sans" id="profile-view">
      
      {/* Alert toast slide overlay */}
      <AnimatePresence>
        {success && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0 }}
            className={`fixed bottom-6 right-6 z-50 text-white py-3.5 px-6 rounded-2xl flex items-center gap-3 shadow-2xl font-bold text-xs bg-slate-900 border border-slate-800 dark:${activePreset.primaryBtn}`}
          >
            <CheckCircle2 className="w-5 h-5 text-indigo-400 dark:text-white" />
            <span>{success}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero profile card */}
      <div className={`${activePreset.cardStyle} p-6 rounded-3xl flex flex-col md:flex-row items-center gap-6 select-none`}>
        <div className={`w-24 h-24 rounded-full text-4xl flex items-center justify-center shadow-inner border flex-shrink-0 relative ${activePreset.lightBg}`}>
          {avatar.split(" ")[0]}
          <div className={`absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-gradient-to-tr ${activePreset.gradient} text-white text-[11px] font-black flex items-center justify-center shadow-md`}>
            {calculatedLevel}
          </div>
        </div>
        
        <div className="text-center md:text-left flex-1">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
            <span className={`${activePreset.badgeStyle} font-black text-[10px] px-2.5 py-0.5 rounded-full uppercase tracking-wider`}>
              {t.officialMember}
            </span>
            <span className="bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-400 font-bold text-[10px] px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
              <Shield className="w-3 h-3" />
              {t.cloudSyncEnabled}
            </span>
          </div>
          <h1 className={`text-2xl font-black mt-2 leading-none ${activePreset.textHeading}`}>
            {fullName || "Người dùng"}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xl italic">
            &ldquo;{visionPurpose}&rdquo;
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Profile forms card */}
        <div className={`lg:col-span-2 ${activePreset.cardStyle} p-6 rounded-3xl`}>
          <h2 className={`text-base font-black border-b border-slate-50 dark:border-slate-700/60 pb-3 mb-5 flex items-center gap-2 ${activePreset.textHeading}`}>
            <User className="w-5 h-5" />
            <span>{t.profileTitle}</span>
          </h2>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            
            {/* Fullname input */}
            <div>
              <label className="block text-xs font-bold text-slate-450 uppercase mb-1.5 flex items-center gap-1.5 select-none">
                <UserCircle className="w-4 h-4 text-slate-400" />
                <span>{t.fullNameLabel} *</span>
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-4 py-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* Vision purpose Vision input */}
            <div>
              <label className="block text-xs font-bold text-slate-455 uppercase mb-1.5 flex items-center gap-1.5 select-none">
                <Target className="w-4 h-4 text-slate-400" />
                <span>{lang === "vi" ? "Sứ mệnh cuộc sống & Tuyên ngôn hành động" : "Slogan & Life Statement Campaign"}</span>
              </label>
              <input
                type="text"
                value={visionPurpose}
                onChange={(e) => setVisionPurpose(e.target.value)}
                placeholder={lang === "vi" ? "Viết câu slogan truyền động lực cho bản thân..." : "Write your life vision slogan..."}
                className="w-full px-4 py-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-1"
              />
            </div>

            {/* Age & Gender Row */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-450 uppercase mb-1.5 flex items-center gap-1.5 select-none font-semibold">
                  <Hash className="w-4 h-4 text-slate-400" />
                  <span>{t.ageLabel}</span>
                </label>
                <input
                  type="number"
                  min="1"
                  max="120"
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full px-4 py-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-1"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-450 uppercase mb-1.5 flex items-center gap-1.5 select-none font-semibold">
                  <Activity className="w-4 h-4 text-slate-400" />
                  <span>{t.genderLabel}</span>
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full p-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none"
                >
                  <option value="Nam" className="text-slate-900 bg-white">{t.genderMale}</option>
                  <option value="Nữ" className="text-slate-900 bg-white">{t.genderFemale}</option>
                  <option value="Khác" className="text-slate-900 bg-white">{t.genderOther}</option>
                </select>
              </div>
            </div>

            {/* Save Button */}
            <div className="border-t border-slate-50 dark:border-slate-705 pt-4 mt-2">
              <button
                type="submit"
                disabled={loading}
                className={`w-full sm:w-max px-6 py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${activePreset.primaryBtn}`}
              >
                <Save className="w-4.5 h-4.5" />
                <span>{loading ? t.updatingProfile : t.saveChangesBtn}</span>
              </button>
            </div>

          </form>
        </div>

        {/* Change avatar cards visual selector */}
        <div className={`space-y-6 flex flex-col justify-between`}>
          
          {/* Avatar selector card */}
          <div className={`${activePreset.cardStyle} p-6 rounded-3xl`}>
            <h2 className={`text-base font-bold border-b border-slate-50 dark:border-slate-700 pb-3 mb-4 select-none ${activePreset.textHeading}`}>
              {t.chooseAvatar}
            </h2>

            <div className="grid grid-cols-2 gap-2">
              {AVATARS.map((av) => {
                const isSel = avatar === av;
                return (
                  <button
                    key={av}
                    type="button"
                    onClick={() => setAvatar(av)}
                    className={`p-3 border rounded-2xl flex flex-col items-center justify-center text-center transition-all cursor-pointer ${
                      isSel 
                        ? `${activePreset.badgeStyle} border-transparent font-extrabold shadow-sm` 
                        : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-755 bg-transparent"
                    }`}
                  >
                    <span className="text-xl">{av.split(" ")[0]}</span>
                    <span className="text-[9px] font-bold mt-1.5 truncate max-w-full">{av.split(" ").slice(1).join(" ")}</span>
                  </button>
                );
              })}
            </div>
          </div>
          
          {/* Gamified Wisdom status */}
          <div className={`${activePreset.cardStyle} p-6 rounded-3xl space-y-4`}>
            <h2 className={`text-sm font-black uppercase tracking-wider flex items-center gap-1.5 select-none ${activePreset.textHeading}`}>
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>{t.growthStats}</span>
            </h2>

            {/* Wisdom Experience Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px] font-bold select-none">
                <span className="text-slate-500 dark:text-slate-400">{t.levelName}</span>
                <span className={activePreset.accentText}>{getLevelTitle(calculatedLevel)}</span>
              </div>
              
              {/* Progress bar */}
              <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-3 overflow-hidden relative border border-slate-200/40 dark:border-slate-600/40">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${xpPercent}%` }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  className={`h-full bg-gradient-to-tr ${activePreset.gradient}`} 
                />
              </div>

              <div className="flex justify-between text-[10px] text-slate-400 dark:text-slate-500 font-bold select-none pt-0.5">
                <span>{xpPoints} XP {lang === "vi" ? "Đã đạt" : "Gained"}</span>
                <span>{calculatedLevel * 300} XP {lang === "vi" ? "Yêu cầu cấp tiếp theo" : "Required for Lvl Up"}</span>
              </div>
            </div>

            {/* Basic metrics */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="bg-slate-50 dark:bg-slate-750/30 p-2.5 rounded-xl border border-slate-100/50 dark:border-slate-700/50 text-center">
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none">{lang === "vi" ? "Tổng số" : "Total"}</p>
                <div className={`text-xl font-black mt-1 ${activePreset.textHeading}`}>{totalTasks}</div>
                <p className="text-[10px] font-bold text-slate-550 dark:text-slate-400 mt-0.5">{lang === "vi" ? "Kế hoạch" : "Tasks list"}</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-755/30 p-2.5 rounded-xl border border-slate-101/50 dark:border-slate-700/50 text-center">
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none">{lang === "vi" ? "Đã xong" : "Completed"}</p>
                <div className="text-xl font-black text-emerald-550 dark:text-emerald-450 mt-1">{completedTasks}</div>
                <p className="text-[10px] text-emerald-600 dark:text-emerald-450 font-bold mt-0.5">{totalTasks > 0 ? `${Math.floor((completedTasks / totalTasks) * 100)}%` : "0%"}</p>
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* Gamified Achievements Showcase Row */}
      <div className={`${activePreset.cardStyle} p-6 rounded-3xl`}>
        <h2 className={`text-base font-extrabold mb-5 flex items-center gap-2 ${activePreset.textHeading}`}>
          <Award className="w-5 h-5 text-amber-550" />
          <span>{t.achievementList}</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {achievements.map((item) => (
            <div 
              key={item.id}
              className={`p-4 border rounded-2xl flex items-center gap-4 transition-all ${
                item.unlocked 
                  ? "border-emerald-200 bg-emerald-50/10 dark:bg-emerald-950/15 dark:border-emerald-900/50" 
                  : "border-slate-100 bg-slate-50/40 dark:bg-slate-800/10 dark:border-slate-700/50 opacity-60"
              }`}
            >
              <div className="text-3xl filter drop-shadow select-none">
                {item.unlocked ? item.emoji : "🔒"}
              </div>
              <div className="overflow-hidden">
                <h3 className={`font-black text-xs ${item.unlocked ? "text-emerald-850 dark:text-emerald-400" : "text-slate-400 dark:text-slate-500"}`}>
                  {item.title}
                </h3>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight font-semibold">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
