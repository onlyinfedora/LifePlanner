import { useState } from "react";
import { 
  Home, 
  ClipboardList, 
  CalendarDays, 
  BarChart3, 
  UserCircle, 
  Settings, 
  LogOut, 
  ChevronLeft, 
  ChevronRight, 
  Menu, 
  X,
  Compass,
  Timer,
  BookOpen,
  PlayCircle
} from "lucide-react";
import { auth } from "../services/firebase";
import { signOut } from "firebase/auth";
import { THEME_PRESETS, VisualStyleTheme } from "../utils/theme";
import { TRANSLATIONS } from "../utils/translation";

type ViewType = "home" | "plans" | "calendar" | "statistics" | "profile" | "settings" | "replay";

interface SidebarProps {
  currentView: ViewType;
  onNavigate: (view: ViewType) => void;
  userProfile: any;
  language: "vi" | "en";
  theme: VisualStyleTheme;
}

export default function Sidebar({ 
  currentView, 
  onNavigate, 
  userProfile,
  language,
  theme
}: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const lang = language || "vi";
  const activeTheme = theme || "indigo-modern";
  const t = TRANSLATIONS[lang];
  const activePreset = THEME_PRESETS[activeTheme] || THEME_PRESETS["indigo-modern"];

  const menuItems = [
    { id: "home", label: t.navHome, icon: Home },
    { id: "plans", label: t.navPlans, icon: ClipboardList },
    { id: "calendar", label: t.navCalendar, icon: CalendarDays },
    { id: "statistics", label: t.navStats, icon: BarChart3 },
    { id: "profile", label: t.navProfile, icon: UserCircle },
    { id: "settings", label: t.navSettings, icon: Settings },
    { id: "replay", label: `${new Date().getFullYear()} Replay`, icon: PlayCircle },
  ] as const;

  const handleSignOut = async () => {
    const confirmMsg = lang === "vi" 
      ? "Bạn có chắc chắn muốn đăng xuất tài khoản?" 
      : "Are you sure you want to sign out of your account?";
    if (confirm(confirmMsg)) {
      await signOut(auth);
    }
  };

  const getActiveClasses = (itemId: string) => {
    if (currentView === itemId) {
      return `${activePreset.primaryBtn} shadow-md`;
    }
    return "text-slate-600 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-705 hover:text-slate-900 dark:hover:text-white";
  };

  return (
    <>
      {/* Mobile Top Bar */}
      <div className={`lg:hidden border-b h-16 px-4 flex items-center justify-between sticky top-0 z-40 w-full ${activePreset.sidebarBg}`} id="mobile-topbar">
        <div className="flex items-center gap-2">
          <div className={`w-8 h-8 rounded-lg bg-gradient-to-tr ${activePreset.gradient} flex items-center justify-center text-white font-bold text-sm`}>
            <Compass className="w-4 h-4" />
          </div>
          <span className={`font-black text-lg ${activePreset.textHeading}`}>LifePlanner</span>
        </div>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 focus:outline-none cursor-pointer animate-pulse"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Sidebar Back-drawer Overlay */}
      {mobileOpen && (
        <div 
          onClick={() => setMobileOpen(false)}
          className="lg:hidden fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-40 transition-opacity"
        />
      )}

      {/* Mobile Drawer Menu */}
      <div className={`lg:hidden fixed top-0 bottom-0 left-0 w-64 border-r z-50 transform transition-transform duration-300 ease-in-out flex flex-col justify-between ${activePreset.sidebarBg} ${
        mobileOpen ? "translate-x-0" : "-translate-x-full"
      }`} id="mobile-drawer">
        <div>
          <div className="h-16 border-b border-slate-100 dark:border-slate-800 px-5 flex items-center justify-between">
            <span className={`font-black text-base uppercase tracking-wider ${activePreset.textHeading}`}>{t.appTitle}</span>
            <button
              onClick={() => setMobileOpen(false)}
              className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-4 flex items-center gap-3 border-b border-slate-100 dark:border-slate-800">
            <div className={`w-10 h-10 rounded-full overflow-hidden flex items-center justify-center flex-shrink-0 bg-slate-100 dark:bg-slate-700`}>
              {userProfile?.avatar && (userProfile.avatar.startsWith("/") || userProfile.avatar.startsWith("http") || userProfile.avatar.startsWith("data:image")) ? (
                <img 
                  src={userProfile.avatar} 
                  alt="Avatar" 
                  className="w-full h-full object-cover" 
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="text-lg">{userProfile?.avatar ? userProfile.avatar.split(" ")[0] : "🦊"}</span>
              )}
            </div>
            <div className="overflow-hidden">
              <p className={`font-bold text-sm truncate ${activePreset.textHeading}`}>{userProfile?.fullName || "Người dùng"}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{userProfile?.email || "Chưa đồng bộ"}</p>
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onNavigate(item.id);
                    setMobileOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${getActiveClasses(item.id)}`}
                >
                  <Icon className="w-4.5 h-4.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800">
          <button
            onClick={() => {
              setMobileOpen(false);
              handleSignOut();
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all cursor-pointer"
          >
            <LogOut className="w-4.5 h-4.5" />
            <span>{t.logout}</span>
          </button>
        </div>
      </div>

      {/* Desktop Persistent Sidebar */}
      <aside className={`hidden lg:flex flex-col justify-between border-r transition-all duration-300 select-none sticky top-0 h-screen ${activePreset.sidebarBg} ${
        collapsed ? "w-20" : "w-64"
      }`} id="desktop-sidebar">
        <div>
          {/* Logo Brand */}
          <div className="h-20 border-b border-slate-100 dark:border-slate-800 px-6 flex items-center justify-between">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className={`w-9 h-9 rounded-xl bg-gradient-to-tr ${activePreset.gradient} flex items-center justify-center text-white font-black text-lg flex-shrink-0 shadow-lg`}>
                <Compass className="w-5 h-5" />
              </div>
              {!collapsed && (
                <span className={`font-black text-xl tracking-tight ${activePreset.textHeading}`}>LifePlanner</span>
              )}
            </div>
            
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="p-1.5 border border-slate-100 dark:border-slate-800 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-755"
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          {/* User brief profile */}
          <div className={`p-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3 overflow-hidden ${
            collapsed ? "justify-center" : ""
          }`}>
            <div className={`w-10 h-10 rounded-full overflow-hidden flex items-center justify-center flex-shrink-0 bg-slate-100 dark:bg-slate-700`}>
              {userProfile?.avatar && (userProfile.avatar.startsWith("/") || userProfile.avatar.startsWith("http") || userProfile.avatar.startsWith("data:image")) ? (
                <img 
                  src={userProfile.avatar} 
                  alt="Avatar" 
                  className="w-full h-full object-cover" 
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="text-lg">{userProfile?.avatar ? userProfile?.avatar.split(" ")[0] : "🦊"}</span>
              )}
            </div>
            {!collapsed && (
              <div className="overflow-hidden">
                <p className={`font-black text-sm truncate ${activePreset.textHeading}`}>{userProfile?.fullName || "Người dùng"}</p>
                <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400 mt-1 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span className="truncate max-w-[120px]">{userProfile?.email || "Chưa xác nhận"}</span>
                </div>
              </div>
            )}
          </div>

          {/* Nav Items */}
          <nav className="p-4 space-y-1.5">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    collapsed ? "justify-center" : ""
                  } ${getActiveClasses(item.id)}`}
                >
                  <Icon className="w-4.5 h-4.5 flex-shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Panel Logout */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800">
          <button
            onClick={handleSignOut}
            title={collapsed ? t.logout : undefined}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/25 transition-all cursor-pointer ${
              collapsed ? "justify-center" : ""
            }`}
          >
            <LogOut className="w-4.5 h-4.5 flex-shrink-0" />
            {!collapsed && <span className="truncate">{t.logout}</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
