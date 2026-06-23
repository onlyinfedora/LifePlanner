import React, { useState } from "react";
import { AlertTriangle, Clock, Calendar, CheckSquare, XSquare, ChevronDown, ChevronUp } from "lucide-react";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../services/firebase";
import { Task } from "../types";
import { isTaskExpired } from "../utils/taskHelpers";
import { motion, AnimatePresence } from "motion/react";
import { THEME_PRESETS } from "../utils/theme";

interface OverdueAlertsProps {
  tasks: Task[];
  language?: "vi" | "en";
  theme?: string;
}

export default function OverdueAlerts({ tasks, language = "vi", theme = "indigo-modern" }: OverdueAlertsProps) {
  const expiredTasks = tasks.filter(isTaskExpired);

  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  if (expiredTasks.length === 0) return null;

  const handleInitReschedule = (task: Task) => {
    // Propose tomorrow's date by default
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setEditDate(tomorrow.toISOString().split("T")[0]);
    setEditTime(task.endTime || "12:00");
    setExpandedTaskId(task.id === expandedTaskId ? null : task.id);
  };

  const handlePostponeSubmit = async (task: Task) => {
    if (!editDate || !editTime) return;
    setIsUpdating(true);
    try {
      const taskDocRef = doc(db, "tasks", task.id);
      await updateDoc(taskDocRef, {
        endDate: editDate,
        endTime: editTime,
        failed: false // override any failure flag if extended
      });
      setExpandedTaskId(null);
    } catch (err) {
      console.error("Failed to reschedule task:", err);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleMarkFailed = async (task: Task) => {
    setIsUpdating(true);
    try {
      const taskDocRef = doc(db, "tasks", task.id);
      await updateDoc(taskDocRef, {
        failed: true,
        completed: false
      });
      setExpandedTaskId(null);
    } catch (err) {
      console.error("Failed to mark task failed:", err);
    } finally {
      setIsUpdating(false);
    }
  };

  const activePreset = THEME_PRESETS[theme as any] || THEME_PRESETS["indigo-modern"];

  const textDict = {
    vi: {
      alertTitle: "Nhiệm vụ Quá hạn chưa Hoàn thành!",
      alertSlogan: "Bạn có các kế hoạch đã vượt quá thời gian đã đặt. Hãy dời lịch (gia hạn) hoặc xác nhận trạng thái Không Hoàn Thành để tiếp tục mở khóa hệ thống.",
      reschedule: "Chỉnh sửa thời gian gia hạn",
      quitTask: "Đánh dấu Không Hoàn Thành (Thất bại)",
      save: "Cập nhật thời hạn mới",
      close: "Đóng",
      category: "Danh mục",
      originalDeadline: "Thời hạn gốc",
      newDeadline: "Gia hạn Ngày mới",
      newDueHour: "Gia hạn Giờ mới"
    },
    en: {
      alertTitle: "Overdue Tasks Pending Action!",
      alertSlogan: "You have schedules that passed their deadline. Reschedule them to extend, or mark them as Failed to unlock system interactions.",
      reschedule: "Extend & Reschedule",
      quitTask: "Mark as Failed (Incomplete)",
      save: "Update Deadline",
      close: "Close",
      category: "Category",
      originalDeadline: "Original Deadline",
      newDeadline: "New End Date",
      newDueHour: "New End Time"
    }
  }[language];

  return (
    <div className="mx-4 md:mx-8 mt-6" id="overdue-alerts-banner">
      <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/60 rounded-2xl p-4 md:p-5 shadow-sm text-slate-800 dark:text-amber-100 flex items-start gap-4 transition-all animate-bounce-subtle">
        <div className="p-2.5 bg-amber-500 rounded-xl text-white mt-1">
          <AlertTriangle className="w-5 h-5 animate-pulse" />
        </div>
        
        <div className="flex-1 space-y-3">
          <div>
            <h4 className="text-sm font-black text-amber-800 dark:text-amber-400 flex items-center gap-2">
              {textDict.alertTitle} ({expiredTasks.length})
            </h4>
            <p className="text-xs text-slate-600 dark:text-amber-200/80 mt-1 font-medium leading-relaxed">
              {textDict.alertSlogan}
            </p>
          </div>

          <div className="space-y-2 mt-3">
            {expiredTasks.map((task) => {
              const isExpanded = expandedTaskId === task.id;
              return (
                <div 
                  key={task.id} 
                  className="bg-white dark:bg-slate-900/90 rounded-xl p-3 border border-amber-100 dark:border-amber-950/60 transition-all shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 flex-wrap">
                        <span>{task.title}</span>
                        <span className="text-[10px] bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-400 font-extrabold px-2 py-0.5 rounded-full uppercase">
                          {task.category}
                        </span>
                      </p>
                      <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" />
                        <span>{textDict.originalDeadline}: {task.endDate} lúc {task.endTime}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 mt-1 md:mt-0">
                      <button
                        onClick={() => handleInitReschedule(task)}
                        className={`text-[11px] px-3 py-1.5 font-bold rounded-xl flex items-center gap-1 ${activePreset.primaryBtn} cursor-pointer`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>{textDict.reschedule}</span>
                        {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                      </button>

                      <button
                        onClick={() => handleMarkFailed(task)}
                        disabled={isUpdating}
                        className="text-[11px] bg-red-100 hover:bg-red-200 text-red-700 dark:bg-red-950/40 dark:text-red-400 dark:hover:bg-red-900/40 px-3 py-1.5 font-bold rounded-xl cursor-pointer disabled:opacity-50"
                      >
                        {textDict.quitTask}
                      </button>
                    </div>
                  </div>

                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="pt-3.5 mt-3 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-3"
                      >
                        <div className="space-y-1">
                          <label className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {textDict.newDeadline}
                          </label>
                          <input 
                            type="date" 
                            value={editDate}
                            onChange={(e) => setEditDate(e.target.value)}
                            className="w-full text-xs p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {textDict.newDueHour}
                          </label>
                          <input 
                            type="time" 
                            value={editTime}
                            onChange={(e) => setEditTime(e.target.value)}
                            className="w-full text-xs p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white"
                          />
                        </div>

                        <div className="sm:col-span-2 pt-2 flex justify-end">
                          <button
                            onClick={() => handlePostponeSubmit(task)}
                            disabled={isUpdating}
                            className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-4 rounded-xl cursor-pointer shadow-md disabled:opacity-50"
                          >
                            {textDict.save}
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
