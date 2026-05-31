import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, Cell, ReferenceLine } from "recharts";
import { Task } from "../types";
import { BarChart3, CheckSquare, ListTodo, Award, PieChart, Timer, Sparkles } from "lucide-react";

interface StatisticsProps {
  tasks: Task[];
  language?: "vi" | "en";
  theme?: string;
}

export default function Statistics({ tasks, language = "vi", theme = "indigo-modern" }: StatisticsProps) {
  // 1. Overall aggregations
  const totalCount = tasks.length;
  const completedTasks = tasks.filter(t => t.completed);
  const completedCount = completedTasks.length;
  const completionRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  // 2. Compute Weekly Performance dataset: Mon - Sun counts for Recharts
  const DAYS_OF_WEEK_VI = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"];
  
  const getWeeklyBarChartData = () => {
    const counts = [0, 0, 0, 0, 0, 0, 0];
    const compCounts = [0, 0, 0, 0, 0, 0, 0];
    const now = new Date();
    // find start of current week
    const currentWeekStart = new Date();
    currentWeekStart.setDate(now.getDate() - (now.getDay() === 0 ? 6 : now.getDay() - 1));
    currentWeekStart.setHours(0,0,0,0);

    tasks.forEach(t => {
      const taskDate = new Date(t.startDate + "T00:00:00");
      if (taskDate >= currentWeekStart) {
        const dow = (taskDate.getDay() + 6) % 7; // Wed is 2, etc.
        counts[dow]++;
        if (t.completed) {
          compCounts[dow]++;
        }
      }
    });

    return DAYS_OF_WEEK_VI.map((day, idx) => ({
      name: day,
      "Tổng số": counts[idx],
      "Đã xong": compCounts[idx]
    }));
  };

  const weeklyData = getWeeklyBarChartData();

  // 3. Compute Category counts for Recharts bar chart
  const getCategoryData = () => {
    const catsMap: { [key: string]: { total: number; done: number } } = {
      "Học tập": { total: 0, done: 0 },
      "Công việc": { total: 0, done: 0 },
      "Sức khỏe": { total: 0, done: 0 },
      "Tài chính": { total: 0, done: 0 },
      "Cá nhân": { total: 0, done: 0 },
      "Gia đình": { total: 0, done: 0 },
      "Khác": { total: 0, done: 0 }
    };

    tasks.forEach(t => {
      if (catsMap[t.category]) {
        catsMap[t.category].total++;
        if (t.completed) catsMap[t.category].done++;
      }
    });

    return Object.keys(catsMap).map(catName => ({
      name: catName,
      "Tổng số": catsMap[catName].total,
      "Hoàn thành": catsMap[catName].done
    })).filter(item => item["Tổng số"] > 0);
  };

  const categoryData = getCategoryData();

  // 4. Compute peak hours of work (completed tasks starting/completing hours)
  const getPeakHoursData = () => {
    const hourlyCounts = Array(24).fill(0);
    completedTasks.forEach(t => {
      if (t.startTime) {
        const hr = parseInt(t.startTime.split(":")[0]);
        if (!isNaN(hr)) {
          hourlyCounts[hr]++;
        }
      }
    });

    return hourlyCounts.map((val, idx) => ({
      hour: `${String(idx).padStart(2, "0")}h`,
      "Nhiệm vụ": val
    }));
  };

  const hourlyData = getPeakHoursData();

  // 5. High engagement category computation
  const getMostEngagedCategory = () => {
    if (!categoryData.length) return "Chưa phát sinh";
    let topCat = categoryData[0];
    categoryData.forEach(c => {
      if (c["Hoàn thành"] > topCat["Hoàn thành"]) {
        topCat = c;
      }
    });
    return topCat["Hoàn thành"] > 0 ? topCat.name : "Chưa tích lũy";
  };

  // 6. Find peak performing hours text
  const getPeakHourLabel = () => {
    let maxCount = 0;
    let peakHour = "Chưa ghi nhận";
    hourlyData.forEach(h => {
      if (h["Nhiệm vụ"] > maxCount) {
        maxCount = h["Nhiệm vụ"];
        peakHour = `${h.hour} - ${parseInt(h.hour) + 1}h`;
      }
    });
    return maxCount > 0 ? peakHour : "Chưa hoàn tất";
  };

  const statColors = ["#10b981", "#06b6d4", "#a855f7", "#eab308", "#f43f5e", "#6366f1", "#64748b"];

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 py-6 md:px-8 font-sans" id="stats-dashboard-view">
      
      {/* Page Title */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl border border-slate-100 dark:border-slate-700/60 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            <span>Thống Kê và Đánh Giá Hiệu Suất</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Quan sát bức tranh năng suất để thấu suốt bản thân và tối ưu hóa thời hiệu hành động</p>
        </div>
      </div>

      {/* Highlights metrics cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="stats-top-cards">
        
        {/* Metric 1: Total tasks */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 flex items-center justify-center flex-shrink-0">
            <ListTodo className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-bold">Tổng số Kế hoạch</p>
            <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">{totalCount}</p>
          </div>
        </div>

        {/* Metric 2: Completed tasks */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center flex-shrink-0">
            <CheckSquare className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-bold">Đã hoàn thành</p>
            <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">{completedCount}</p>
          </div>
        </div>

        {/* Metric 3: Top category */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-950/20 text-purple-600 dark:text-purple-400 flex items-center justify-center flex-shrink-0">
            <PieChart className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-bold font-semibold">Tập trung nhiều nhất</p>
            <p className="text-lg font-black text-slate-900 dark:text-white mt-1.5 truncate max-w-[150px]">{getMostEngagedCategory()}</p>
          </div>
        </div>

        {/* Metric 4: Peak Hours */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/20 text-amber-600 drak:text-amber-400 flex items-center justify-center flex-shrink-0">
            <Timer className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-bold">Giờ hiệu quả nhất</p>
            <p className="text-lg font-black text-slate-900 dark:text-white mt-1.5">{getPeakHourLabel()}</p>
          </div>
        </div>

      </div>

      {/* Completion gauge bar */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6" id="stats-efficiency-banner">
        <div className="space-y-1">
          <span className="flex items-center gap-1.5 text-xs font-black text-slate-400 uppercase tracking-wider">
            <Award className="w-4 h-4 text-indigo-600" />
            <span>Chỉ Số Cam Kết</span>
          </span>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Tỷ Lệ Hoàn Thành Nhiệm Vụ: {completionRate}%</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Bạn duy trì hiệu năng tốt so với mặt bằng chung người sử dụng.</p>
        </div>

        <div className="w-full md:w-3/5 bg-slate-100 dark:bg-slate-750 h-6 rounded-full overflow-hidden relative shadow-inner flex items-center">
          <div 
            className="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-full transition-all duration-500" 
            style={{ width: `${completionRate}%` }}
          />
          <span className="absolute right-4 text-[10px] font-black text-slate-700 dark:text-slate-100 bg-white/70 backdrop-blur-xs px-2 py-0.5 rounded-md">
            {completionRate}% ĐẠT
          </span>
        </div>
      </div>

      {/* Main Charts area */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" id="stats-charts-row">
        
        {/* Weekly tasks bars */}
        <div className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 p-6 rounded-3xl shadow-sm flex flex-col justify-between" id="bar-chart-weekly">
          <div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-white uppercase tracking-wider">Kế hoạch tuần này (Biểu đồ cột)</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Hiển thị số lượng nhiệm vụ của bạn phân bổ theo thứ trong tuần</p>
            
            <div className="h-64 mt-6 w-full">
              {tasks.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: "#0f172a", border: "none", borderRadius: "12px", color: "#fff", fontSize: "11px" }} 
                    />
                    <Bar dataKey="Tổng số" fill="#cbd5e1" radius={[4, 4, 0, 0]} barSize={12} />
                    <Bar dataKey="Đã xong" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={12} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-4">
                  <p className="text-[11px] font-bold text-slate-400">Chưa có kế hoạch tuần này</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Peak performance hours chart (completed tasks over 24h) */}
        <div className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 p-6 rounded-3xl shadow-sm flex flex-col justify-between" id="line-chart-hours">
          <div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-white uppercase tracking-wider">Giờ hành sự hiệu quả (24h)</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Dựa trên các mốc thời gian của nhiệm vụ hoàn tất</p>
            
            <div className="h-64 mt-6 w-full">
              {completedTasks.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={hourlyData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="hour" tick={{ fontSize: 9, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: "#0f172a", border: "none", borderRadius: "12px", color: "#fff", fontSize: "11px" }} 
                    />
                    <Line type="monotone" dataKey="Nhiệm vụ" stroke="#4f46e5" strokeWidth={3} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-4">
                  <p className="text-[11px] font-bold text-slate-400">Chưa có đủ dữ liệu hoàn thành nhiệm vụ để vẽ giờ hiệu suất</p>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
