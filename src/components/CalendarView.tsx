import React, { useState } from "react";
import { 
  ChevronLeft, 
  ChevronRight, 
  CalendarDays, 
  Plus, 
  X, 
  Clock, 
  Sparkles,
  Check, 
  Trash2,
  CalendarCheck
} from "lucide-react";
import { convertSolarToLunar, getHolidaysForDay } from "../utils/lunarCalendar";
import { doc, updateDoc, addDoc, collection, deleteDoc } from "firebase/firestore";
import { db } from "../services/firebase";
import { Task } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface CalendarViewProps {
  userProfile: any;
  tasks: Task[];
  language?: "vi" | "en";
  theme?: string;
}

export default function CalendarView({ userProfile, tasks, language = "vi", theme = "indigo-modern" }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isCtxOpen, setIsCtxOpen] = useState(false);
  const [ctxDate, setCtxDate] = useState("");
  const [ctxPos, setCtxPos] = useState({ x: 0, y: 0 });

  // Quick Action Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskCategory, setTaskCategory] = useState<Task["category"]>("Cá nhân");
  const [taskPriority, setTaskPriority] = useState<Task["priority"]>("Bình thường");
  const [taskStartTime, setTaskStartTime] = useState("09:00");
  const [taskEndTime, setTaskEndTime] = useState("10:00");

  const [rescheduleTask, setRescheduleTask] = useState<Task | null>(null);

  // Navigate Months
  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  // Calendar math calculations
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const getDaysInMonth = () => {
    // 1-indexed days
    const dates = [];
    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 is Sunday, 1 is Monday ...
    
    // Convert to Vietnam/European format: Mon=0, Tue=1 ... Sun=6
    const startOffset = firstDayIndex === 0 ? 6 : firstDayIndex - 1;
    
    const prevMonthDays = new Date(year, month, 0).getDate();
    const currentMonthDays = new Date(year, month + 1, 0).getDate();

    // 1. Padding days from previous month
    for (let i = startOffset - 1; i >= 0; i--) {
      const d = new Date(year, month - 1, prevMonthDays - i);
      dates.push({ date: d, currentMonth: false });
    }

    // 2. Days of current month
    for (let i = 1; i <= currentMonthDays; i++) {
      const d = new Date(year, month, i);
      dates.push({ date: d, currentMonth: true });
    }

    // 3. Padding days from next month to fill grid row multiplier of 7
    let remainingGridSlots = 42 - dates.length; // 6 rows max
    if (remainingGridSlots < 0) remainingGridSlots = 7 + remainingGridSlots; // modular correction
    for (let i = 1; i <= remainingGridSlots; i++) {
      const d = new Date(year, month + 1, i);
      dates.push({ date: d, currentMonth: false });
    }

    return dates;
  };

  const calendarGridDays = getDaysInMonth();
  const DAYS_OF_WEEK = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"];

  // Right click context menu handler
  const handleCellRightClick = (e: React.MouseEvent, dateStr: string) => {
    e.preventDefault();
    setCtxDate(dateStr);
    setCtxPos({ x: e.clientX, y: e.clientY });
    setIsCtxOpen(true);
  };

  const handleCellDoubleClick = (dateStr: string) => {
    setSelectedDate(dateStr);
    setTaskTitle("");
    setShowAddModal(true);
  };

  const handleCreateQuickTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim() || !userProfile?.uid) return;

    try {
      const payload = {
        userId: userProfile.uid,
        title: taskTitle.trim(),
        details: "Được khởi tạo nhanh từ Calendar View",
        category: taskCategory,
        priority: taskPriority,
        startDate: selectedDate,
        endDate: selectedDate,
        startTime: taskStartTime,
        endTime: taskEndTime,
        completed: false,
        createdAt: new Date().toISOString()
      };
      await addDoc(collection(db, "tasks"), payload);
      setTaskTitle("");
      setShowAddModal(false);
      setIsCtxOpen(false);
    } catch (err) {
      console.error(err);
    }
  };

  // Drag and drop or visual date reschedule triggers
  const handleDragStart = (e: React.DragEvent, task: Task) => {
    e.dataTransfer.setData("text/plain", task.id);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); // crucial to accept drop
  };

  const handleDrop = async (e: React.DragEvent, targetDateStr: string) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData("text/plain");
    if (!taskId) return;
    try {
      const docRef = doc(db, "tasks", taskId);
      await updateDoc(docRef, {
        startDate: targetDateStr,
        endDate: targetDateStr
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleComplete = async (task: Task) => {
    try {
      const docRef = doc(db, "tasks", task.id);
      await updateDoc(docRef, { completed: !task.completed });
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteTask = async (task: Task) => {
    if (confirm(`Bạn có muốn xóa kế hoạch "${task.title}"?`)) {
      try {
        await deleteDoc(doc(db, "tasks", task.id));
        setRescheduleTask(null);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleMoveDate = async (newDate: string) => {
    if (!rescheduleTask) return;
    try {
      const docRef = doc(db, "tasks", rescheduleTask.id);
      await updateDoc(docRef, {
        startDate: newDate,
        endDate: newDate
      });
      setRescheduleTask(null);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 py-6 md:px-8 font-sans" id="calendar-view">
      
      {/* Click window handler close context menu */}
      {isCtxOpen && (
        <div className="fixed inset-0 z-40 bg-transparent" onClick={() => setIsCtxOpen(false)} />
      )}

      {/* Header controls layout */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-800 p-5 rounded-3xl border border-slate-100 dark:border-slate-700/60 shadow-sm">
        <div className="flex items-center gap-3">
          <CalendarDays className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white capitalize">
              Lịch Biểu: Tháng {month + 1} / {year}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">Hiển thị lịch dương, lịch âm Việt Nam và tự động đồng bộ kế hoạch</p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center bg-slate-50 dark:bg-slate-700/40 p-1.5 rounded-xl border border-slate-100 dark:border-slate-750">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 hover:bg-white dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-300 transition-all cursor-pointer mr-1"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => setCurrentDate(new Date())}
              className="text-xs font-semibold px-2.5 py-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-800 text-slate-755 hover:text-slate-900 dark:text-slate-300 cursor-pointer"
            >
              Hôm nay
            </button>
            <button
              onClick={handleNextMonth}
              className="p-1.5 hover:bg-white dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-300 transition-all cursor-pointer ml-1"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Instruction indicator info bar */}
      <div className="bg-slate-50 dark:bg-slate-700/20 rounded-2xl p-4 border border-slate-100 dark:border-slate-700/50 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
          <span><strong>Mẹo thao tác nhanh:</strong> Nhấp đúp chuột để tạo nhanh task. Kéo thả pills tiện lợi để đổi ngày làm việc.</span>
        </div>
        <div className="flex items-center gap-3 font-semibold select-none">
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-red-500 rounded-full inline-block"></span> {language === "vi" ? "Ngày Lễ" : "Holidays"}</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-slate-400 rounded-full inline-block"></span> {language === "vi" ? "Lịch Âm" : "Lunar Calendar"}</span>
        </div>
      </div>

      {/* Calendar Grid month layout */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden" id="calendar-grid-container">
        
        {/* Days of week titles */}
        <div className="grid grid-cols-7 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-700/20 select-none">
          {DAYS_OF_WEEK.map((day) => (
            <div key={day} className="py-3 text-center text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest border-r border-slate-100 dark:border-slate-700 last:border-r-0">
              {day}
            </div>
          ))}
        </div>

        {/* Days cells layout */}
        <div className="grid grid-cols-7 grid-rows-6 md:min-h-[660px]">
          {calendarGridDays.map((item, index) => {
            const dateStr = item.date.toISOString().split("T")[0];
            const lunarInfo = convertSolarToLunar(item.date);
            const holidayList = getHolidaysForDay(item.date);
            const isRedHoliday = holidayList.some(h => h.isRed);

            // Filter tasks for this day
            const dayTasks = tasks.filter(t => t.startDate <= dateStr && t.endDate >= dateStr);

            const isToday = new Date().toISOString().split("T")[0] === dateStr;

            return (
              <div
                key={index}
                onContextMenu={(e) => handleCellRightClick(e, dateStr)}
                onDoubleClick={() => handleCellDoubleClick(dateStr)}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, dateStr)}
                className={`p-1.5 md:p-2.5 border-r border-b border-slate-100 dark:border-slate-700 flex flex-col justify-between align-stretch hover:bg-slate-50/40 dark:hover:bg-slate-700/10 min-h-[90px] md:min-h-[110px] relative transition-colors ${
                  item.currentMonth ? "text-slate-900 dark:text-white" : "text-slate-300 dark:text-slate-600 opacity-40 bg-slate-50/10 dark:bg-transparent"
                } ${index % 7 === 6 ? "border-r-0" : ""} ${isToday ? "bg-slate-50/80 dark:bg-slate-700/30" : ""}`}
              >
                {/* Micro calendar label */}
                <div className="flex items-center justify-between select-none">
                  <div className="flex items-baseline gap-1.5">
                    {/* Solar Date */}
                    <span className={`text-sm font-black ${
                      isToday 
                        ? "w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold" 
                        : isRedHoliday 
                          ? "text-red-500 font-bold" 
                          : ""
                    }`}>
                      {item.date.getDate()}
                    </span>

                    {/* Vietnamese Lunar Date in bottom right of standard view */}
                    <span className="text-[10px] text-slate-400 dark:text-slate-500" title={`Âm lịch: Ngày ${lunarInfo.day} tháng ${lunarInfo.month}`}>
                      {lunarInfo.day === 1 ? `1/${lunarInfo.month}` : lunarInfo.day}
                    </span>
                  </div>

                  {/* Holiday miniature tag */}
                  {holidayList.length > 0 && (
                    <span 
                      className={`text-[9px] px-1 py-0.2 rounded font-extrabold truncate max-w-[50px] leading-none ${
                        isRedHoliday 
                          ? "bg-red-50 text-red-500 dark:bg-red-950/20 dark:text-red-400" 
                          : "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400"
                      }`} 
                      title={holidayList.map(h => h.name).join(", ")}
                    >
                      {holidayList[0].name}
                    </span>
                  )}
                </div>

                {/* Day Tasks display lists */}
                <div className="mt-1.5 space-y-1 overflow-y-auto max-h-[70px] md:max-h-[90px]" id={`day-tasks-drawer-${dateStr}`}>
                  {dayTasks.map((t) => (
                    <div
                      key={t.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, t)}
                      onClick={(e) => {
                        e.stopPropagation();
                        setRescheduleTask(t);
                      }}
                      className={`px-1.5 py-0.5 text-[10px] rounded-lg cursor-grab font-bold border truncate transition-all ${
                        t.completed
                          ? "bg-indigo-50 text-indigo-600 border-indigo-100 dark:bg-indigo-950/20 dark:text-indigo-400 dark:border-indigo-900 line-through font-normal"
                          : t.priority === "Khẩn cấp"
                            ? "bg-red-50 text-red-600 border-red-150 dark:bg-red-950/25 dark:text-red-400"
                            : t.priority === "Quan trọng"
                              ? "bg-amber-50 text-amber-600 border-amber-150 dark:bg-amber-950/25 dark:text-amber-400"
                              : "bg-blue-50 text-blue-600 border-blue-150 dark:bg-blue-950/25 dark:text-blue-400"
                      }`}
                      title={`${t.startTime} - ${t.endTime}: ${t.title}`}
                    >
                      {t.title}
                    </div>
                  ))}
                </div>

              </div>
            );
          })}
        </div>

      </div>

      {/* Pop Over Visual Reschedule Control panel (Double check) */}
      <AnimatePresence>
        {rescheduleTask && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="bg-white dark:bg-slate-800 rounded-3xl p-5 w-full max-w-sm shadow-2xl border border-slate-100 dark:border-slate-700"
            >
              <div className="flex items-center justify-between mb-3.5">
                <span className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1 shadow-sm">Kế hoạch sơ bộ</span>
                <button onClick={() => setRescheduleTask(null)} className="p-1 text-slate-500 hover:text-slate-950 cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <h4 className="font-extrabold text-slate-900 dark:text-white text-sm">{rescheduleTask.title}</h4>
              <p className="text-xs text-slate-550 dark:text-slate-400 mt-1">Danh mục: <strong>{rescheduleTask.category}</strong></p>
              
              <div className="mt-4 p-3 bg-slate-50 dark:bg-slate-700/40 rounded-2xl space-y-1 text-xs text-slate-600 dark:text-slate-350 select-none">
                <p><span className="font-semibold">Ngày thực hiện:</span> {rescheduleTask.startDate}</p>
                <p><span className="font-semibold">Thời lượng:</span> {rescheduleTask.startTime} - {rescheduleTask.endTime}</p>
              </div>

              {/* Action operations */}
              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 dark:border-slate-700 pt-3.5">
                <button
                  type="button"
                  onClick={() => handleToggleComplete(rescheduleTask)}
                  className="py-2.5 rounded-xl border border-slate-150 hover:bg-slate-50 dark:border-slate-705 dark:hover:bg-slate-700/60 text-slate-750 dark:text-slate-300 font-bold text-xs cursor-pointer flex justify-center items-center gap-1.5"
                >
                  <Check className="w-4 h-4 text-emerald-500" />
                  <span>{rescheduleTask.completed ? "Mở lại" : "Xong"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteTask(rescheduleTask)}
                  className="py-2.5 rounded-xl border border-red-100 hover:bg-red-50 text-red-500 font-bold text-xs cursor-pointer flex justify-center items-center gap-1.5"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Xóa bỏ</span>
                </button>
              </div>
              
              {/* Reschedule selector assist */}
              <div className="mt-3">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Dời ngày kế hoạch</label>
                <input
                  type="date"
                  value={rescheduleTask.startDate}
                  onChange={(e) => handleMoveDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-xs text-slate-950 dark:text-white font-bold leading-normal focus:outline-none"
                />
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Right Click Custom Context Menu overlay */}
      {isCtxOpen && (
        <div 
          style={{ top: `${ctxPos.y}px`, left: `${ctxPos.x}px` }}
          className="fixed z-50 bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-700 rounded-xl shadow-2xl py-1 w-48 text-left select-none font-sans"
        >
          <button
            onClick={() => {
              setSelectedDate(ctxDate);
              setTaskTitle("");
              setShowAddModal(true);
              setIsCtxOpen(false);
            }}
            className="w-full px-4 py-2 hover:bg-slate-100 dark:hover:bg-slate-805 text-xs text-slate-800 dark:text-white font-bold cursor-pointer"
          >
            ➕ Thêm nhiệm vụ ngày {ctxDate}
          </button>
          <button
            onClick={() => {
              setCurrentDate(new Date());
              setIsCtxOpen(false);
            }}
            className="w-full px-4 py-2 hover:bg-slate-100 dark:hover:bg-slate-805 text-xs text-slate-650 dark:text-slate-400 font-bold cursor-pointer border-t border-slate-100 dark:border-slate-800"
          >
            📅 Về ngày hôm nay
          </button>
        </div>
      )}

      {/* Fast Creation Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-sm shadow-2xl border border-slate-100 dark:border-slate-700"
            >
              <div className="h-16 px-6 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
                <h4 className="font-extrabold text-slate-900 dark:text-white text-sm">Thêm Kế Hoạch Cho Ngày: {selectedDate}</h4>
                <button onClick={() => setShowAddModal(false)} className="p-1 text-slate-400 hover:text-slate-900 cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateQuickTask} className="p-5 space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 text-left">Tên task *</label>
                  <input
                    type="text"
                    required
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="Nhập tên nhiệm vụ..."
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 text-left">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Danh mục</label>
                    <select
                      value={taskCategory}
                      onChange={(e) => setTaskCategory(e.target.value as any)}
                      className="w-full p-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-950 dark:text-white focus:outline-none"
                    >
                      <option value="Cá nhân" className="text-slate-900 bg-white">Cá nhân</option>
                      <option value="Học tập" className="text-slate-900 bg-white">Học tập</option>
                      <option value="Công việc" className="text-slate-900 bg-white">Công việc</option>
                      <option value="Sức khỏe" className="text-slate-900 bg-white">Sức khỏe</option>
                      <option value="Tài chính" className="text-slate-900 bg-white">Tài chính</option>
                      <option value="Gia đình" className="text-slate-900 bg-white">Gia đình</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Cấp độ ưu tiên</label>
                    <select
                      value={taskPriority}
                      onChange={(e) => setTaskPriority(e.target.value as any)}
                      className="w-full p-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-950 dark:text-white focus:outline-none"
                    >
                      <option value="Bình thường" className="text-slate-900 bg-white">Bình thường</option>
                      <option value="Khẩn cấp" className="text-slate-900 bg-white">Khẩn cấp</option>
                      <option value="Quan trọng" className="text-slate-900 bg-white">Quan trọng</option>
                      <option value="Thấp" className="text-slate-900 bg-white">Thấp</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-left">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Giờ bắt đầu</label>
                    <input
                      type="time"
                      value={taskStartTime}
                      onChange={(e) => setTaskStartTime(e.target.value)}
                      className="w-full p-2 border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-xs text-slate-950 dark:text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Giờ kết thúc</label>
                    <input
                      type="time"
                      value={taskEndTime}
                      onChange={(e) => setTaskEndTime(e.target.value)}
                      className="w-full p-2 border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-xs text-slate-950 dark:text-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex gap-2 justify-end border-t border-slate-100 dark:border-slate-700 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-3.5 py-2 hover:bg-slate-50 border border-slate-200 dark:border-slate-700 text-slate-650 dark:text-slate-300 rounded-xl text-[11px] font-bold cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="px-4.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-[11px] font-bold shadow-md cursor-pointer"
                  >
                    Tạo mới
                  </button>
                </div>
              </form>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
