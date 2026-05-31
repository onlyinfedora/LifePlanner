import React, { useState } from "react";
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  sendPasswordResetEmail,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence
} from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { auth, db } from "../services/firebase";
import { KeyRound, Mail, User, ShieldCheck, Heart, AlertCircle, ArrowRight, UserPlus, Info } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface AuthProps {
  onSuccess: (user: any) => void;
}

export default function Auth({ onSuccess }: AuthProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [age, setAge] = useState<number>(25);
  const [gender, setGender] = useState("Nam");
  const [avatar, setAvatar] = useState("🦊 Cáo Trí Tuệ");
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Password requirements state
  const isLengthOk = password.length >= 6;
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);

  const getPasswordStrength = () => {
    if (!password) return { label: "Chưa nhập", color: "bg-gray-200" };
    let score = 0;
    if (isLengthOk) score++;
    if (hasNumber) score++;
    if (hasSpecial) score++;
    
    if (score === 1) return { label: "Yếu", color: "bg-red-400 w-1/3" };
    if (score === 2) return { label: "Trung bình", color: "bg-yellow-400 w-2/3" };
    return { label: "Mạnh", color: "bg-indigo-500 w-full" };
  };

  const validateEmail = (e: string) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(e);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    
    if (!validateEmail(email)) {
      setError("Định dạng Email không hợp lệ.");
      return;
    }

    if (password.length < 6) {
      setError("Mật khẩu phải tối thiểu 6 ký tự.");
      return;
    }

    setLoading(true);

    try {
      // Apply correct persistence for "Remember Me"
      await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);

      if (isLogin) {
        const userCred = await signInWithEmailAndPassword(auth, email, password);
        onSuccess(userCred.user);
      } else {
        if (password !== confirmPassword) {
          setError("Mật khẩu xác nhận không khớp.");
          setLoading(false);
          return;
        }

        if (!fullName.trim()) {
          setError("Vui lòng điền Họ và tên.");
          setLoading(false);
          return;
        }

        const userCred = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCred.user;

        // Save info in users collection
        const userProfile = {
          uid: user.uid,
          email: user.email!,
          fullName: fullName.trim(),
          age: Number(age),
          gender,
          avatar,
          createdAt: new Date().toISOString()
        };

        await setDoc(doc(db, "users", user.uid), userProfile);
        
        // Also seed standard user settings
        const seedSettings = {
          userId: user.uid,
          theme: "light",
          language: "vi",
          dateTimeFormat: "24h",
          notifyBeforeMinutes: 15,
          notifySound: true,
          interfaceColor: "indigo"
        };
        await setDoc(doc(db, "settings", user.uid), seedSettings);

        onSuccess(user);
      }
    } catch (err: any) {
      let code = err.code;
      if (code === "auth/user-not-found" || code === "auth/wrong-password" || code === "auth/invalid-credential") {
        setError("Email hoặc Mật khẩu không chính xác.");
      } else if (code === "auth/email-already-in-use") {
        setError("Email này đã được sử dụng bởi một tài khoản khác.");
      } else {
        setError(err.message || "Đã xảy ra lỗi hệ thống khi xác thực.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email || !validateEmail(email)) {
      setError("Vui lòng nhập Email hợp lệ vào ô phía dưới để gửi đường dẫn khôi phục.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      setInfoMessage("Đã gửi email khôi phục mật khẩu. Vui lòng kiểm tra hộp thư của bạn!");
    } catch (err: any) {
      setError(err.message || "Không thể gửi email khôi phục.");
    } finally {
      setLoading(false);
    }
  };

  const AVATARS = [
    "🦊 Cáo Trí Tuệ", "🦁 Sư Tử Quyết Tâm", "🐼 Gấu Nhã Nhặn", 
    "🦉 Cú Chuyên Cần", "🐰 Thỏ Năng Động", "🐳 Cá Voi Bao Dung"
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans transition-colors duration-300 dark:bg-slate-900" id="auth-screen">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-indigo-600/30">
            L
          </div>
          <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">LifePlanner</span>
        </div>
        <h2 className="mt-4 text-center text-3xl font-extrabold text-slate-900 dark:text-white">
          {isLogin ? "Chào mừng trở lại" : "Khởi tạo kế hoạch cuộc đời"}
        </h2>
        <p className="mt-2 text-center text-sm text-slate-600 dark:text-slate-400">
          {isLogin ? "Đăng nhập để xem danh sách kế hoạch của bạn" : "Tạo tài khoản miễn phí và đồng bộ đám mây"}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white dark:bg-slate-800 py-8 px-4 shadow-xl shadow-slate-100 dark:shadow-none sm:rounded-2xl sm:px-10 border border-slate-100 dark:border-slate-700">
          
          <AnimatePresence mode="wait">
            {error && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }} 
                animate={{ opacity: 1, y: 0 }} 
                exit={{ opacity: 0 }}
                className="mb-4 bg-red-50 dark:bg-red-950/30 p-3 rounded-lg border border-red-200 dark:border-red-900 flex items-start gap-2.5 text-red-600 dark:text-red-400 text-sm"
              >
                <AlertCircle className="w-5 h-5 flex-shrink-0" id="icon-error" />
                <span>{error}</span>
              </motion.div>
            )}

            {infoMessage && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }} 
                animate={{ opacity: 1, y: 0 }} 
                exit={{ opacity: 0 }}
                className="mb-4 bg-indigo-50 dark:bg-indigo-950/30 p-3 rounded-lg border border-indigo-200 dark:border-indigo-900 flex items-start gap-2.5 text-indigo-600 dark:text-indigo-400 text-sm"
              >
                <Info className="w-5 h-5 flex-shrink-0" id="icon-info" />
                <span>{infoMessage}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <form className="space-y-5" onSubmit={handleSubmit}>
            {!isLogin && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Họ và tên</label>
                  <div className="mt-1 relative rounded-md shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <User className="w-5 h-5" id="user-icon" />
                    </div>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Nguyễn Văn A"
                      className="block w-full pl-10 pr-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl bg-transparent text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Tuổi</label>
                    <input
                      type="number"
                      min="1"
                      max="120"
                      value={age}
                      onChange={(e) => setAge(Number(e.target.value))}
                      className="mt-1 block w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Giới tính</label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="mt-1 block w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                    >
                      <option value="Nam" className="text-slate-900 bg-white">Nam</option>
                      <option value="Nữ" className="text-slate-900 bg-white">Nữ</option>
                      <option value="Khác" className="text-slate-900 bg-white">Khác</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Chọn ảnh đại diện</label>
                  <div className="grid grid-cols-3 gap-2">
                    {AVATARS.map((av) => (
                      <button
                        key={av}
                        type="button"
                        onClick={() => setAvatar(av)}
                        className={`py-2 px-1 text-xs border rounded-xl flex flex-col justify-center items-center cursor-pointer transition-all duration-200 ${
                          avatar === av 
                            ? "bg-indigo-50 dark:bg-indigo-950/40 border-indigo-500 text-indigo-700 dark:text-indigo-400 shadow-sm" 
                            : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        <span className="text-lg">{av.split(" ")[0]}</span>
                        <span className="text-[10px] break-all font-medium mt-1">{av.split(" ").slice(1).join(" ")}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Địa chỉ Email</label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-5 h-5" id="mail-icon" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="planner@life.com"
                  className="block w-full pl-10 pr-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl bg-transparent text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Mật khẩu</label>
                {isLogin && (
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    Quên mật khẩu?
                  </button>
                )}
              </div>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <KeyRound className="w-5 h-5" id="pwd-icon" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full pl-10 pr-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl bg-transparent text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
                />
              </div>
              
              {!isLogin && password && (
                <div className="mt-2.5">
                  <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    <span>Độ mạnh: <strong>{getPasswordStrength().label}</strong></span>
                    <span className={isLengthOk ? "text-indigo-500" : "text-slate-400"}>Tối thiểu 6 ký tự</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div className={`h-full transition-all duration-300 ${getPasswordStrength().color}`}></div>
                  </div>
                </div>
              )}
            </div>

            {!isLogin && (
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Xác nhận mật khẩu</label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <ShieldCheck className="w-5 h-5" id="secure-icon" />
                  </div>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="block w-full pl-10 pr-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl bg-transparent text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between">
              <label className="flex items-center cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-600 dark:bg-slate-700 h-4 w-4"
                />
                <span className="ml-2 text-xs text-slate-600 dark:text-slate-400">Duy trì đăng nhập (Remember Me)</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full relative flex justify-center py-2.5 px-4 border border-transparent rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all duration-200 shadow-md shadow-indigo-500/20 disabled:opacity-55 cursor-pointer"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Đang xử lý...
                </span>
              ) : (
                <span className="flex items-center gap-1.5">
                  {isLogin ? "Đăng nhập" : "Đăng ký tài khoản"}
                  <ArrowRight className="w-4 h-4 text-white" id="icon-arrow" />
                </span>
              )}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 dark:border-slate-700 pt-5 text-center text-xs text-slate-600 dark:text-slate-400">
            <span>
              {isLogin ? "Chưa có tủ sách kế hoạch của riêng mình?" : "Đã có tài khoản từ trước?"}{" "}
            </span>
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setError(null);
                setInfoMessage(null);
              }}
              className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline text-xs cursor-pointer focus:outline-none"
            >
              {isLogin ? (
                <span className="inline-flex items-center gap-0.5"><UserPlus className="w-3.5 h-3.5 inline" id="signup-add" /> Đăng ký ngay</span>
              ) : (
                "Đăng nhập tại đây"
              )}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
