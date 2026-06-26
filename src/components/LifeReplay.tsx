import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Sparkles, Trophy, Calendar, CheckCircle2, ChevronRight, X, PlayCircle, Star } from "lucide-react";
import { Task } from "../types";

export default function LifeReplay({ tasks, language = "vi", onClose }: { tasks: Task[], language: "vi" | "en", onClose: () => void }) {
  const [step, setStep] = useState(0);

  const completedTasks = tasks.filter(t => t.completed);
  const totalHours = completedTasks.length * 1.5; // Roughly 1.5h per task
  
  const categories = completedTasks.reduce((acc, t) => {
    acc[t.category] = (acc[t.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const topCategory = Object.entries(categories).sort((a, b) => b[1] - a[1])[0]?.[0] || "-";

  const tasksWithImages = completedTasks.filter(t => t.completionImage);

  const steps = [
    {
      id: "intro",
      content: (
        <motion.div 
          initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, y: -20 }}
          className="text-center"
        >
          <Sparkles className="w-20 h-20 text-yellow-400 mx-auto mb-6 animate-pulse" />
          <h1 className="text-5xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-red-500 to-yellow-500 mb-4 tracking-tighter">
            {new Date().getFullYear()} Replay
          </h1>
          <p className="text-xl text-slate-300 font-bold max-w-md mx-auto">
            {language === "vi" ? "Nhìn lại hành trình một năm qua của bạn." : "A look back at your journey this year."}
          </p>
        </motion.div>
      )
    },
    {
      id: "stats",
      content: (
        <motion.div 
          initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }}
          className="text-center w-full max-w-2xl mx-auto"
        >
          <h2 className="text-3xl font-black text-white mb-12">{language === "vi" ? "Những con số biết nói" : "Numbers that matter"}</h2>
          <div className="grid grid-cols-2 gap-6">
            <div className="bg-white/10 backdrop-blur-xl p-8 rounded-3xl border border-white/20">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-4" />
              <div className="text-5xl font-black text-white mb-2">{completedTasks.length}</div>
              <div className="text-slate-300 font-bold uppercase tracking-wider text-sm">{language === "vi" ? "Kế hoạch đã xong" : "Plans Completed"}</div>
            </div>
            <div className="bg-white/10 backdrop-blur-xl p-8 rounded-3xl border border-white/20">
              <Star className="w-10 h-10 text-yellow-400 mx-auto mb-4" />
              <div className="text-5xl font-black text-white mb-2">{topCategory}</div>
              <div className="text-slate-300 font-bold uppercase tracking-wider text-sm">{language === "vi" ? "Mục tiêu chính" : "Top Category"}</div>
            </div>
          </div>
        </motion.div>
      )
    },
    {
      id: "memories",
      content: (
        <motion.div 
          initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -50 }}
          className="w-full max-w-4xl mx-auto"
        >
          <h2 className="text-3xl font-black text-white mb-8 text-center">{language === "vi" ? "Kỷ niệm đáng nhớ" : "Memorable Moments"}</h2>
          {tasksWithImages.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {tasksWithImages.slice(0, 6).map((task) => (
                <div key={task.id} className="group relative aspect-square rounded-2xl overflow-hidden bg-slate-800">
                  <img src={task.completionImage} alt={task.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex items-end p-4">
                    <p className="text-white font-bold text-sm line-clamp-2">{task.title}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center bg-white/10 backdrop-blur p-12 rounded-3xl border border-white/20">
              <Calendar className="w-16 h-16 text-slate-400 mx-auto mb-4" />
              <p className="text-lg text-slate-300 font-bold">{language === "vi" ? "Bạn chưa có bức ảnh kỷ niệm nào trong năm nay. Hãy tải ảnh lên khi hoàn thành kế hoạch nhé!" : "No memory photos this year. Upload some when completing tasks!"}</p>
            </div>
          )}
        </motion.div>
      )
    }
  ];

  const handleNext = () => {
    if (step < steps.length - 1) {
      setStep(step + 1);
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950 flex items-center justify-center p-4 sm:p-8 font-sans overflow-hidden">
      {/* Decorative Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[70%] h-[70%] rounded-full bg-purple-600/30 blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[70%] h-[70%] rounded-full bg-blue-600/30 blur-[120px]" />
      </div>

      <button 
        onClick={onClose}
        className="absolute top-6 right-6 z-10 p-3 bg-white/10 hover:bg-white/20 rounded-full text-white backdrop-blur transition-colors"
      >
        <X className="w-6 h-6" />
      </button>

      <div className="relative z-10 w-full h-full flex flex-col items-center justify-center">
        <AnimatePresence mode="wait">
          {steps[step].content}
        </AnimatePresence>

        <div className="absolute bottom-10 left-0 right-0 flex justify-center items-center gap-4">
          <div className="flex gap-2 mr-4">
            {steps.map((_, i) => (
              <div key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i === step ? 'w-8 bg-white' : 'w-2 bg-white/30'}`} />
            ))}
          </div>
          <button 
            onClick={handleNext}
            className="flex items-center gap-2 px-6 py-3 bg-white text-slate-900 rounded-full font-black hover:scale-105 active:scale-95 transition-all shadow-xl shadow-white/20"
          >
            {step === steps.length - 1 ? (language === "vi" ? "Hoàn tất" : "Finish") : (language === "vi" ? "Tiếp tục" : "Next")}
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
