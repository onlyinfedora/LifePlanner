import React, { useState, useEffect } from "react";
import { UserCircle, Shield, Calendar, User, Save, CheckCircle2, ChevronRight, Hash, Activity } from "lucide-react";
import { doc, updateDoc, setDoc } from "firebase/firestore";
import { db } from "../services/firebase";
import { motion, AnimatePresence } from "motion/react";

interface ProfileProps {
  userProfile: any;
  onRefreshProfile: () => void;
}

export default function Profile({ userProfile, onRefreshProfile }: ProfileProps) {
  const [fullName, setFullName] = useState("");
  const [age, setAge] = useState<number>(25);
  const [gender, setGender] = useState("Nam");
  const [avatar, setAvatar] = useState("🦊 Cáo Trí Tuệ");
  
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (userProfile) {
      setFullName(userProfile.fullName || "");
      setAge(userProfile.age || 25);
      setGender(userProfile.gender || "Nam");
      setAvatar(userProfile.avatar || "🦊 Cáo Trí Tuệ");
    }
  }, [userProfile]);

  const AVATARS = [
    "🦊 Cáo Trí Tuệ", "🦁 Sư Tử Quyết Tâm", "🐼 Gấu Nhã Nhặn", 
    "🦉 Cú Chuyên Cần", "🐰 Thỏ Năng Động", "🐳 Cá Voi Bao Dung"
  ];

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile?.uid) return;
    setLoading(true);
    setSuccess(null);

    try {
      const docRef = doc(db, "users", userProfile.uid);
      const payload = {
        fullName: fullName.trim(),
        age: Number(age),
        gender,
        avatar,
        email: userProfile.email // preserve email
      };
      
      await updateDoc(docRef, payload);
      setSuccess("Lưu dữ liệu hồ sơ cá nhân hoàn tất!");
      onRefreshProfile(); // Tell parent to reload from source
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error(err);
      // fallback in case of write restrictions (e.g., if setDoc is required instead of updateDoc)
      try {
        const docRef = doc(db, "users", userProfile.uid);
        await setDoc(docRef, {
          uid: userProfile.uid,
          fullName: fullName.trim(),
          age: Number(age),
          gender,
          avatar,
          email: userProfile.email,
          createdAt: userProfile.createdAt || new Date().toISOString()
        });
        setSuccess("Khởi tạo và đồng bộ hồ sơ cá nhân hoàn thành!");
        onRefreshProfile();
        setTimeout(() => setSuccess(null), 3000);
      } catch (innerErr) {
        console.error(innerErr);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto px-4 py-6 md:px-8 font-sans" id="profile-view">
      
      {/* Alert toast slide overlay */}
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
      </AnimatePresence>

      {/* Hero profile card */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col md:flex-row items-center gap-6 select-none">
        <div className="w-24 h-24 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-4xl flex items-center justify-center shadow-inner border border-indigo-100">
          {avatar.split(" ")[0]}
        </div>
        <div className="text-center md:text-left">
          <span className="bg-indigo-100 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-400 font-bold text-[10px] px-2.5 py-0.5 rounded-full uppercase tracking-wider">
            Thành viên chính thức
          </span>
          <h1 className="text-xl font-black text-slate-900 dark:text-white mt-1.5">{userProfile?.fullName || "Người dùng"}</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Đồng bộ đám mây: <strong className="text-indigo-600 dark:text-indigo-400 font-bold">{userProfile?.email}</strong></p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Profile forms card */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-705 p-6 rounded-3xl shadow-sm">
          <h2 className="text-base font-bold text-slate-900 dark:text-white border-b border-slate-50 dark:border-slate-700 pb-3 mb-5">
            Thông Tin Tài Khoản
          </h2>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            
            {/* Fullname input */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-1">
                <User className="w-3.5 h-3.5" />
                <span>Họ và Tên *</span>
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-4 py-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Age & Gender Row */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-1">
                  <Hash className="w-3.5 h-3.5" />
                  <span>Tuổi</span>
                </label>
                <input
                  type="number"
                  min="1"
                  max="120"
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full px-4 py-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-1">
                  <Activity className="w-3.5 h-3.5" />
                  <span>Giới tính</span>
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full p-2.5 text-xs border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none"
                >
                  <option value="Nam" className="text-slate-900 bg-white">Nam</option>
                  <option value="Nữ" className="text-slate-900 bg-white">Nữ</option>
                  <option value="Khác" className="text-slate-900 bg-white">Khác</option>
                </select>
              </div>
            </div>

            {/* Save Button */}
            <div className="border-t border-slate-50 dark:border-slate-700 pt-4 mt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full sm:w-max px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{loading ? "Đang tiến hành lưu..." : "Lưu Thay Đổi"}</span>
              </button>
            </div>

          </form>
        </div>

        {/* Change avatar cards visual selector */}
        <div className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-705 p-6 rounded-3xl shadow-sm">
          <h2 className="text-base font-bold text-slate-900 dark:text-white border-b border-slate-50 dark:border-slate-700/60 pb-3 mb-4 select-none">
            Thay Đổi Linh Vật
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 font-semibold">Chọn linh vật đại diện đồng bộ lên bảng điều khiển:</p>

          <div className="grid grid-cols-2 gap-2.5">
            {AVATARS.map((av) => {
              const isSel = avatar === av;
              return (
                <button
                  key={av}
                  type="button"
                  onClick={() => setAvatar(av)}
                  className={`p-3.5 border rounded-2xl flex flex-col items-center justify-center text-center transition-all cursor-pointer ${
                    isSel 
                      ? "bg-indigo-50 dark:bg-indigo-950/20 border-indigo-500 text-indigo-700 dark:text-indigo-400" 
                      : "border-slate-100 dark:border-slate-705 hover:bg-slate-50 dark:hover:bg-slate-700"
                  }`}
                >
                  <span className="text-2xl">{av.split(" ")[0]}</span>
                  <span className="text-[10px] font-bold mt-1.5">{av.split(" ").slice(1).join(" ")}</span>
                </button>
              );
            })}
          </div>
        </div>

      </div>

    </div>
  );
}
