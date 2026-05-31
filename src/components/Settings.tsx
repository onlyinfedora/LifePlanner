import React, { useState } from "react";
import { 
  Palette, 
  Download, 
  Upload, 
  ShieldAlert, 
  Bell, 
  Languages, 
  Lock, 
  Key, 
  Trash2, 
  CheckCircle2, 
  AlertTriangle,
  Volume2,
  FileSpreadsheet
} from "lucide-react";
import { updatePassword, deleteUser } from "firebase/auth";
import { collection, writeBatch, doc, addDoc } from "firebase/firestore";
import { auth, db } from "../services/firebase";
import { Task } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface SettingsProps {
  tasks: Task[];
  onThemeChange: (theme: "light" | "dark" | "system") => void;
  currentTheme: "light" | "dark" | "system";
}

export default function Settings({ tasks, onThemeChange, currentTheme }: SettingsProps) {
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Security states
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwdLoading, setPwdLoading] = useState(false);

  // Sound verify play
  const triggerBeepChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(660, ctx.currentTime); 
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.1); 
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch (e) {}
  };

  // General settings state (UI visual mock values synced with user defaults)
  const [lang, setLang] = useState<"vi" | "en">("vi");
  const [timeFormat, setTimeFormat] = useState<"12h" | "24h">("24h");
  const [volEnabled, setVolEnabled] = useState(true);
  const [themeColor, setThemeColor] = useState("indigo");

  // Export JSON Backup
  const handleExportJSON = () => {
    try {
      const content = JSON.stringify(tasks, null, 2);
      const blob = new Blob([content], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `LifePlanner_Backup_${new Date().toISOString().split("T")[0]}.json`;
      link.click();
      URL.revokeObjectURL(url);
      setSuccess("Xuất dữ liệu dự phòng JSON thành công!");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError("Không thể tạo tệp xuất dữ liệu.");
    }
  };

  // Export CSV/Excel containing UTF-8 BOM so Excel opens with proper Vietnamese characters
  const handleExportExcelCSV = () => {
    try {
      let csv = "\uFEFF"; // Byte Order Mark for Excel UTF-8 representation
      // Headers
      csv += "Tên Kế Hoạch,Chi Tiết,Danh Mục,Độ Ưu Tiên,Ngày Bắt Đầu,Ngày Kết Thúc,Giờ Bắt Đầu,Giờ Kết Thúc,Trạng Thái\n";
      
      tasks.forEach(t => {
        const titleSafe = `"${t.title.replace(/"/g, '""')}"`;
        const detailsSafe = `"${(t.details || "").replace(/"/g, '""')}"`;
        const categorySafe = `"${t.category}"`;
        const prioritySafe = `"${t.priority}"`;
        const statusSafe = t.completed ? "Đã xong" : "Đang làm";

        csv += `${titleSafe},${detailsSafe},${categorySafe},${prioritySafe},${t.startDate},${t.endDate},${t.startTime},${t.endTime},${statusSafe}\n`;
      });

      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `LifePlanner_Export_${new Date().toISOString().split("T")[0]}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      setSuccess("Xuất danh sách bảng tính CSV/Excel thành công!");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError("Không thể trích xuất dữ liệu Excel.");
    }
  };

  // Restore task files JSON via upload
  const handleFileRestoreJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !auth.currentUser) return;
    
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const raw = event.target?.result as string;
        const uploadArray = JSON.parse(raw);
        
        if (!Array.isArray(uploadArray)) {
          setError("Tệp khôi phục không hợp lệ (Phải là mảng JSON).");
          return;
        }

        const batch = writeBatch(db);
        uploadArray.forEach((item: any) => {
          if (item.title) {
            const taskRef = doc(collection(db, "tasks"));
            batch.set(taskRef, {
              userId: auth.currentUser!.uid,
              title: item.title,
              details: item.details || "",
              category: item.category || "Công việc",
              priority: item.priority || "Bình thường",
              startDate: item.startDate || new Date().toISOString().split("T")[0],
              endDate: item.endDate || new Date().toISOString().split("T")[0],
              startTime: item.startTime || "09:00",
              endTime: item.endTime || "10:00",
              completed: item.completed || false,
              createdAt: new Date().toISOString()
            });
          }
        });

        await batch.commit();
        setSuccess("Đồng bộ khôi phục dữ liệu lên Firestore thành công!");
        setTimeout(() => setSuccess(null), 3000);
      } catch (err) {
        setError("Lỗi xử lý file khôi phục. Vui lòng thử lại!");
      }
    };
    reader.readAsText(file);
  };

  // Safe update password Auth method
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (newPassword.length < 6) {
      setError("Mật khẩu mới tối thiểu phải 6 ký tự.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Xác nhận mật khẩu mới không khớp.");
      return;
    }

    setPwdLoading(true);
    try {
      const user = auth.currentUser;
      if (user) {
        await updatePassword(user, newPassword);
        setSuccess("Đổi mật khẩu tài khoản thành công!");
        setNewPassword("");
        setConfirmPassword("");
        triggerBeepChime();
        setTimeout(() => setSuccess(null), 3000);
      } else {
        setError("Phiên hoạt động không hợp lệ.");
      }
    } catch (err: any) {
      if (err.code === "auth/requires-recent-login") {
        setError("Bảo mật: Hoạt động yêu cầu đăng nhập lại trước khi cập nhật.");
      } else {
        setError(err.message || "Không thể thực hiện đổi mật khẩu.");
      }
    } finally {
      setPwdLoading(false);
    }
  };

  // Safe delete account
  const handleDeleteAccount = async () => {
    const doubleConfirm = confirm("CẢNH BÁO: Hành động này không thể hoàn tác! Bạn có chắc muốn xóa vĩnh viễn tài khoản và toàn bộ dữ liệu kế hoạch?");
    if (doubleConfirm) {
      try {
        const user = auth.currentUser;
        if (user) {
          await deleteUser(user);
        }
      } catch (err: any) {
        setError("Bảo mật: Hãy đăng nhập lại trước khi thực hiện xóa vĩnh viễn tài khoản.");
      }
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto px-4 py-6 md:px-8 font-sans" id="settings-view">
      
      {/* Alert Overlays */}
      <AnimatePresence>
        {success && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0 }}
            className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white dark:bg-indigo-600 dark:text-white py-3.5 px-6 rounded-2xl flex items-center gap-3 shadow-2xl font-bold border border-slate-850 text-xs"
          >
            <CheckCircle2 className="w-5 h-5 text-indigo-400" />
            <span>{success}</span>
          </motion.div>
        )}

        {error && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0 }}
            className="fixed top-6 right-6 z-50 bg-red-50 dark:bg-red-950 p-4 rounded-2xl flex items-center gap-3 shadow-2xl font-bold text-red-650 border border-red-200 text-xs"
          >
            <AlertTriangle className="w-5 h-5 text-red-500" />
            <span>{error}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl border border-slate-100 dark:border-slate-705 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 select-none">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Cấu Hình Giao Diện và Hệ Thống</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Thiết lập tùy chỉnh ngôn ngữ, an ninh mật mã, theme chuyển đổi và sao lưu dữ liệu đầu ra</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Module Cấu hình chung và Theme */}
        <div className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-705 p-6 rounded-3xl shadow-sm space-y-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white border-b border-slate-50 dark:border-slate-700 pb-3 flex items-center gap-2">
            <Palette className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <span>Chủ Đề & Giao Diện</span>
          </h2>

          {/* Theme select controls */}
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Chế Độ Hiển Thị (Themes)</label>
            <div className="grid grid-cols-3 gap-2">
              {(["light", "dark", "system"] as const).map(th => {
                const active = currentTheme === th;
                return (
                  <button
                    key={th}
                    onClick={() => onThemeChange(th)}
                    className={`py-2 px-3 text-xs border rounded-xl capitalize font-bold cursor-pointer transition-all ${
                      active 
                        ? "bg-slate-900 text-white dark:bg-indigo-600 dark:text-white border-transparent" 
                        : "border-slate-150 text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:border-slate-700"
                    }`}
                  >
                    {th === "light" ? "Sáng" : th === "dark" ? "Tối" : "Hệ thống"}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Language & Time configs */}
          <div className="space-y-4 pt-3 border-t border-slate-50 dark:border-slate-700/60 select-none">
            
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-650 dark:text-slate-300 flex items-center gap-1.5">
                <Languages className="w-4 h-4 text-slate-400" />
                Ngôn ngữ hệ thống
              </span>
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as any)}
                className="text-xs p-1.5 font-bold text-slate-700 bg-slate-50 dark:bg-slate-700 dark:text-slate-100 rounded-lg focus:outline-none cursor-pointer"
              >
                <option value="vi">Tiếng Việt</option>
                <option value="en">English (Mỹ)</option>
              </select>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-650 dark:text-slate-300 flex items-center gap-1.5">
                Format Giờ hiển thị
              </span>
              <select
                value={timeFormat}
                onChange={(e) => setTimeFormat(e.target.value as any)}
                className="text-xs p-1.5 font-bold text-slate-700 bg-slate-50 dark:bg-slate-700 dark:text-slate-100 rounded-lg focus:outline-none cursor-pointer"
              >
                <option value="24h">24 Giờ (Standard)</option>
                <option value="12h">12 Giờ (AM/PM)</option>
              </select>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-650 dark:text-slate-300 flex items-center gap-1.5">
                <Volume2 className="w-4 h-4 text-slate-400" />
                Mở âm thanh hệ thống
              </span>
              <input
                type="checkbox"
                checked={volEnabled}
                onChange={(e) => {
                  setVolEnabled(e.target.checked);
                  if (e.target.checked) triggerBeepChime();
                }}
                className="rounded text-indigo-600 border-slate-300 dark:border-slate-650 focus:ring-indigo-500"
              />
            </div>

          </div>
        </div>

        {/* Module Sao lưu / Phục hồi dữ liệu */}
        <div className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-705 p-6 rounded-3xl shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white border-b border-slate-50 dark:border-slate-700 pb-3 flex items-center gap-2 select-none">
              <Download className="w-5 h-5 text-indigo-650 dark:text-indigo-450" />
              <span>Dữ Liệu & Bản Sao Lưu </span>
            </h2>

            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 font-semibold select-none">Xuất toàn bộ chuỗi kế hoạch hiện tại để lưu trữ cục bộ an toàn:</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
              <button
                onClick={handleExportJSON}
                className="py-2.5 px-4 bg-slate-50 hover:bg-slate-100 dark:bg-slate-700 dark:hover:bg-slate-650 border border-slate-150 dark:border-slate-600 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>Sao lưu tệp JSON</span>
              </button>

              <button
                onClick={handleExportExcelCSV}
                className="py-2.5 px-4 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/20 dark:hover:bg-indigo-950/40 border border-indigo-100 rounded-xl text-xs font-bold text-indigo-700 dark:text-indigo-400 transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Xuất tệp Excel/CSV</span>
              </button>
            </div>
          </div>

          <div className="border-t border-slate-50 dark:border-slate-700/60 pt-4 mt-6">
            <p className="text-xs font-bold text-slate-500 dark:text-slate-300 flex items-center gap-1.5 mb-2 select-none">
              <Upload className="w-4 h-4 text-slate-400" />
              Khôi phục từ tệp JSON
            </p>
            <input
              type="file"
              accept=".json"
              onChange={handleFileRestoreJSON}
              className="text-xs text-slate-550 dark:text-slate-300 w-full file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-slate-900 file:text-white dark:file:bg-indigo-600 file:cursor-pointer"
            />
          </div>
        </div>

        {/* Đổi mật khẩu Security */}
        <div className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-705 p-6 rounded-3xl shadow-sm">
          <h2 className="text-base font-bold text-slate-900 dark:text-white border-b border-slate-50 dark:border-slate-700 pb-3 flex items-center gap-2 select-none">
            <Lock className="w-5 h-5 text-indigo-650" />
            <span>Mật khẩu & Bảo mật</span>
          </h2>

          <form onSubmit={handleChangePassword} className="space-y-4 mt-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-450 uppercase mb-1.5">Mật khẩu mới *</label>
              <input
                type="password"
                required
                placeholder="Tối thiểu 6 ký tự"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-4 py-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-450 uppercase mb-1.5 font-semibold">Xác nhận mật khẩu mới *</label>
              <input
                type="password"
                required
                placeholder="Nhập lại mật khẩu mới"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-4 py-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={pwdLoading}
              className="w-full py-2.5 bg-indigo-650 hover:bg-indigo-700 dark:bg-indigo-600/90 text-white rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
            >
              Cập nhật mật khẩu mới
            </button>
          </form>
        </div>

        {/* Nguy hiểm / Danger zone (Xóa tài khoản) */}
        <div className="bg-white dark:bg-slate-800 border border-red-100 dark:border-red-950/20 p-6 rounded-3xl shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-red-600 border-b border-red-50 dark:border-red-950/20 pb-3 flex items-center gap-2 select-none">
              <ShieldAlert className="w-5 h-5 text-red-500" />
              <span>Vùng Cảnh Báo Nguy Hiểm</span>
            </h2>

            <p className="text-xs text-slate-500 dark:text-slate-400 mt-4 font-semibold select-none">
              Khi thực hiện hành động này, toàn bộ dữ liệu lịch sử, biểu đồ, thiết lập và kế hoạch trên mây của bạn sẽ bị hủy vĩnh viễn không thể phục hồi.
            </p>
          </div>

          <div className="mt-8 border-t border-red-50 dark:border-red-950/20 pt-4">
            <button
              onClick={handleDeleteAccount}
              className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-md shadow-red-500/20 transition-all cursor-pointer"
            >
              Xóa Vĩnh Viễn Tài Khoản
            </button>
          </div>
        </div>

      </div>

    </div>
  );
}
