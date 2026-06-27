import React, { useState } from "react";
import { 
  Plus, 
  Trash2, 
  Edit3, 
  Check, 
  X, 
  Search, 
  Filter, 
  ChevronDown, 
  AlertCircle, 
  CalendarDays,
  Clock,
  Briefcase,
  BookOpen,
  Heart,
  DollarSign,
  User,
  Users,
  Grid,
  CheckCircle2,
  Undo2,
  Pin,
  Copy,
  ImagePlus,
  Upload,
  Trophy
} from "lucide-react";
import { collection, addDoc, doc, updateDoc, deleteDoc, writeBatch } from "firebase/firestore";
import { db } from "../services/firebase";
import { Task } from "../types";
import { isTaskExpired, getTaskStatusLabel } from "../utils/taskHelpers";
import { motion, AnimatePresence } from "motion/react";

interface PlansProps {
  userProfile: any;
  tasks: Task[];
  language?: "vi" | "en";
  theme?: string;
}

export default function Plans({ userProfile, tasks, language = "vi", theme = "indigo-modern" }: PlansProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [imageUploadTask, setImageUploadTask] = useState<Task | null>(null);

  // Form State
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [category, setCategory] = useState<Task["category"]>("Công việc");
  const [priority, setPriority] = useState<Task["priority"]>("Bình thường");
  
  // Set default dates to today
  const todayStr = new Date().toISOString().split("T")[0];
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(todayStr);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");

  // Progress & Subtasks states
  const [progress, setProgress] = useState<number>(0);
  const [subtasksInput, setSubtasksInput] = useState<string>("");
  const [tempSubtasks, setTempSubtasks] = useState<{ id: string; text: string; completed: boolean }[]>([]);

  // Recurrence State
  const [recurrenceType, setRecurrenceType] = useState<"none" | "daily" | "weekly" | "monthly" | "yearly">("none");
  const [selectedRepeats, setSelectedRepeats] = useState<string[]>([]); // ["Hai", "Ba", ...]
  
  // Filter/Sort State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState("all");
  const [selectedPriorityFilter, setSelectedPriorityFilter] = useState("all");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"date" | "priority" | "category" | "status">("date");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedYear, setSelectedYear] = useState<string>("all");

  // Validation feedback
  const [formError, setFormError] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const CATEGORIES = ["Học tập", "Công việc", "Sức khỏe", "Tài chính", "Cá nhân", "Gia đình", "Khác"] as const;
  const PRIORITIES = ["Khẩn cấp", "Quan trọng", "Bình thường", "Thấp"] as const;
  const DAYS_OF_WEEK_VI = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"];

  const handleCategoryIcon = (catName: string) => {
    switch (catName) {
      case "Học tập": return <BookOpen className="w-4 h-4 text-indigo-500" />;
      case "Công việc": return <Briefcase className="w-4 h-4 text-sky-500" />;
      case "Sức khỏe": return <Heart className="w-4 h-4 text-emerald-500" />;
      case "Tài chính": return <DollarSign className="w-4 h-4 text-amber-500" />;
      case "Cá nhân": return <User className="w-4 h-4 text-purple-500" />;
      case "Gia đình": return <Users className="w-4 h-4 text-pink-500" />;
      default: return <Grid className="w-4 h-4 text-slate-500" />;
    }
  };

  const validateTimes = (sD: string, eD: string, sT: string, eT: string): boolean => {
    setFormError(null);
    if (!title.trim()) {
      setFormError("Tên kế hoạch không được để trống.");
      return false;
    }
    
    const startObj = new Date(`${sD}T${sT}`);
    const endObj = new Date(`${eD}T${eT}`);

    if (isNaN(startObj.getTime()) || isNaN(endObj.getTime())) {
      setFormError("Định dạng Ngày/Giờ không chính xác hoặc không hợp lệ.");
      return false;
    }

    if (endObj < startObj) {
      setFormError("Ngày/Giờ kết thúc phải lớn hơn Ngày/Giờ bắt đầu kế hoạch.");
      return false;
    }

    return true;
  };

  const handleToggleDay = (day: string) => {
    let nextRepeats: string[];
    if (selectedRepeats.includes(day)) {
      nextRepeats = selectedRepeats.filter(d => d !== day);
    } else {
      nextRepeats = [...selectedRepeats, day];
    }
    setSelectedRepeats(nextRepeats);
    setRecurrenceType(nextRepeats.length > 0 ? "weekly" : "none");
  };

  const handleSelectAllWeek = () => {
    if (selectedRepeats.length === DAYS_OF_WEEK_VI.length) {
      setSelectedRepeats([]);
      setRecurrenceType("none");
    } else {
      setSelectedRepeats([...DAYS_OF_WEEK_VI]);
      setRecurrenceType("weekly");
    }
  };

  const handleAddTempSubtask = () => {
    if (!subtasksInput.trim()) return;
    setTempSubtasks([
      ...tempSubtasks,
      { id: `st_${Date.now()}`, text: subtasksInput.trim(), completed: false }
    ]);
    setSubtasksInput("");
  };

  const handleRemoveTempSubtask = (id: string) => {
    setTempSubtasks(tempSubtasks.filter(st => st.id !== id));
  };

  const resetForm = () => {
    setTitle("");
    setDetails("");
    setCategory("Công việc");
    setPriority("Bình thường");
    setStartDate(todayStr);
    setEndDate(todayStr);
    setStartTime("09:00");
    setEndTime("10:00");
    setRecurrenceType("none");
    setSelectedRepeats([]);
    setProgress(0);
    setTempSubtasks([]);
    setSubtasksInput("");
    setFormError(null);
    setEditingTask(null);
  };

  // Toast trigger
  const triggerToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 3000);
  };

  const handleCreateOrUpdateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile?.uid) return;

    if (!validateTimes(startDate, endDate, startTime, endTime)) {
      return;
    }

    try {
      const taskPayload = {
        userId: userProfile.uid,
        title: title.trim(),
        details: details.trim(),
        category,
        priority,
        startDate,
        endDate,
        startTime,
        endTime,
        completed: progress === 100,
        progress: progress,
        subtasks: tempSubtasks,
        createdAt: editingTask ? editingTask.createdAt : new Date().toISOString(),
      } as any;

      if (editingTask) {
        // Update Single Task
        const taskDoc = doc(db, "tasks", editingTask.id);
        await updateDoc(taskDoc, taskPayload);
        triggerToast("Cập nhật kế hoạch thành công!");
      } else {
        // Create new tasks (including Recurrence Generations if selected)
        const batch = writeBatch(db);
        const recurrenceId = recurrenceType !== "none" ? `rec_${Date.now()}` : undefined;

        if (recurrenceType === "none") {
          // Normal Single Task
          const taskRef = collection(db, "tasks");
          await addDoc(taskRef, taskPayload);
        } else {
          // Store original recurrence metadata
          const recRef = doc(collection(db, "task_recurrences"));
          await addDoc(collection(db, "task_recurrences"), {
            id: recRef.id,
            userId: userProfile.uid,
            type: recurrenceType,
            daysOfWeek: selectedRepeats,
            taskId: "chain_parent",
            createdAt: new Date().toISOString()
          });

          // Generate physical occurrences in the tasks collection
          // Generate up to 10 repeating entries dynamically to preserve performance
          let count = 0;
          let currentDay = new Date(startDate);
          const limitDays = 60; // scan max 60 days forward
          let dCount = 0;

          while (count < 10 && dCount < limitDays) {
            const currentDayStr = currentDay.toISOString().split("T")[0];
            let shouldSpawn = false;

            if (recurrenceType === "daily") {
              shouldSpawn = true;
            } else if (recurrenceType === "weekly") {
              const dowInt = (currentDay.getDay() + 6) % 7; // Map 0 (Sunday) -> 6, 1 (Monday) -> 0
              const viConvert = DAYS_OF_WEEK_VI[dowInt];
              shouldSpawn = selectedRepeats.includes(viConvert);
            } else if (recurrenceType === "monthly") {
              // Same day of month
              shouldSpawn = currentDay.getDate() === new Date(startDate).getDate();
            } else if (recurrenceType === "yearly") {
              // Same date
              shouldSpawn = currentDay.getDate() === new Date(startDate).getDate() && 
                            currentDay.getMonth() === new Date(startDate).getMonth();
            }

            if (shouldSpawn) {
              const newOccurrenceRef = doc(collection(db, "tasks"));
              batch.set(newOccurrenceRef, {
                ...taskPayload,
                id: newOccurrenceRef.id,
                startDate: currentDayStr,
                endDate: currentDayStr, // Occurrence defaults to single day range
                recurrenceId: recurrenceId || recRef.id
              });
              count++;
            }

            currentDay.setDate(currentDay.getDate() + 1);
            dCount++;
          }
          await batch.commit();
        }
        triggerToast("Khởi tạo kế hoạch và các chuỗi lặp thành công!");
      }

      setShowAddModal(false);
      resetForm();
    } catch (err) {
      console.error(err);
      setFormError("Lỗi đồng bộ Firestore: Vui lòng kiểm tra lại quyền.");
    }
  };

  const handleEditInit = (task: Task) => {
    setEditingTask(task);
    setTitle(task.title);
    setDetails(task.details || "");
    setCategory(task.category);
    setPriority(task.priority);
    setStartDate(task.startDate);
    setEndDate(task.endDate);
    setStartTime(task.startTime);
    setEndTime(task.endTime);
    setRecurrenceType("none");
    setSelectedRepeats([]);
    setProgress(task.progress || 0);
    setTempSubtasks(task.subtasks || []);
    setSubtasksInput("");
    setShowAddModal(true);
  };

  const handleToggleComplete = async (task: Task) => {
    if (task.failed) {
      alert(language === "vi" 
        ? "Nhiệm vụ này đã được đánh dấu là không hoàn thành. Bạn không thể hoàn thành nó trừ khi xóa bỏ trạng thái thất bại." 
        : "This task has been marked as failed. You cannot complete it unless you undo the failed state first.");
      return;
    }
    
    if (isTaskExpired(task) && !task.completed) {
      alert(language === "vi"
        ? "Nhiệm vụ này đã quá hạn thực hiện! Bạn phải gia hạn thời điểm hoặc dời lịch ở thông báo đầu trang trước khi có thể đánh dấu hoàn thành."
        : "This task has expired! You must edit/extend the due date in the alert banner at the top of the screen before marking it complete.");
      return;
    }

    try {
      const taskDoc = doc(db, "tasks", task.id);
      await updateDoc(taskDoc, {
        completed: !task.completed,
        progress: !task.completed ? 100 : 0, // toggle to 100% or 0%
        completedAt: !task.completed ? new Date().toISOString() : null
      });
      triggerToast(task.completed 
        ? (language === "vi" ? "Đã khôi phục nhiệm vụ về trạng thái Đang Làm" : "Reverted task to active status") 
        : (language === "vi" ? "Chúc mừng bạn đã hoàn thành nhiệm vụ tuyệt vời này!" : "Congratulations on completing this plan!"));
      
      if (!task.completed) {
        setImageUploadTask({ ...task, completed: true });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !imageUploadTask) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;
        
        const MAX_DIMENSION = 1600;
        if (width > height && width > MAX_DIMENSION) {
          height *= MAX_DIMENSION / width;
          width = MAX_DIMENSION;
        } else if (height > MAX_DIMENSION) {
          width *= MAX_DIMENSION / height;
          height = MAX_DIMENSION;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, width, height);

        const compressedBase64 = canvas.toDataURL("image/jpeg", 0.6);

        try {
          const taskDoc = doc(db, "tasks", imageUploadTask.id);
          await updateDoc(taskDoc, {
            completionImage: compressedBase64
          });
          triggerToast(language === "vi" ? "Đã lưu ảnh kỷ niệm thành công!" : "Memory image saved successfully!");
          setImageUploadTask(null);
        } catch (err) {
          console.error(err);
          triggerToast(language === "vi" ? "Lỗi: Không thể lưu ảnh." : "Error: Cannot save image.");
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleUpdateProgressDirectly = async (task: Task, prg: number) => {
    if (task.failed) return;
    try {
      const taskDoc = doc(db, "tasks", task.id);
      await updateDoc(taskDoc, {
        progress: prg,
        completed: prg === 100,
        completedAt: prg === 100 ? new Date().toISOString() : null
      });
      triggerToast(`Đã cập nhật tiến độ kế hoạch thành ${prg}%!`);
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleSubtask = async (task: Task, subtaskId: string) => {
    if (task.failed) return;
    const updatedSubtasks = (task.subtasks || []).map(st => {
      if (st.id === subtaskId) return { ...st, completed: !st.completed };
      return st;
    });

    const completedCount = updatedSubtasks.filter(st => st.completed).length;
    const totalCount = updatedSubtasks.length;
    const calculatedProgress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : task.progress || 0;

    try {
      const taskDoc = doc(db, "tasks", task.id);
      await updateDoc(taskDoc, {
        subtasks: updatedSubtasks,
        progress: calculatedProgress,
        completed: calculatedProgress === 100,
        completedAt: calculatedProgress === 100 ? new Date().toISOString() : null
      });
      triggerToast("Đã cập nhật nhiệm vụ con thành công!");
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleFailed = async (task: Task) => {
    if (task.completed) {
      alert(language === "vi"
        ? "Nhiệm vụ này đã hoàn thành. Bạn không thể đánh dấu thất bại."
        : "This task is already completed. You cannot mark it as failed.");
      return;
    }

    try {
      const taskDoc = doc(db, "tasks", task.id);
      const newFailedValue = !task.failed;
      await updateDoc(taskDoc, {
        failed: newFailedValue,
        failedAt: newFailedValue ? new Date().toISOString() : null
      });
      triggerToast(newFailedValue
        ? (language === "vi" ? "Đã đánh dấu kế hoạch này Không Hoàn Thành!" : "Marked plan as failed.")
        : (language === "vi" ? "Đã khôi phục trạng thái kế hoạch!" : "Restored plan status."));
    } catch (err) {
      console.error(err);
    }
  };

  const handleTogglePin = async (task: Task) => {
    try {
      const taskDoc = doc(db, "tasks", task.id);
      await updateDoc(taskDoc, { pinned: !task.pinned });
    } catch (err) {
      console.error(err);
    }
  };

  const handleDuplicateTask = async (task: Task) => {
    try {
      const taskData = {
        userId: userProfile.uid,
        title: `${task.title} (Bản sao)`,
        details: task.details,
        category: task.category,
        priority: task.priority,
        startDate: task.startDate,
        endDate: task.endDate,
        startTime: task.startTime,
        endTime: task.endTime,
        completed: false,
        progress: 0,
        subtasks: task.subtasks?.map(st => ({ ...st, completed: false })) || [],
        createdAt: new Date().toISOString()
      };
      await addDoc(collection(db, "tasks"), taskData);
      triggerToast("Đã nhân bản kế hoạch!");
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (confirm("Bạn có chắc chắn muốn xóa kế hoạch này?")) {
      try {
        await deleteDoc(doc(db, "tasks", taskId));
        triggerToast("Đã xóa kế hoạch khỏi tài khoản!");
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Filters and Sorting implementation
  const getFilteredTasks = () => {
    let result = [...tasks];

    // Search query constraint
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(t => t.title.toLowerCase().includes(query) || t.details?.toLowerCase().includes(query));
    }

    // Category filter
    if (selectedCategoryFilter !== "all") {
      result = result.filter(t => t.category === selectedCategoryFilter);
    }

    // Priority filter
    if (selectedPriorityFilter !== "all") {
      result = result.filter(t => t.priority === selectedPriorityFilter);
    }

    // Status filter
    if (selectedStatusFilter !== "all") {
      const isComp = selectedStatusFilter === "completed";
      result = result.filter(t => t.completed === isComp);
    }

    // Year filter
    if (selectedYear !== "all") {
      result = result.filter(t => t.startDate.startsWith(selectedYear));
    }

    // Sorting
    result.sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;

      if (sortBy === "date") {
        return `${a.startDate}T${a.startTime}`.localeCompare(`${b.startDate}T${b.startTime}`);
      }
      if (sortBy === "priority") {
        const priorityWeights = { "Khẩn cấp": 4, "Quan trọng": 3, "Bình thường": 2, "Thấp": 1 };
        return (priorityWeights[b.priority] || 0) - (priorityWeights[a.priority] || 0);
      }
      if (sortBy === "category") {
        return a.category.localeCompare(b.category);
      }
      if (sortBy === "status") {
        return (a.completed ? 1 : 0) - (b.completed ? 1 : 0);
      }
      return 0;
    });

    return result;
  };

  const filteredTasks = getFilteredTasks();
  const ITEMS_PER_PAGE = 20;
  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / ITEMS_PER_PAGE));
  const paginatedTasks = filteredTasks.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  // Get unique years from tasks for the year filter
  const availableYears = Array.from(new Set(tasks.map(t => t.startDate.substring(0, 4)))).sort((a, b) => b.localeCompare(a));

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 py-6 md:px-8 font-sans" id="plans-view">
      
      {/* Dynamic Success alerts */}
      <AnimatePresence>
        {successToast && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white dark:bg-indigo-600 py-3.5 px-6 rounded-2xl flex items-center gap-3 shadow-2xl font-bold border border-slate-800 dark:border-indigo-500 text-xs"
          >
            <CheckCircle2 className="w-5 h-5 text-indigo-400 dark:text-white" />
            <span>{successToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-800 p-6 rounded-3xl border border-slate-100 dark:border-slate-700/60 shadow-sm">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">Kiến tạo & Quản lý Kế hoạch</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Lập danh sách, chỉ định thời lượng biểu và theo dõi hiệu năng hoàn thành</p>
        </div>
        
        <button
          onClick={() => { resetForm(); setShowAddModal(true); }}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-xl text-xs font-bold shadow-md shadow-indigo-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer relative overflow-hidden"
        >
          <Plus className="w-4.5 h-4.5" />
          <span>Thêm Kế Hoạch Mới</span>
        </button>
      </div>

      {/* Filters, search and Sorting Grid */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
            <input
              type="text"
              placeholder="Tìm kiếm kế hoạch..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Year Filter */}
          <select
            value={selectedYear}
            onChange={(e) => { setSelectedYear(e.target.value); setCurrentPage(1); }}
            className="w-full px-3 py-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">{language === "vi" ? "Tất cả các năm" : "All Years"}</option>
            {availableYears.map(year => <option key={year} value={year}>{year}</option>)}
          </select>

          {/* Category Filter */}
          <select
            value={selectedCategoryFilter}
            onChange={(e) => setSelectedCategoryFilter(e.target.value)}
            className="w-full px-3 py-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">Tất cả danh mục</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>

          {/* Priority filter */}
          <select
            value={selectedPriorityFilter}
            onChange={(e) => setSelectedPriorityFilter(e.target.value)}
            className="w-full px-3 py-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">Mọi mức độ ưu tiên</option>
            {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
          </select>

          {/* Status filter */}
          <select
            value={selectedStatusFilter}
            onChange={(e) => setSelectedStatusFilter(e.target.value)}
            className="w-full px-3 py-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="pending">Đang làm (Đang xử lý)</option>
            <option value="completed">Đã hoàn thành</option>
          </select>

        </div>

        {/* Quick sort buttons footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-50 dark:border-slate-700/60 pt-4">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Sắp xếp theo:</span>
            <div className="flex gap-1">
              {[
                { id: "date", label: "Thời gian" },
                { id: "priority", label: "Độ ưu tiên" },
                { id: "category", label: "Danh mục" },
                { id: "status", label: "Trạng thái" }
              ].map(opt => (
                <button
                  key={opt.id}
                  onClick={() => setSortBy(opt.id as any)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                    sortBy === opt.id 
                      ? "bg-slate-900 dark:bg-indigo-600 text-white" 
                      : "bg-slate-50 dark:bg-slate-700/40 text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            Tìm thấy <strong className="text-slate-900 dark:text-white">{filteredTasks.length}</strong> kế hoạch
          </span>
        </div>
      </div>

      {/* Main Task Entries list */}
      <div className="space-y-3" id="task-list">
        {paginatedTasks.length > 0 ? (
          paginatedTasks.map((t) => (
            <div 
              key={t.id} 
              className={`p-4 md:p-5 rounded-2xl border bg-white dark:bg-slate-800 transition-all duration-200 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs ${
                t.completed 
                  ? "border-indigo-100 dark:border-indigo-950/40 bg-indigo-50/5 dark:bg-indigo-950/10 opacity-75" 
                  : "border-slate-100 dark:border-slate-700 hover:border-slate-200 dark:hover:border-slate-600"
              }`}
            >
              
              {/* Task Details Info structure */}
              <div className="flex items-start gap-4 flex-1">
                
                {/* Complete & Failed Status Checkboxes Container */}
                <div className="flex flex-row items-center gap-2 mt-1 flex-shrink-0" id={`task-status-box-${t.id}`}>
                  {/* Complete Checkbox */}
                  <button
                    onClick={() => handleToggleComplete(t)}
                    disabled={t.failed}
                    className={`w-6 h-6 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                      t.completed 
                        ? "bg-emerald-500 border-emerald-500 text-white shadow-xs shadow-emerald-500/15" 
                        : isTaskExpired(t)
                          ? "border-amber-400 text-amber-500 bg-amber-50 dark:bg-amber-950/20"
                          : t.failed
                            ? "border-slate-200 text-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-850 cursor-not-allowed text-transparent"
                            : "border-slate-400/80 hover:border-emerald-500 hover:text-emerald-500 text-transparent"
                    }`}
                    title={t.completed ? "Hoàn tác" : isTaskExpired(t) ? "Đã quá hạn (Bị khóa - Cần dời hạn ở thông báo)" : "Hoàn thành nhiệm vụ"}
                  >
                    {isTaskExpired(t) ? (
                      <span className="text-[10px] font-black leading-none pb-0.5">🔒</span>
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {/* Failed Checkbox */}
                  <button
                    onClick={() => handleToggleFailed(t)}
                    disabled={t.completed}
                    className={`w-6 h-6 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                      t.failed 
                        ? "bg-red-500 border-red-500 text-white shadow-xs shadow-red-500/15" 
                        : t.completed
                          ? "border-slate-200 text-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-850 cursor-not-allowed text-transparent"
                          : "border-slate-400/80 hover:border-red-500 hover:text-red-500 text-transparent"
                    }`}
                    title={t.failed ? "Hoàn tác trạng thái thất bại" : "Đánh dấu Không hoàn thành"}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {t.pinned && (
                      <span className="text-amber-500" title="Đã ghim">
                        <Pin className="w-3.5 h-3.5 fill-amber-500" />
                      </span>
                    )}
                    <p className={`text-sm font-bold text-slate-800 dark:text-white ${
                      t.completed 
                        ? "line-through text-slate-400 dark:text-slate-500 font-normal" 
                        : t.failed
                          ? "line-through text-red-500 dark:text-red-400 font-normal italic"
                          : isTaskExpired(t)
                            ? "text-amber-600 dark:text-amber-400 font-black italic"
                            : ""
                    }`}>
                      {t.title}
                    </p>

                    {/* Category tag */}
                    <div className="flex items-center gap-1 bg-slate-50 dark:bg-slate-700/50 px-2 py-0.5 rounded-lg text-[10px] font-bold text-slate-500 dark:text-slate-300">
                      {handleCategoryIcon(t.category)}
                      <span>{t.category}</span>
                    </div>

                    {/* Priority badge */}
                    <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                      t.priority === "Khẩn cấp" 
                        ? "bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400" 
                        : t.priority === "Quan trọng" 
                          ? "bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400" 
                          : t.priority === "Bình thường" 
                            ? "bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400" 
                            : "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300"
                    }`}>
                      {t.priority}
                    </span>

                    {/* Failed tag indicator */}
                    {t.failed && (
                      <span className="bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400 font-black text-[9px] px-1.5 py-0.5 rounded uppercase border border-red-200">
                        {language === "vi" ? "Không hoàn thành" : "Failed"}
                      </span>
                    )}

                    {/* Expired lock indicator */}
                    {isTaskExpired(t) && (
                      <span className="bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400 font-black text-[9px] px-1.5 py-0.5 rounded uppercase border border-amber-200 animate-pulse">
                        {language === "vi" ? "Đã quá hạn (Khóa)" : "Overdue (Locked)"}
                      </span>
                    )}

                    {/* Recurrent tag indicator */}
                    {t.recurrenceId && (
                      <span className="bg-purple-50 text-purple-600 dark:bg-purple-950/30 dark:text-purple-400 font-bold text-[9px] px-1.5 py-0.5 rounded">
                        Lặp lại
                      </span>
                    )}
                  </div>
                  
                  {/* Task details text */}
                  {t.details && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 max-w-xl font-medium">{t.details}</p>
                  )}

                  {/* Interactive Progress Bar & Quick Adjusters */}
                  <div className="mt-3 bg-slate-50/50 dark:bg-slate-900/20 border border-slate-100/50 dark:border-slate-700/30 p-3 rounded-xl max-w-xl">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                      <span>Tiến độ kế hoạch: {t.progress || 0}%</span>
                      {t.completed ? (
                        <span className="text-emerald-500 font-extrabold flex items-center gap-0.5">✓ Hoàn thành</span>
                      ) : t.failed ? (
                        <span className="text-red-500 font-extrabold">✕ Thất bại</span>
                      ) : (
                        <span className="text-indigo-500 dark:text-indigo-400 font-extrabold">Đang thực hiện</span>
                      )}
                    </div>
                    {/* Progress slider bar representation */}
                    <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden mb-2">
                      <div 
                        className={`h-full transition-all duration-350 ${
                          t.completed 
                            ? "bg-emerald-500" 
                            : (t.progress || 0) >= 75 
                              ? "bg-indigo-500" 
                              : (t.progress || 0) >= 50 
                                ? "bg-sky-500" 
                                : "bg-amber-500"
                        }`} 
                        style={{ width: `${t.progress || 0}%` }}
                      />
                    </div>
                    {/* Quick percentage adjustment buttons */}
                    {!t.completed && !t.failed && (
                      <div className="flex items-center flex-wrap gap-1.5 mt-2 select-none">
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 font-extrabold uppercase mr-1 w-full sm:w-auto">Đặt tiến độ:</span>
                        {[0, 25, 50, 75, 100].map((prg) => (
                          <button
                            key={prg}
                            onClick={() => handleUpdateProgressDirectly(t, prg)}
                            className={`px-2 py-0.5 rounded text-[10px] font-extrabold border transition-all cursor-pointer ${
                              (t.progress || 0) === prg
                                ? "bg-indigo-600 border-indigo-600 text-white shadow-xs shadow-indigo-500/10"
                                : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100"
                            }`}
                          >
                            {prg}%
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Subtasks (Checklist) Rendering */}
                  {t.subtasks && t.subtasks.length > 0 && (
                    <div className="mt-3 space-y-2 max-w-xl">
                      <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Nhiệm vụ con ({t.subtasks.filter(st => st.completed).length}/{t.subtasks.length}):</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-50/30 dark:bg-slate-900/10 p-2 rounded-xl border border-slate-100/30 dark:border-slate-700/20">
                        {t.subtasks.map((st) => (
                          <div 
                            key={st.id} 
                            onClick={() => handleToggleSubtask(t, st.id)}
                            className="flex items-center gap-2 p-1.5 rounded-lg bg-white dark:bg-slate-800/85 hover:bg-slate-50 dark:hover:bg-slate-700/55 transition-colors border border-slate-100/50 dark:border-slate-700/30 cursor-pointer"
                          >
                            <span className={`w-3.5 h-3.5 rounded border flex items-center justify-center transition-all ${
                              st.completed 
                                ? "bg-indigo-600 border-indigo-600 text-white" 
                                : "border-slate-300 dark:border-slate-600"
                            }`}>
                              {st.completed && <Check className="w-2.5 h-2.5 stroke-[3px]" />}
                            </span>
                            <span className={`text-[11px] font-medium truncate ${
                              st.completed 
                                ? "line-through text-slate-400 dark:text-slate-500" 
                                : "text-slate-700 dark:text-slate-200"
                            }`}>
                              {st.text}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Timing block display */}
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-400 dark:text-slate-500 mt-2 font-bold select-none">
                    <span className="flex items-center gap-1">
                      <CalendarDays className="w-3.5 h-3.5" />
                      <span>{t.startDate === t.endDate ? t.startDate : `${t.startDate} đến ${t.endDate}`}</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{t.startTime} - {t.endTime}</span>
                    </span>
                  </div>
                </div>

              </div>

              {/* Manipulation controls (Edit, Delete, Pin, Duplicate) */}
              <div className="flex items-center justify-end gap-2 border-t md:border-t-0 border-slate-50 dark:border-slate-700/60 pt-3 md:pt-0">
                <button
                  onClick={() => setImageUploadTask(t)}
                  className="p-2 border border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl cursor-pointer"
                  title="Thêm ảnh kỷ niệm"
                >
                  <ImagePlus className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleTogglePin(t)}
                  className={`p-2 border border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl cursor-pointer ${
                    t.pinned ? "text-amber-500 bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800" : ""
                  }`}
                  title={t.pinned ? "Bỏ ghim" : "Ghim lên đầu"}
                >
                  <Pin className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDuplicateTask(t)}
                  className="p-2 border border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl cursor-pointer"
                  title="Nhân bản kế hoạch"
                >
                  <Copy className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleToggleComplete(t)}
                  className={`p-2 border border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl cursor-pointer ${
                    t.completed ? "text-indigo-600 dark:text-indigo-400 bg-indigo-50/20" : ""
                  }`}
                  title={t.completed ? "Hoàn tác" : "Hoàn thành"}
                >
                  {t.completed ? <Undo2 className="w-4 h-4" /> : <Check className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => handleEditInit(t)}
                  className="p-2 border border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl cursor-pointer"
                  title="Sửa kế hoạch"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDeleteTask(t.id)}
                  className="p-2 border border-red-100 hover:bg-red-50 text-red-500 rounded-xl cursor-pointer"
                  title="Xóa kế hoạch"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

            </div>
          ))
        ) : (
          <div className="py-20 text-center bg-white dark:bg-slate-800 border border-dashed border-slate-200 dark:border-slate-700 rounded-3xl p-6">
            <CalendarDays className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto" />
            <h4 className="text-sm font-bold text-slate-800 dark:text-white mt-4">Không tìm thấy kế hoạch kết nối</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">Vui lòng điều chỉnh lại bộ lọc hoặc nhấp vào Thêm Kế Hoạch Mới để kiến thiết bảng biểu của mình.</p>
          </div>
        )}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 mt-8">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl disabled:opacity-50 font-bold text-sm"
          >
            {language === "vi" ? "Trước" : "Prev"}
          </button>
          <span className="text-sm font-bold text-slate-500">
            {currentPage} / {totalPages}
          </span>
          <button
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl disabled:opacity-50 font-bold text-sm"
          >
            {language === "vi" ? "Tiếp" : "Next"}
          </button>
        </div>
      )}

      {/* Structured Modal Dialog for Task Insertion/Modification */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-lg shadow-2xl border border-slate-100 dark:border-slate-700 max-h-[90vh] overflow-y-auto"
            >
              <div className="h-16 px-6 border-b border-slate-150 dark:border-slate-705 flex items-center justify-between">
                <h3 className="font-extrabold text-slate-900 dark:text-white">
                  {editingTask ? "Cập Nhật Kế Hoạch" : "Khởi Tạo Kế Hoạch Mới"}
                </h3>
                <button onClick={() => setShowAddModal(false)} className="p-1 box-content text-slate-450 hover:text-slate-900 cursor-pointer">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleCreateOrUpdateTask} className="p-6 space-y-4">
                
                {/* Form Error warning banner */}
                {formError && (
                  <div className="bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 p-3 rounded-xl border border-red-100 dark:border-red-900 flex items-start gap-2.5 text-xs">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span className="font-bold">{formError}</span>
                  </div>
                )}

                {/* Task Title */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-450 uppercase mb-1">Tên kế hoạch *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ví dụ: Họp phòng chiến lược quý II, Nghiên cứu báo cáo..."
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-4 py-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>

                {/* Task Details */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-450 uppercase mb-1">Chi tiết kế hoạch</label>
                  <textarea
                    placeholder="Nhập ghi chú chi tiết bổ sung cho kế hoạch..."
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    rows={3}
                    className="w-full px-4 py-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none placeholder-slate-400"
                  />
                </div>

                {/* Category & Priority selector row */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-450 uppercase mb-1">Danh mục</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as any)}
                      className="w-full p-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none"
                    >
                      {CATEGORIES.map(c => <option key={c} value={c} className="text-slate-900 bg-white">{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-450 uppercase mb-1">Độ ưu tiên</label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as any)}
                      className="w-full p-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none"
                    >
                      {PRIORITIES.map(p => <option key={p} value={p} className="text-slate-900 bg-white">{p}</option>)}
                    </select>
                  </div>
                </div>

                {/* Timing configuration: Starts and Ends */}
                <div className="grid grid-cols-2 gap-4 border-t border-slate-100 dark:border-slate-700 pt-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-450 uppercase mb-1">Ngày bắt đầu *</label>
                    <input
                      type="date"
                      required
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full p-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-450 uppercase mb-1">Ngày kết thúc *</label>
                    <input
                      type="date"
                      required
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full p-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-450 uppercase mb-1">Giờ bắt đầu *</label>
                    <input
                      type="time"
                      required
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full p-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-455 uppercase mb-1">Giờ kết thúc *</label>
                    <input
                      type="time"
                      required
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full p-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* Progress configuration in form */}
                <div className="border-t border-slate-100 dark:border-slate-700 pt-3">
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-450 uppercase">Tiến độ kế hoạch ({progress}%)</label>
                    <div className="flex gap-1.5">
                      {[0, 25, 50, 75, 100].map(val => (
                        <button
                          type="button"
                          key={val}
                          onClick={() => setProgress(val)}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                            progress === val
                              ? "bg-indigo-600 text-white"
                              : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                          }`}
                        >
                          {val}%
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="25"
                    value={progress}
                    onChange={(e) => setProgress(parseInt(e.target.value, 10))}
                    className="w-full h-1.5 bg-slate-100 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                </div>

                {/* Subtasks configuration in form */}
                <div className="border-t border-slate-100 dark:border-slate-700 pt-3">
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-450 uppercase mb-1">Danh sách nhiệm vụ con (Checklist)</label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      placeholder="Nhập nhiệm vụ con..."
                      value={subtasksInput}
                      onChange={(e) => setSubtasksInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddTempSubtask();
                        }
                      }}
                      className="flex-1 px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddTempSubtask}
                      className="px-3 bg-slate-900 hover:bg-slate-850 dark:bg-indigo-600 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
                    >
                      Thêm
                    </button>
                  </div>

                  {tempSubtasks.length > 0 && (
                    <div className="bg-slate-50 dark:bg-slate-900/40 p-3 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1.5 max-h-40 overflow-y-auto">
                      {tempSubtasks.map((st) => (
                        <div key={st.id} className="flex items-center justify-between gap-2 p-1.5 bg-white dark:bg-slate-800 rounded-lg shadow-xs text-xs">
                          <span className="text-slate-800 dark:text-slate-200 truncate pr-2 font-medium">{st.text}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveTempSubtask(st.id)}
                            className="text-red-500 hover:text-red-700 text-[10px] font-bold uppercase tracking-wider px-1"
                          >
                            Xóa
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Actions bottom controls */}
                <div className="flex gap-3 justify-end border-t border-slate-100 dark:border-slate-700 pt-4 mt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-500/10 cursor-pointer"
                  >
                    {editingTask ? "Xác nhận cập nhật" : "Tạo kế hoạch"}
                  </button>
                </div>

              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Memory Image Upload Modal */}
      <AnimatePresence>
        {imageUploadTask && (
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-900 rounded-3xl p-6 w-full max-w-md shadow-2xl border border-slate-100 dark:border-slate-800"
            >
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center">
                    <Trophy className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <h3 className="text-base font-black text-slate-800 dark:text-white">
                    {language === "vi" ? "Chúc mừng bạn!" : "Congratulations!"}
                  </h3>
                </div>
                <button onClick={() => setImageUploadTask(null)} className="p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300 mb-6">
                {language === "vi" 
                  ? `Bạn đã hoàn thành: "${imageUploadTask.title}". Bạn có muốn tải lên một bức ảnh kỷ niệm để lưu lại cho ${new Date().getFullYear()} Replay cuối năm không?`
                  : `You completed: "${imageUploadTask.title}". Would you like to upload a memory photo to save for your end of year Replay?`}
              </p>

              <div className="flex flex-col gap-4">
                <label className="w-full flex items-center justify-center gap-2 py-3.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 rounded-xl border border-indigo-200 dark:border-indigo-500/30 cursor-pointer transition-colors font-bold text-sm">
                  <ImagePlus className="w-5 h-5" />
                  {language === "vi" ? "Chọn ảnh kỷ niệm" : "Choose Photo"}
                  <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                </label>
                
                <button onClick={() => setImageUploadTask(null)} className="w-full py-3.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl font-bold text-sm transition-colors cursor-pointer">
                  {language === "vi" ? "Bỏ qua lần này" : "Skip for now"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
