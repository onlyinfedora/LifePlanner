import React, { useState } from "react";
import { 
  Palette, 
  Download, 
  ShieldAlert, 
  Bell, 
  Languages, 
  Lock, 
  CheckCircle2, 
  AlertTriangle,
  Volume2,
  FileSpreadsheet
} from "lucide-react";
import { updatePassword, deleteUser } from "firebase/auth";
import { auth } from "../services/firebase";
import { Task } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { TRANSLATIONS } from "../utils/translation";
import { THEME_PRESETS, VisualStyleTheme } from "../utils/theme";
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";

interface SettingsProps {
  tasks: Task[];
  onThemeChange: (theme: VisualStyleTheme) => void;
  currentTheme: VisualStyleTheme;
  language: "vi" | "en";
  onLanguageChange: (lang: "vi" | "en") => void;
}

export default function Settings({ 
  tasks, 
  onThemeChange, 
  currentTheme,
  language,
  onLanguageChange
}: SettingsProps) {
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Security states
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwdLoading, setPwdLoading] = useState(false);

  // sound state
  const [volEnabled, setVolEnabled] = useState(true);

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

  const t = TRANSLATIONS[language];
  const activeStyle = THEME_PRESETS[currentTheme] || THEME_PRESETS["indigo-modern"];

  // Custom Excel spreadsheet exporter with full CSS styling tables
  const handleExportExcelCSV = async () => {
    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet(t.navPlans);

      // Title
      worksheet.mergeCells('A1', 'F1');
      const titleCell = worksheet.getCell('A1');
      titleCell.value = `LifePlanner - ${t.navPlans}`;
      titleCell.font = { name: 'Segoe UI', size: 28, bold: true, color: { argb: 'FF4338CA' } };
      titleCell.alignment = { vertical: 'middle', horizontal: 'center' };

      // Subtitle
      worksheet.mergeCells('A2', 'F2');
      const subtitleCell = worksheet.getCell('A2');
      subtitleCell.value = `${t.profileSubtitle} | ${new Date().toLocaleDateString("vi-VN")} ${new Date().toLocaleTimeString("vi-VN")}`;
      subtitleCell.font = { name: 'Segoe UI', size: 16, color: { argb: 'FF64748B' } };
      subtitleCell.alignment = { vertical: 'middle', horizontal: 'center' };

      worksheet.addRow([]); // Empty row

      // Table Headers
      const headers = [
        t.planTitleLabel.replace("*", ""),
        t.categoryLabel,
        t.priorityLabel,
        language === "vi" ? "Thời gian bắt đầu" : "Start Time",
        language === "vi" ? "Thời gian kết thúc" : "End Time",
        language === "vi" ? "Trạng thái" : "Status"
      ];
      
      const tableData = tasks.map(task => {
        const endStr = `${task.endDate}T${task.endTime || "23:59"}:00`;
        const isExpired = !task.completed && !task.failed && (new Date(endStr).getTime() < new Date().getTime());

        const statusLabel = task.completed 
          ? t.completedStatus 
          : task.failed 
            ? (language === "vi" ? "Không hoàn thành" : "Incomplete")
            : isExpired
              ? (language === "vi" ? "Đã quá hạn (Khóa)" : "Overdue (Locked)")
              : t.pendingStatus;
        return [
          task.title,
          task.category,
          task.priority,
          `${task.startDate} ${task.startTime}`,
          `${task.endDate} ${task.endTime}`,
          statusLabel
        ];
      });

      // Add actual Table
      worksheet.addTable({
        name: 'PlansTable',
        ref: 'A4',
        headerRow: true,
        totalsRow: false,
        style: {
          theme: 'TableStyleMedium2', // Excel standard theme for table
          showRowStripes: true,
        },
        columns: headers.map(header => ({ name: header, filterButton: true })),
        rows: tableData.length > 0 ? tableData : [['-', '-', '-', '-', '-', '-']], // Excel Table requires at least 1 row
      });

      // Set column widths
      worksheet.columns = [
        { width: 40 },
        { width: 25 },
        { width: 25 },
        { width: 25 },
        { width: 25 },
        { width: 30 },
      ];

      // Format cells to center alignment and bigger font
      worksheet.eachRow((row, rowNumber) => {
        if (rowNumber === 4) {
          row.eachCell(cell => {
            cell.font = { name: 'Segoe UI', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
            cell.alignment = { vertical: 'middle', horizontal: 'center' };
          });
        } else if (rowNumber > 4) {
          row.eachCell(cell => {
            cell.font = { name: 'Segoe UI', size: 14, color: { argb: 'FF000000' } };
            cell.alignment = { vertical: 'middle', horizontal: 'center' };
          });
        }
      });

      // Add Summary / Congratulations Sheet
      const summarySheet = workbook.addWorksheet(language === "vi" ? "Chúc mừng" : "Congratulations");
      
      summarySheet.mergeCells('A1', 'E1');
      const sumTitle = summarySheet.getCell('A1');
      sumTitle.value = language === "vi" ? `Thành tựu xuất sắc - LifePlanner` : `Great Achievements - LifePlanner`;
      sumTitle.font = { name: 'Segoe UI', size: 28, bold: true, color: { argb: 'FF4338CA' } };
      sumTitle.alignment = { vertical: 'middle', horizontal: 'center' };

      const sumHeaders = [
        t.planTitleLabel.replace("*", ""),
        t.categoryLabel,
        language === "vi" ? "Thời gian bắt đầu" : "Start Time",
        language === "vi" ? "Hoàn thành lúc" : "Completed At",
        language === "vi" ? "Thời gian đã dùng" : "Time Spent"
      ];

      const completedTasks = tasks.filter(t => t.completed && t.completedAt);
      const sumData = completedTasks.map(task => {
        const start = new Date(`${task.startDate}T${task.startTime || "00:00"}:00`);
        const end = new Date(task.completedAt!);
        const diffMs = end.getTime() - start.getTime();
        const diffHrs = diffMs > 0 ? (diffMs / (1000 * 60 * 60)).toFixed(1) : "0";
        const diffDays = diffMs > 0 ? (diffMs / (1000 * 60 * 60 * 24)).toFixed(1) : "0";

        const timeSpent = language === "vi" 
          ? (diffMs > 24 * 60 * 60 * 1000 ? `${diffDays} ngày` : `${diffHrs} giờ`)
          : (diffMs > 24 * 60 * 60 * 1000 ? `${diffDays} days` : `${diffHrs} hours`);

        return [
          task.title,
          task.category,
          `${task.startDate} ${task.startTime}`,
          new Date(task.completedAt!).toLocaleString(language === "vi" ? "vi-VN" : "en-US"),
          timeSpent
        ];
      });

      summarySheet.addTable({
        name: 'SummaryTable',
        ref: 'A3',
        headerRow: true,
        totalsRow: false,
        style: {
          theme: 'TableStyleMedium2',
          showRowStripes: true,
        },
        columns: sumHeaders.map(header => ({ name: header, filterButton: true })),
        rows: sumData.length > 0 ? sumData : [['-', '-', '-', '-', '-']],
      });

      summarySheet.columns = [
        { width: 40 },
        { width: 25 },
        { width: 25 },
        { width: 25 },
        { width: 25 },
      ];

      summarySheet.eachRow((row, rowNumber) => {
        if (rowNumber === 3) {
          row.eachCell(cell => {
            cell.font = { name: 'Segoe UI', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
            cell.alignment = { vertical: 'middle', horizontal: 'center' };
          });
        } else if (rowNumber > 3) {
          row.eachCell(cell => {
            cell.font = { name: 'Segoe UI', size: 14, color: { argb: 'FF000000' } };
            cell.alignment = { vertical: 'middle', horizontal: 'center' };
          });
        }
      });

      // Export file
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      saveAs(blob, `LifePlanner_${new Date().getFullYear()}.xlsx`);

      setSuccess(language === "vi" ? "Đã xuất file Excel và tạo bảng thành công!" : "Table successfully formatted and exported to Excel!");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error(err);
      setError(language === "vi" ? "Không thể trích xuất dữ liệu Excel." : "Failed to structure spreadsheet layout.");
    }
  };

  // Safe update password Auth method
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (newPassword.length < 6) {
      setError(language === "vi" ? "Mật khẩu mới tối thiểu phải 6 ký tự." : "New password must be at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError(language === "vi" ? "Xác nhận mật khẩu mới không khớp." : "Confirm password matching error.");
      return;
    }

    setPwdLoading(true);
    try {
      const userObj = auth.currentUser;
      if (userObj) {
        await updatePassword(userObj, newPassword);
        setSuccess(language === "vi" ? "Đổi mật khẩu tài khoản thành công!" : "Password security key updated successfully!");
        setNewPassword("");
        setConfirmPassword("");
        triggerBeepChime();
        setTimeout(() => setSuccess(null), 3000);
      } else {
        setError(language === "vi" ? "Phiên hoạt động không hợp lệ." : "Invalid active logging session.");
      }
    } catch (err: any) {
      if (err.code === "auth/requires-recent-login") {
        setError(language === "vi" ? "Bảo mật: Hoạt động yêu cầu đăng nhập lại trước khi cập nhật." : "Security: Operation requires recent login verification.");
      } else {
        setError(err.message || "Failed to reset password.");
      }
    } finally {
      setPwdLoading(false);
    }
  };

  // Safe delete account
  const handleDeleteAccount = async () => {
    const confirmText = language === "vi" 
      ? "CẢNH BÁO: Hành động này không thể hoàn tác! Bạn có chắc muốn xóa vĩnh viễn tài khoản và toàn bộ dữ liệu kế hoạch?" 
      : "CAUTION: This action is irreversible! Are you sure you want to permanently delete your account and all planned structures?";
    
    const doubleConfirm = confirm(confirmText);
    if (doubleConfirm) {
      try {
        const userObj = auth.currentUser;
        if (userObj) {
          await deleteUser(userObj);
        }
      } catch (err: any) {
        setError(language === "vi" ? "Bảo mật: Hãy đăng nhập lại trước khi thực hiện xóa vĩnh viễn tài khoản." : "Security: Please re-authenticate before account deletion.");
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
            className={`fixed bottom-6 right-6 z-50 text-white py-3.5 px-6 rounded-2xl flex items-center gap-3 shadow-2xl font-bold text-xs bg-slate-900 border border-slate-800 dark:${activeStyle.primaryBtn}`}
          >
            <CheckCircle2 className="w-5 h-5 text-indigo-400 dark:text-white" />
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

      <div className={`${activeStyle.cardStyle} p-6 rounded-3xl flex flex-col md:flex-row md:items-center justify-between gap-4 select-none`}>
        <div>
          <h1 className={`text-xl font-black ${activeStyle.textHeading}`}>{t.settingsTitle}</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t.settingsSubtitle}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Module Cấu hình chung và Theme */}
        <div className={`${activeStyle.cardStyle} p-6 rounded-3xl space-y-5`}>
          <h2 className={`text-base font-bold border-b border-slate-50 dark:border-slate-700/60 pb-3 flex items-center gap-2 select-none ${activeStyle.textHeading}`}>
            <Palette className="w-5 h-5" />
            <span>{t.visualSection}</span>
          </h2>

          {/* Theme select controls (6 visuals choice instead of light/dark) */}
          <div>
            <label className="block text-[11px] font-bold text-slate-450 uppercase tracking-wider mb-2">{t.selectThemeMode}</label>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(THEME_PRESETS) as VisualStyleTheme[]).map(thId => {
                const active = currentTheme === thId;
                const config = THEME_PRESETS[thId];
                return (
                  <button
                    key={thId}
                    type="button"
                    onClick={() => {
                      onThemeChange(thId);
                      triggerBeepChime();
                    }}
                    className={`py-2 px-3 text-[11px] border rounded-xl font-bold text-left cursor-pointer transition-all flex items-center gap-2 ${
                      active 
                        ? `${config.primaryBtn} border-transparent` 
                        : "border-slate-200 text-slate-650 dark:text-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-755 bg-transparent"
                    }`}
                  >
                    <span className={`w-2.5 h-2.5 rounded-full bg-gradient-to-tr ${config.gradient}`} />
                    <span>{t[config.nameKey]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Language & Sound configs */}
          <div className="space-y-4 pt-3 border-t border-slate-50 dark:border-slate-700/60 select-none">
            
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-650 dark:text-slate-350 flex items-center gap-1.5">
                <Languages className="w-4 h-4 text-slate-400" />
                {t.sysLanguage}
              </span>
              <select
                value={language}
                onChange={(e) => {
                  onLanguageChange(e.target.value as any);
                  triggerBeepChime();
                }}
                className={`text-xs p-1.5 font-bold border border-slate-150 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-lg focus:outline-none cursor-pointer ${activeStyle.accentText}`}
              >
                <option value="vi">Tiếng Việt</option>
                <option value="en">English (Mỹ)</option>
              </select>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-650 dark:text-slate-355 flex items-center gap-1.5">
                <Volume2 className="w-4 h-4 text-slate-400" />
                {t.volConfig}
              </span>
              <button
                type="button"
                onClick={() => {
                  setVolEnabled(!volEnabled);
                  if (!volEnabled) triggerBeepChime();
                }}
                className={`text-[10px] font-black uppercase px-2.5 py-1.5 rounded-lg border transition-all cursor-pointer ${
                  volEnabled
                    ? "bg-emerald-500 border-emerald-500 text-white"
                    : "border-slate-200 text-slate-400 dark:border-slate-700"
                }`}
              >
                {volEnabled ? t.volEnabled : t.volDisabled}
              </button>
            </div>

          </div>
        </div>

        {/* Module Sao lưu / Phục hồi dữ liệu */}
        <div className={`${activeStyle.cardStyle} p-6 rounded-3xl flex flex-col justify-between`}>
          <div>
            <h2 className={`text-base font-bold border-b border-slate-50 dark:border-slate-700 pb-3 flex items-center gap-2 select-none ${activeStyle.textHeading}`}>
              <Download className="w-5 h-5" />
              <span>{t.dataBackup}</span>
            </h2>

            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 select-none leading-relaxed">
              {t.exportExcelSub}
            </p>

            <div className="mt-5">
              <button
                onClick={handleExportExcelCSV}
                className={`w-full py-3 px-4 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2.5 ${activeStyle.primaryBtn}`}
              >
                <FileSpreadsheet className="w-5 h-5" />
                <span>{t.exportExcel}</span>
              </button>
            </div>
          </div>

          <div className="border-t border-slate-50 dark:border-slate-700/60 pt-4 mt-6">
            <p className="text-[10px] text-slate-400 dark:text-slate-500 italic select-none">
              * Tệp mở trực tiếp trên Microsoft Excel, Google Sheets hoặc WPS Office với hệ thống chia bảng, tô màu và đánh trạng thái trực quan tự động. Chúc bạn thu được nhiều giá trị!
            </p>
          </div>
        </div>

        {/* Đổi mật khẩu Security */}
        <div className={`${activeStyle.cardStyle} p-6 rounded-3xl`}>
          <h2 className={`text-base font-bold border-b border-slate-55 dark:border-slate-700 pb-3 flex items-center gap-2 select-none ${activeStyle.textHeading}`}>
            <Lock className="w-5 h-5" />
            <span>{t.securityLocked}</span>
          </h2>

          <form onSubmit={handleChangePassword} className="space-y-4 mt-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-450 uppercase mb-1.5">{t.newPwdLabel} *</label>
              <input
                type="password"
                required
                placeholder={t.newPwdPlaceholder}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-4 py-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-450 uppercase mb-1.5 font-semibold">{t.confirmPwdLabel} *</label>
              <input
                type="password"
                required
                placeholder={t.confirmPwdPlaceholder}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-4 py-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={pwdLoading}
              className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50 ${activeStyle.secondaryBtn}`}
            >
              {t.updatePwdSubmit}
            </button>
          </form>
        </div>

        {/* Nguy hiểm / Danger zone (Xóa tài khoản) */}
        <div className="bg-white dark:bg-slate-800 border border-red-150 dark:border-red-950/20 p-6 rounded-3xl shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-red-600 border-b border-red-50 dark:border-red-950/20 pb-3 flex items-center gap-2 select-none">
              <ShieldAlert className="w-5 h-5 text-red-500" />
              <span>{t.deleteAccountBtn}</span>
            </h2>

            <p className="text-xs text-slate-500 dark:text-slate-405 mt-4 leading-relaxed select-none">
              {t.deleteAccountWarning}
            </p>
          </div>

          <div className="mt-8 border-t border-red-50 dark:border-red-950/20 pt-4">
            <button
              onClick={handleDeleteAccount}
              className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-md shadow-red-500/20 transition-all cursor-pointer"
            >
              {t.deleteAccountBtn}
            </button>
          </div>
        </div>

      </div>

    </div>
  );
}
