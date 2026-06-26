import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Play, Pause, RotateCcw, Coffee, Briefcase, Timer } from "lucide-react";

export default function FocusMode({ theme, language }: { theme: string, language: "vi" | "en" }) {
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [mode, setMode] = useState<"focus" | "shortBreak" | "longBreak">("focus");

  useEffect(() => {
    let interval: any = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(timeLeft - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      setIsActive(false);
      if (Notification.permission === "granted") {
        new Notification(language === "vi" ? "Hết giờ!" : "Time's up!", {
          body: language === "vi" ? "Đến lúc chuyển chế độ rồi." : "Time to switch modes.",
        });
      }
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft, language]);

  useEffect(() => {
    if (Notification.permission !== "granted") {
      Notification.requestPermission();
    }
  }, []);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const setTimerMode = (newMode: "focus" | "shortBreak" | "longBreak") => {
    setIsActive(false);
    setMode(newMode);
    if (newMode === "focus") setTimeLeft(25 * 60);
    else if (newMode === "shortBreak") setTimeLeft(5 * 60);
    else if (newMode === "longBreak") setTimeLeft(15 * 60);
  };

  const toggleTimer = () => setIsActive(!isActive);
  const resetTimer = () => setTimerMode(mode);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-8">
        <Timer className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
        <h1 className="text-2xl font-black text-slate-800 dark:text-white">
          {language === "vi" ? "Tập Trung (Pomodoro)" : "Focus Timer"}
        </h1>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 shadow-sm border border-slate-100 dark:border-slate-700/80 text-center">
        
        <div className="flex justify-center gap-4 mb-12">
          <button 
            onClick={() => setTimerMode("focus")}
            className={`px-4 py-2 rounded-xl font-bold flex items-center gap-2 transition-colors ${
              mode === "focus" ? "bg-indigo-600 text-white shadow-md" : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300 hover:bg-slate-200"
            }`}
          >
            <Briefcase className="w-4 h-4" />
            {language === "vi" ? "Làm việc" : "Focus"}
          </button>
          <button 
            onClick={() => setTimerMode("shortBreak")}
            className={`px-4 py-2 rounded-xl font-bold flex items-center gap-2 transition-colors ${
              mode === "shortBreak" ? "bg-emerald-600 text-white shadow-md" : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300 hover:bg-slate-200"
            }`}
          >
            <Coffee className="w-4 h-4" />
            {language === "vi" ? "Nghỉ ngắn" : "Short Break"}
          </button>
          <button 
            onClick={() => setTimerMode("longBreak")}
            className={`px-4 py-2 rounded-xl font-bold flex items-center gap-2 transition-colors ${
              mode === "longBreak" ? "bg-sky-600 text-white shadow-md" : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300 hover:bg-slate-200"
            }`}
          >
            <Coffee className="w-4 h-4" />
            {language === "vi" ? "Nghỉ dài" : "Long Break"}
          </button>
        </div>

        <motion.div 
          key={timeLeft}
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-8xl md:text-[160px] font-mono font-black text-slate-800 dark:text-white mb-12 tabular-nums tracking-tighter"
        >
          {formatTime(timeLeft)}
        </motion.div>

        <div className="flex justify-center gap-6">
          <button
            onClick={toggleTimer}
            className={`w-20 h-20 rounded-full flex items-center justify-center text-white font-bold text-xl shadow-lg transition-transform hover:scale-105 active:scale-95 ${
              isActive ? "bg-rose-500 hover:bg-rose-600" : "bg-indigo-600 hover:bg-indigo-700"
            }`}
          >
            {isActive ? <Pause className="w-8 h-8 fill-current" /> : <Play className="w-8 h-8 fill-current translate-x-0.5" />}
          </button>

          <button
            onClick={resetTimer}
            className="w-20 h-20 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 font-bold shadow-md hover:bg-slate-200 dark:hover:bg-slate-600 transition-transform hover:scale-105 active:scale-95"
          >
            <RotateCcw className="w-8 h-8" />
          </button>
        </div>

      </div>
    </div>
  );
}
