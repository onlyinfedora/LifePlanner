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
  X
} from "lucide-react";
import { auth } from "../services/firebase";
import { signOut } from "firebase/auth";

type ViewType = "home" | "plans" | "calendar" | "statistics" | "profile" | "settings";

interface SidebarProps {
  currentView: ViewType;
  onNavigate: (view: ViewType) => void;
  userProfile: any;
}

export default function Sidebar({ currentView, onNavigate, userProfile }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const menuItems = [
    { id: "home", label: "Trang chủ", icon: Home },
    { id: "plans", label: "Kế hoạch", icon: ClipboardList },
    { id: "calendar", label: "Lịch biểu", icon: CalendarDays },
    { id: "statistics", label: "Thống kê", icon: BarChart3 },
    { id: "profile", label: "Hồ sơ cá nhân", icon: UserCircle },
    { id: "settings", label: "Cài đặt", icon: Settings },
  ] as const;

  const handleSignOut = async () => {
    if (confirm("Bạn có chắc chắn muốn đăng xuất tài khoản?")) {
      await signOut(auth);
    }
  };

  const getActiveClasses = (itemId: string) => {
    if (currentView === itemId) {
      return "bg-indigo-600 text-white shadow-lg shadow-indigo-600/20 dark:shadow-none";
    }
    return "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60 hover:text-slate-900 dark:hover:text-white";
  };

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="lg:hidden bg-white dark:bg-slate-800 border-b border-slate-100 dark:border-slate-700 h-16 px-4 flex items-center justify-between sticky top-0 z-40 w-full" id="mobile-topbar">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-sm"> L </div>
          <span className="font-bold text-lg text-slate-900 dark:text-white">LifePlanner</span>
        </div>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 focus:outline-none cursor-pointer"
        >
          {mobileOpen ? <X className="w-5.5 h-5.5" /> : <Menu className="w-5.5 h-5.5" />}
        </button>
      </div>

      {/* Mobile Sidebar Back-drawer Overlay */}
      {mobileOpen && (
        <div 
          onClick={() => setMobileOpen(false)}
          className="lg:hidden fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 transition-opacity"
        />
      )}

      {/* Mobile Drawer Menu */}
      <div className={`lg:hidden fixed top-0 bottom-0 left-0 w-64 bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 z-50 transform transition-transform duration-300 ease-in-out flex flex-col justify-between ${
        mobileOpen ? "translate-x-0" : "-translate-x-full"
      }`} id="mobile-drawer">
        <div>
          <div className="h-16 border-b border-slate-100 dark:border-slate-700 px-5 flex items-center justify-between">
            <span className="font-bold text-lg text-slate-900 dark:text-white">Danh mục</span>
            <button
              onClick={() => setMobileOpen(false)}
              className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
            >
              <X className="w-5.5 h-5.5" />
            </button>
          </div>

          <div className="p-4 flex items-center gap-3 border-b border-slate-100 dark:border-slate-700">
            <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-950/40 text-lg flex items-center justify-center">
              {userProfile?.avatar ? userProfile.avatar.split(" ")[0] : "🦊"}
            </div>
            <div className="overflow-hidden">
              <p className="font-semibold text-slate-900 dark:text-white text-sm truncate">{userProfile?.fullName || "Người dùng"}</p>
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
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${getActiveClasses(item.id)}`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-100 dark:border-slate-700">
          <button
            onClick={() => {
              setMobileOpen(false);
              handleSignOut();
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all cursor-pointer"
          >
            <LogOut className="w-5 h-5" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>

      {/* Desktop Persistent Sidebar */}
      <aside className={`hidden lg:flex flex-col justify-between border-r border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800 transition-all duration-300 select-none sticky top-0 h-screen ${
        collapsed ? "w-20" : "w-64"
      }`} id="desktop-sidebar">
        <div>
          {/* Logo Brand */}
          <div className="h-20 border-b border-slate-100 dark:border-slate-700 px-6 flex items-center justify-between">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold text-lg flex-shrink-0 shadow-lg shadow-indigo-500/25">
                L
              </div>
              {!collapsed && (
                <span className="font-bold text-xl text-slate-905 dark:text-white tracking-tight">LifePlanner</span>
              )}
            </div>
            
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="p-1.5 border border-slate-100 dark:border-slate-700 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          {/* User brief profile */}
          <div className={`p-4 border-b border-slate-100 dark:border-slate-700 flex items-center gap-3 overflow-hidden ${
            collapsed ? "justify-center" : ""
          }`}>
            <div className="w-10 h-10 rounded-full bg-indigo-150 dark:bg-indigo-950/50 text-lg flex items-center justify-center flex-shrink-0">
              {userProfile?.avatar ? userProfile?.avatar.split(" ")[0] : "🦊"}
            </div>
            {!collapsed && (
              <div className="overflow-hidden">
                <p className="font-bold text-slate-900 dark:text-white text-sm truncate">{userProfile?.fullName || "Người dùng"}</p>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"></span>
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
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                    collapsed ? "justify-center" : ""
                  } ${getActiveClasses(item.id)}`}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Panel Logout */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-700">
          <button
            onClick={handleSignOut}
            title={collapsed ? "Đăng xuất" : undefined}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all cursor-pointer ${
              collapsed ? "justify-center" : ""
            }`}
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {!collapsed && <span className="truncate">Đăng xuất tài khoản</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
