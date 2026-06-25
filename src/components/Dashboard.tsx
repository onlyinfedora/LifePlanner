import React, { useState, useEffect } from "react";
import { 
  Sun, 
  Cloudy, 
  CloudRain, 
  Wind, 
  Clock as ClockIcon, 
  Calendar, 
  Flame, 
  CheckCircle2, 
  Clock as PendingIcon, 
  AlertTriangle, 
  TrendingUp, 
  Plus, 
  Check, 
  Smile, 
  Frown, 
  SmilePlus, 
  Meh, 
  Activity,
  ChevronRight,
  Search,
  X,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Sprout,
  Info,
  Trophy,
  Droplet
} from "lucide-react";
import { convertSolarToLunar, getHolidaysForDay } from "../utils/lunarCalendar";
import { showBrowserNotification } from "../services/notification";
import { collection, addDoc, onSnapshot, query, where, getDocs, updateDoc, writeBatch, doc } from "firebase/firestore";
import { db } from "../services/firebase";
import { motion, AnimatePresence } from "motion/react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, Cell } from "recharts";

interface DashboardProps {
  userProfile: any;
  tasks: any[];
  onAddTask: (taskTitle: string) => void;
  onNavigate: (view: "home" | "plans" | "calendar" | "statistics" | "profile" | "settings") => void;
  language?: "vi" | "en";
  theme?: string;
}

// Collection of motivating quotes
const DECORATIVE_QUOTES = [
  { text: "Bắt đầu từ nơi bạn đứng. Sử dụng những gì bạn có. Làm những gì bạn có thể.", author: "Arthur Ashe" },
  { text: "Cách duy nhất để làm nên sự nghiệp vĩ đại là yêu thích những gì bạn làm.", author: "Steve Jobs" },
  { text: "Năng lượng và sự kiên trì chinh phục mọi thứ.", author: "Benjamin Franklin" },
  { text: "Đừng đợi thời cơ thích hợp, hãy tự tạo ra nó.", author: "George Bernard Shaw" },
  { text: "Hành trình vạn dặm khởi đầu từ một bước chân lẻ loi.", author: "Lão Tử" },
  { text: "Kỷ luật là cầu nối giữa mục tiêu và thành tựu.", author: "Jim Rohn" },
  { text: "Cuộc sống không phải là để tìm kiếm bản thân, mà là để tự kiến tạo bản thân.", author: "George Bernard Shaw" }
];

export default function Dashboard({ userProfile, tasks, onAddTask, onNavigate, language = "vi", theme = "indigo-modern" }: DashboardProps) {
  const [time, setTime] = useState(new Date());
  const [selectedCity, setSelectedCity] = useState("Hồ Chí Minh");
  const [showCityInput, setShowCityInput] = useState(false);
  const [citySearchText, setCitySearchText] = useState("");
  const [mood, setMood] = useState<string | null>(null);
  const [moodHistory, setMoodHistory] = useState<any[]>([]);
  const [quickTitle, setQuickTitle] = useState("");
  const [quote, setQuote] = useState(DECORATIVE_QUOTES[0]);
  const [moodTab, setMoodTab] = useState<"7days" | "30days">("7days");
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // RPG Hero Game States
  const [heroHp, setHeroHp] = useState<number>(() => parseInt(localStorage.getItem("rpg_hero_hp") || "100"));
  const [heroLvl, setHeroLvl] = useState<number>(() => parseInt(localStorage.getItem("rpg_hero_lvl") || "1"));
  const [heroExp, setHeroExp] = useState<number>(() => parseInt(localStorage.getItem("rpg_hero_exp") || "0"));
  const [heroGold, setHeroGold] = useState<number>(() => parseInt(localStorage.getItem("rpg_hero_gold") || "0"));
  
  const [monsterHp, setMonsterHp] = useState<number>(() => parseInt(localStorage.getItem("rpg_monster_hp") || "50"));
  const [monsterMaxHp, setMonsterMaxHp] = useState<number>(() => parseInt(localStorage.getItem("rpg_monster_max_hp") || "50"));
  const [monsterName, setMonsterName] = useState<string>(() => localStorage.getItem("rpg_monster_name") || "Quái Vật Lười Biếng");
  const [monsterEmoji, setMonsterEmoji] = useState<string>(() => localStorage.getItem("rpg_monster_emoji") || "🧌");

  // Track rewarded task IDs in localStorage to avoid double-claiming rewards
  const [rewardedTaskIds, setRewardedTaskIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem("discipline_rewarded_task_ids");
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  });

  // Automatically save RPG state
  useEffect(() => {
    localStorage.setItem("rpg_hero_hp", heroHp.toString());
    localStorage.setItem("rpg_hero_lvl", heroLvl.toString());
    localStorage.setItem("rpg_hero_exp", heroExp.toString());
    localStorage.setItem("rpg_hero_gold", heroGold.toString());
    localStorage.setItem("rpg_monster_hp", monsterHp.toString());
    localStorage.setItem("rpg_monster_max_hp", monsterMaxHp.toString());
    localStorage.setItem("rpg_monster_name", monsterName);
    localStorage.setItem("rpg_monster_emoji", monsterEmoji);
    localStorage.setItem("discipline_rewarded_task_ids", JSON.stringify(rewardedTaskIds));
  }, [heroHp, heroLvl, heroExp, heroGold, monsterHp, monsterMaxHp, monsterName, monsterEmoji, rewardedTaskIds]);

  const MONSTERS = [
    { name: "Quái Vật Lười Biếng", emoji: "🧌" },
    { name: "Trì Hoãn Đại Vương", emoji: "🐌" },
    { name: "Ác Quỷ Mất Tập Trung", emoji: "🦇" },
    { name: "Bóng Ma Tiêu Cực", emoji: "👻" },
    { name: "Rồng Sợ Hãi", emoji: "🐉" },
  ];

  const spawnNewMonster = (lvl: number) => {
    const newMaxHp = 50 + (lvl - 1) * 20;
    const randMonster = MONSTERS[Math.floor(Math.random() * MONSTERS.length)];
    setMonsterMaxHp(newMaxHp);
    setMonsterHp(newMaxHp);
    setMonsterName(randMonster.name);
    setMonsterEmoji(randMonster.emoji);
  };

  // Synchronize completing tasks with RPG combat
  useEffect(() => {
    if (!tasks || tasks.length === 0) return;

    const hasInitialized = localStorage.getItem("discipline_rewarded_task_ids") !== null;
    const completedTasks = tasks.filter(t => t.completed);

    if (!hasInitialized) {
      // First time initializing: mark all existing completed tasks as rewarded
      const existingCompletedIds = completedTasks.map(t => t.id);
      setRewardedTaskIds(existingCompletedIds);
      localStorage.setItem("discipline_rewarded_task_ids", JSON.stringify(existingCompletedIds));
      return;
    }

    // Find completed tasks that haven't been rewarded yet
    const unrewarded = completedTasks.filter(t => !rewardedTaskIds.includes(t.id));
    if (unrewarded.length > 0) {
      const diff = unrewarded.length;
      
      // Calculate combat
      const damage = diff * 25;
      const goldGained = diff * 15;
      const expGained = diff * 35;

      let newMonsterHp = monsterHp - damage;
      let newHeroGold = heroGold + goldGained;
      let newHeroExp = heroExp + expGained;
      let newHeroLvl = heroLvl;

      let killedMonster = false;
      if (newMonsterHp <= 0) {
        killedMonster = true;
        newHeroGold += 50; // Boss kill bonus
        newHeroExp += 50;
      }

      // Level up logic
      while (newHeroExp >= newHeroLvl * 100) {
        newHeroExp -= newHeroLvl * 100;
        newHeroLvl += 1;
        setHeroHp(100); // Heal on level up
        setTimeout(() => {
          showTriggerToast(`🎉 Thăng cấp! Anh hùng của bạn đã đạt cấp ${newHeroLvl}!`);
        }, 600);
      }

      setHeroExp(newHeroExp);
      setHeroLvl(newHeroLvl);
      setHeroGold(newHeroGold);

      if (killedMonster) {
        showTriggerToast(`⚔️ Tiêu diệt quái vật! Nhận ${goldGained + 50} Vàng và ${expGained + 50} EXP!`);
        spawnNewMonster(newHeroLvl);
      } else {
        setMonsterHp(newMonsterHp);
        showTriggerToast(`⚔️ Tấn công quái vật! Gây ${damage} sát thương. Nhận ${goldGained} Vàng!`);
      }

      // Update rewarded task IDs
      setRewardedTaskIds(prev => {
        const next = [...prev];
        unrewarded.forEach(t => {
          if (!next.includes(t.id)) next.push(t.id);
        });
        return next;
      });
    }
  }, [tasks, rewardedTaskIds, monsterHp, heroGold, heroExp, heroLvl]);

  // Weather API states
  const [weatherData, setWeatherData] = useState<{
    temp: number;
    desc: string;
    icon: string;
    humidity: string;
    wind: string;
  } | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);

  // Real-time Clock
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Update dynamic quote from Server API or local fallback
  useEffect(() => {
    let active = true;
    const fetchQuotes = async () => {
      try {
        const res = await fetch(`/api/quotes?lang=${language}`);
        const data = await res.json();
        if (active && Array.isArray(data) && data.length > 0) {
          const selected = data[Math.floor(Math.random() * data.length)];
          setQuote(selected);
        }
      } catch (err) {
        // Fallback to day-of-year decorative quotes
        const dayOfYear = Math.floor((new Date().getTime() - new Date(new Date().getFullYear(), 0, 1).getTime()) / (24 * 60 * 60 * 1000));
        setQuote(DECORATIVE_QUOTES[dayOfYear % DECORATIVE_QUOTES.length]);
      }
    };
    fetchQuotes();
    return () => { active = false; };
  }, [language]);

  // Fetch Live Weather for selected city
  useEffect(() => {
    let isMounted = true;
    const fetchWeather = async () => {
      setWeatherLoading(true);
      try {
        const cleanCity = selectedCity.trim();
        // 1. Geocode city name to coordinates
        const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanCity)}&count=1`);
        const geoData = await geoRes.json();
        
        let lat = 21.0285;
        let lon = 105.8542; // default Hà Nội
        
        if (geoData?.results && geoData.results.length > 0) {
          lat = geoData.results[0].latitude;
          lon = geoData.results[0].longitude;
        } else {
          // Pre-mapped fallback coordinates for common Vietnamese queries
          const predefined: Record<string, { lat: number; lon: number }> = {
            "hà nội": { lat: 21.0285, lon: 105.8542 },
            "ha noi": { lat: 21.0285, lon: 105.8542 },
            "hồ chí minh": { lat: 10.8231, lon: 106.6297 },
            "ho chi minh": { lat: 10.8231, lon: 106.6297 },
            "sài gòn": { lat: 10.8231, lon: 106.6297 },
            "sai gon": { lat: 10.8231, lon: 106.6297 },
            "đà nẵng": { lat: 16.0544, lon: 108.2022 },
            "da nang": { lat: 16.0544, lon: 108.2022 },
            "đà lạt": { lat: 11.9404, lon: 108.4583 },
            "da lat": { lat: 11.9404, lon: 108.4583 },
            "nha trang": { lat: 12.2388, lon: 109.1967 },
            "hải phòng": { lat: 20.8449, lon: 106.6881 },
            "hai phong": { lat: 20.8449, lon: 106.68815 },
            "huế": { lat: 16.4637, lon: 107.5909 },
            "hue": { lat: 16.4637, lon: 107.5909 }
          };
          const key = cleanCity.toLowerCase().trim();
          if (predefined[key]) {
            lat = predefined[key].lat;
            lon = predefined[key].lon;
          }
        }
        
        // 2. Fetch current weather from Open-Meteo
        const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&relative_humidity_2m=true`);
        const weatherJson = await weatherRes.json();
        
        if (weatherJson?.current_weather && isMounted) {
          const cw = weatherJson.current_weather;
          const code = cw.weathercode;
          
          let desc = "Bầu trời trong lành, nắng thoáng mát";
          let icon = "☀️";
          
          if (code === 0) { desc = "Bầu trời quang đãng"; icon = "☀️"; }
          else if ([1, 2, 3].includes(code)) { desc = "Ít mây mỏng, thời tiết đẹp"; icon = "⛅"; }
          else if ([45, 48].includes(code)) { desc = "Có sương mù che phủ nhẹ"; icon = "🌫️"; }
          else if ([51, 53, 55, 56, 57].includes(code)) { desc = "Mưa phùn sương sớm"; icon = "🌧️"; }
          else if ([61, 63, 65, 66, 67].includes(code)) { desc = "Mưa rào thanh mát"; icon = "🌧️"; }
          else if ([71, 73, 75, 77, 85, 86].includes(code)) { desc = "Mây lạnh se buốt"; icon = "❄️"; }
          else if ([80, 81, 82].includes(code)) { desc = "Mưa như trút nước, dông lớn"; icon = "🌧️"; }
          else if ([95, 96, 99].includes(code)) { desc = "Mưa giông sấm chớp giật"; icon = "⚡"; }
          
          setWeatherData({
            temp: Math.round(cw.temperature),
            desc: desc,
            icon: icon,
            humidity: "72%",
            wind: `${Math.round(cw.windspeed)} km/h`
          });
        }
      } catch (err) {
        console.error("OpenMeteo live call failure, falling back to hashed offline content:", err);
      } finally {
        if (isMounted) setWeatherLoading(false);
      }
    };
    
    fetchWeather();
    return () => { isMounted = false; };
  }, [selectedCity]);

  // Sync Moods history from Firestore database in real-time
  useEffect(() => {
    if (!userProfile?.uid) return;
    const moodRef = collection(db, "moods");
    const q = query(moodRef, where("userId", "==", userProfile.uid));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const historyList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as any[];
      // Sort chronologically
      historyList.sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
      setMoodHistory(historyList);

      // Check if logged mood today
      const todayString = new Date().toISOString().split("T")[0];
      const todayMoodDoc = historyList.find((m: any) => m.date === todayString);
      if (todayMoodDoc) {
        setMood(todayMoodDoc.mood);
      } else {
        setMood(null);
      }
    });

    return () => unsubscribe();
  }, [userProfile?.uid]);

  // Greeting Message based on Hours
  const getGreeting = () => {
    const hrs = time.getHours();
    if (hrs < 12) return "Chào buổi sáng tốt lành,";
    if (hrs < 18) return "Chúc buổi chiều tràn đầy năng lượng,";
    return "Chúc buổi tối ấm áp, bình yên,";
  };

  // Weather parameters simulator for high aesthetic fidelity supporting any custom city name
  const getWeatherInfo = () => {
    const month = time.getMonth() + 1;
    const isDay = time.getHours() >= 6 && time.getHours() <= 18;
    const cleanCity = selectedCity.trim();

    // Specific preset cities
    if (cleanCity === "TP. Hồ Chí Minh" || cleanCity === "Sài Gòn" || cleanCity.toLowerCase() === "ho chi minh") {
      return {
        temp: 32,
        desc: "Nắng rực rỡ, gió chiều khô ráo",
        humidity: "65%",
        icon: isDay ? "☀️" : "🌙",
        wind: "12 km/h"
      };
    }
    if (cleanCity === "Đà Nẵng" || cleanCity.toLowerCase() === "da nang") {
      return {
        temp: 29,
        desc: "Mây nhẹ mơn man, sóng biển êm",
        humidity: "72%",
        icon: "⛅",
        wind: "14 km/h"
      };
    }
    if (cleanCity === "Đà Lạt" || cleanCity.toLowerCase() === "da lat") {
      return {
        temp: 18,
        desc: "Se lạnh sương mù bồng bềnh",
        humidity: "85%",
        icon: "🌫️",
        wind: "8 km/h"
      };
    }
    if (cleanCity === "Hà Nội" || cleanCity.toLowerCase() === "ha noi") {
      return {
        temp: month >= 5 && month <= 9 ? 34 : 22,
        desc: month >= 5 && month <= 9 ? "Trời nắng gắt, tịnh mát bóng râm" : "Khí xuân man mác, hanh mát dịu nhẹ",
        humidity: "78%",
        icon: isDay ? "☀️" : "🌙",
        wind: "10 km/h"
      };
    }

    // Dynamic hash-based weather generator for any typed city names
    const getHash = (str: string) => {
      let hash = 0;
      for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
      }
      return Math.abs(hash);
    };

    const hash = getHash(cleanCity || "Hà Nội");
    const weathers = [
      { temp: 24, desc: "Bầu trời trong xanh, nắng dịu mát nhẹ", icon: isDay ? "☀️" : "🌙", humidity: "60%", wind: "8 km/h" },
      { temp: 22, desc: "Trời thu heo may mát dịu, có mây mỏng", icon: "⛅", humidity: "71%", wind: "11 km/h" },
      { temp: 28, desc: "Mây rải rác trôi nhẹ, không khí dễ chịu", icon: "☁️", humidity: "65%", wind: "10 km/h" },
      { temp: 20, desc: "Có lúc mưa phùn mờ sương ấm áp", icon: "🌧️", humidity: "90%", wind: "15 km/h" },
      { temp: 26, desc: "Gió thổi mơn man thoáng mát ôn hòa", icon: "🍃", humidity: "58%", wind: "9 km/h" },
      { temp: 16, desc: "Khí trời se se lạnh, sương sớm mờ ảo", icon: "🌫️", humidity: "82%", wind: "6 km/h" },
    ];
    const baseWeather = weathers[hash % weathers.length];
    const offsetTemp = (hash % 7) - 3; // -3 to +3 degrees range offset
    return {
      temp: baseWeather.temp + offsetTemp,
      desc: baseWeather.desc,
      humidity: baseWeather.humidity,
      icon: baseWeather.icon,
      wind: baseWeather.wind
    };
  };

  const weather = weatherData || getWeatherInfo();

  // Lunar and Holiday Conversions
  const lunar = convertSolarToLunar(time);
  const holidays = getHolidaysForDay(time);

  // Statistics Computations
  const todayStr = time.toISOString().split("T")[0];
  const todayTasks = tasks.filter(t => t.startDate <= todayStr && t.endDate >= todayStr);
  const completedToday = tasks.filter(t => t.completed && t.completedAt?.startsWith(todayStr));
  const upcomingTasks = tasks.filter(t => t.startDate > todayStr && !t.completed);
  const overdueTasks = tasks.filter(t => t.endDate < todayStr && !t.completed);

  // Computes Streak
  const computeWeeklyCompletion = () => {
    // Percentage of completed tasks created/scheduled in the last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const lastWeeklyTasks = tasks.filter(t => new Date(t.startDate) >= sevenDaysAgo);
    if (!lastWeeklyTasks.length) return 100;
    const completedList = lastWeeklyTasks.filter(t => t.completed);
    return Math.round((completedList.length / lastWeeklyTasks.length) * 100);
  };

  const computeProductivityScore = () => {
    // Core calculation formula: completed vs overdues weighted by priority
    if (tasks.length === 0) return 0;
    let score = 50; // starts at baseline 50
    const completed = tasks.filter(t => t.completed);
    completed.forEach(t => {
      if (t.priority === "Khẩn cấp") score += 10;
      else if (t.priority === "Quan trọng") score += 7;
      else if (t.priority === "Bình thường") score += 5;
      else score += 3;
    });
    overdueTasks.forEach(t => {
      score -= 8;
    });
    return Math.max(0, Math.min(100, score));
  };

  const computeStreakCount = () => {
    // Calculates consecutive days of logged moods or task completions
    if (!moodHistory.length) return 0;
    let streak = 0;
    const checkedDates = new Set(moodHistory.map(m => m.date));
    let checkDate = new Date();
    
    // Check backwards from today
    while (true) {
      const dateStr = checkDate.toISOString().split("T")[0];
      if (checkedDates.has(dateStr)) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  };

  // Logging Mood
  const handleLogMood = async (loggedMood: string) => {
    if (!userProfile?.uid) return;
    const todayString = new Date().toISOString().split("T")[0];
    
    // Check if entry exists for today and update it, otherwise create new
    const existing = moodHistory.find((m: any) => m.date === todayString);
    try {
      if (existing) {
        const docRef = doc(db, "moods", existing.id);
        await updateDoc(docRef, { mood: loggedMood, createdAt: new Date().toISOString() });
      } else {
        await addDoc(collection(db, "moods"), {
          userId: userProfile.uid,
          mood: loggedMood,
          date: todayString,
          createdAt: new Date().toISOString()
        });
      }
      setMood(loggedMood);
      showTriggerToast(`Ghi nhận tâm trạng "${loggedMood}" thành công!`);
      playNotificationBeepSound();
    } catch (err) {
      console.error(err);
    }
  };

  // Sound triggering safely
  const playNotificationBeepSound = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(880, ctx.currentTime); // A5 note
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } catch (e) {}
  };

  const showTriggerToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 3000);
  };

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    onAddTask(quickTitle.trim());
    setQuickTitle("");
    showTriggerToast("Hoàn thành thêm nhanh kế hoạch hôm nay!");
    playNotificationBeepSound();
  };

  // Convert Mood String values to numerical weights for plotting Recharts line/area graphs
  const moodWeights = {
    "Rất vui": 5,
    "Vui": 4,
    "Bình thường": 3,
    "Buồn": 2,
    "Căng thẳng": 1
  } as any;

  const prepareChartData = () => {
    const daysToCover = moodTab === "7days" ? 7 : 30;
    const result = [];
    const nowRef = new Date();
    
    for (let i = daysToCover - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(nowRef.getDate() - i);
      const dStr = d.toISOString().split("T")[0];
      const match = moodHistory.find((m: any) => m.date === dStr);
      
      const parts = dStr.split("-");
      const displayLabel = `${parts[2]}/${parts[1]}`;

      result.push({
        name: displayLabel,
        weight: match ? moodWeights[match.mood] : 0,
        moodLabel: match ? match.mood : "Chưa ghi nhận",
        dateRaw: dStr
      });
    }
    return result;
  };

  const chartData = prepareChartData();

  // Mood color codes
  const moodColors = {
    "Rất vui": "bg-indigo-600 text-white shadow-indigo-600/20 shadow-md transform scale-105 border-transparent",
    "Vui": "bg-indigo-400 text-white shadow-indigo-400/20 shadow-md",
    "Bình thường": "bg-slate-500 text-white",
    "Buồn": "bg-indigo-505 text-white",
    "Căng thẳng": "bg-amber-600 text-white shadow-amber-600/20 shadow-md"
  } as any;

  // --- DISCIPLINE GARDEN SYSTEM ---
  const SHOP_ITEMS = [
    { id: "pine", name: "Cây Thông Kỷ Luật", emoji: "🌲", cost: { wood: 10, stone: 0, water: 10, coins: 15 }, expReward: 20, desc: "Kiên định, xanh tươi bốn mùa" },
    { id: "sakura", name: "Cây Anh Đào Tinh Giản", emoji: "🌸", cost: { wood: 15, stone: 0, water: 15, coins: 25 }, expReward: 35, desc: "Aesthetic ngọt ngào tinh khiết" },
    { id: "sunflower", name: "Hoa Hướng Dương Rực Rỡ", emoji: "🌻", cost: { wood: 0, stone: 0, water: 5, coins: 10 }, expReward: 10, desc: "Luôn hướng về ánh dương rèn luyện" },
    { id: "cactus", name: "Xương Rồng Sa Mạc", emoji: "🌵", cost: { wood: 0, stone: 5, water: 2, coins: 12 }, expReward: 15, desc: "Sức sống dẻo dai bất diệt" },
    { id: "cabin", name: "Nhà Tranh Bình Yên", emoji: "🏡", cost: { wood: 30, stone: 20, water: 5, coins: 50 }, expReward: 100, desc: "Nơi trú ngụ sau giờ tập trung cao độ" },
    { id: "castle", name: "Lâu Đài Bản Lĩnh", emoji: "🏰", cost: { wood: 60, stone: 55, water: 10, coins: 120 }, expReward: 250, desc: "Biểu tượng tối cao của kỉ luật bất dịch", reqLevel: 3 },
    { id: "windmill", name: "Cối Xay Động Lực", emoji: "🎡", cost: { wood: 25, stone: 25, water: 5, coins: 40 }, expReward: 70, desc: "Vận chuyển năng lượng chuyển động không ngừng" },
    { id: "fountain", name: "Đài Phun Nước Ý Chí", emoji: "⛲", cost: { wood: 10, stone: 35, water: 20, coins: 60 }, expReward: 120, desc: "Dòng chảy tưới mát tâm hồn kiên cường" }
  ];

  const handlePlaceItem = (index: number) => {
    if (!selectedShopItem) {
      if (gardenGrid[index]) {
        const item = gardenGrid[index];
        if (confirm(`Bạn có muốn giải phóng "${item.name}" và nhận lại 50% nguyên liệu?`)) {
          const refundWood = Math.floor((item.cost.wood || 0) * 0.5);
          const refundStone = Math.floor((item.cost.stone || 0) * 0.5);
          const refundWater = Math.floor((item.cost.water || 0) * 0.5);
          const refundCoins = Math.floor((item.cost.coins || 0) * 0.5);

          setWood(w => w + refundWood);
          setStone(s => s + refundStone);
          setWater(wt => wt + refundWater);
          setCoins(c => c + refundCoins);

          const newGrid = [...gardenGrid];
          newGrid[index] = null;
          setGardenGrid(newGrid);
          showTriggerToast(`🧹 Đã dọn ô đất! Hoàn lại: +${refundWood} Gỗ, +${refundStone} Đá, +${refundCoins} Vàng.`);
        }
      } else {
        showTriggerToast("💡 Hãy chọn vật phẩm trong cửa hàng trước, rồi bấm vào ô đất để xây dựng hoặc trồng cây!");
      }
      return;
    }

    const item = selectedShopItem;
    if (item.reqLevel && gardenLvl < item.reqLevel) {
      showTriggerToast(`⚠️ Cần Đồi Kỷ Luật đạt Cấp ${item.reqLevel} để xây dựng công trình này!`);
      return;
    }

    if (wood < (item.cost.wood || 0)) {
      showTriggerToast(`❌ Không đủ Gỗ 🪵! Cần ${item.cost.wood} gỗ.`);
      return;
    }
    if (stone < (item.cost.stone || 0)) {
      showTriggerToast(`❌ Không đủ Đá 🪨! Cần ${item.cost.stone} đá.`);
      return;
    }
    if (water < (item.cost.water || 0)) {
      showTriggerToast(`❌ Không đủ Nước 💧! Cần ${item.cost.water} nước.`);
      return;
    }
    if (coins < (item.cost.coins || 0)) {
      showTriggerToast(`❌ Không đủ Vàng 🪙! Cần ${item.cost.coins} vàng.`);
      return;
    }

    setWood(w => w - (item.cost.wood || 0));
    setStone(s => s - (item.cost.stone || 0));
    setWater(wt => wt - (item.cost.water || 0));
    setCoins(c => c - (item.cost.coins || 0));

    const newGrid = [...gardenGrid];
    newGrid[index] = { ...item, placedAt: new Date().toISOString() };
    setGardenGrid(newGrid);

    setGardenExp(e => {
      let nextExp = e + item.expReward;
      let nextLvl = gardenLvl;
      while (nextExp >= nextLvl * 100) {
        nextExp -= nextLvl * 100;
        nextLvl += 1;
        setTimeout(() => {
          showTriggerToast(`🎉 Chúc mừng! Đồi Kỷ Luật của bạn đã tăng lên Cấp ${nextLvl}!`);
        }, 500);
      }
      setGardenLvl(nextLvl);
      return nextExp;
    });

    showTriggerToast(`🍀 Bạn đã tạo thành công "${item.name}"! +${item.expReward} EXP.`);
    setSelectedShopItem(null); 
  };

  const handleWatering = () => {
    const now = new Date();
    if (lastWateredTime) {
      const last = new Date(lastWateredTime);
      const diffHrs = (now.getTime() - last.getTime()) / (1000 * 60 * 60);
      if (diffHrs < 4) {
        const minLeft = Math.ceil((4 - diffHrs) * 60);
        showTriggerToast(`⏳ Hoa màu đang phát sực tốt! Đồi kỷ luật đã đủ nước ẩm rồi. Hãy quay lại sau ${minLeft} phút nữa nhé.`);
        return;
      }
    }

    setWater(w => w + 20);
    setWood(w => w + 10);
    setStone(s => s + 8);
    setCoins(c => c + 15);
    setLastWateredTime(now.toISOString());
    localStorage.setItem("discipline_garden_last_watered", now.toISOString());

    setGardenExp(e => {
      let nextExp = e + 25;
      let nextLvl = gardenLvl;
      while (nextExp >= nextLvl * 100) {
        nextExp -= nextLvl * 100;
        nextLvl += 1;
      }
      setGardenLvl(nextLvl);
      return nextExp;
    });

    showTriggerToast(`💧 Chăm sóc vườn thành công! Nhận: +20 Nước, +10 Gỗ, +8 Đá, +15 Vàng, +25 EXP!`);
  };

  const handleResetGarden = () => {
    if (confirm("🚨 Bạn có chắc muốn đặt lại toàn bộ Đồi Kỷ Luật? Mọi cây trồng và nhà cửa của bạn sẽ biến mất. (Cấp độ và tài nguyên vẫn giữ nguyên)")) {
      setGardenGrid(Array(12).fill(null));
      showTriggerToast("🧹 Đồi kỷ luật đã được dọn sạch về trạng thái ban đầu!");
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 py-6 md:px-8 font-sans" id="dashboard">
      
      {/* Toast Notification Popups */}
      <AnimatePresence>
        {successToast && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.9 }} 
            animate={{ opacity: 1, y: 0, scale: 1 }} 
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white dark:bg-indigo-600 dark:text-white py-3 px-5 rounded-2xl flex items-center gap-3 shadow-2xl font-semibold border border-slate-800 dark:border-indigo-500 text-sm"
          >
            <CheckCircle2 className="w-5 h-5 text-indigo-400 dark:text-white" />
            <span>{successToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1. Header Greeting & Date-Time Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Welcome and Realtime clock display */}
        <div className="lg:col-span-2 bg-gradient-to-tr from-indigo-700 to-indigo-600 text-white p-6 md:p-8 rounded-3xl shadow-xl shadow-indigo-700/15 flex flex-col justify-between relative overflow-hidden" id="widget-greeting">
          <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none transform translate-y-12 translate-x-12">
            <Activity className="w-56 h-56" />
          </div>
          
          <div>
            <span className="bg-indigo-650/60 text-indigo-50 text-xs px-3 py-1 rounded-full font-bold uppercase tracking-wider backdrop-blur-md">
              Kế hoạch là la bàn
            </span>
            <h1 className="text-2xl md:text-3.5xl font-extrabold mt-3 tracking-tight font-display">
              {getGreeting()} {userProfile?.fullName || "Người dùng"}
            </h1>
            <p className="text-indigo-100 text-xs md:text-sm mt-2 max-w-md font-medium leading-relaxed italic">
              "{quote.text}" — <strong className="not-italic font-bold">{quote.author}</strong>
            </p>
          </div>

          <div className="mt-6 md:mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
            <div className="flex items-center gap-2.5">
              <ClockIcon className="w-6 h-6 text-indigo-200 animate-pulse" />
              <div>
                <p className="text-xs text-indigo-200">Giờ thực tế</p>
                <p className="text-xl md:text-2xl font-black font-mono leading-none tracking-tight">
                  {time.toLocaleTimeString("vi-VN", { hour12: false })}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Calendar className="w-6 h-6 text-indigo-200" />
              <div>
                <p className="text-xs text-indigo-200">Lịch Dương & Âm lịch</p>
                <p className="text-sm font-extrabold">
                  {time.toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                </p>
                <p className="text-xs text-slate-100 font-bold bg-indigo-800/40 px-2 py-0.5 rounded-lg mt-1 w-max">
                  Âm lịch: {lunar.day}/{lunar.month} ({lunar.canChiYear})
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Dynamic Weather & Vietnamese Holiday status */}
        <div className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700/80 p-6 rounded-3xl shadow-sm flex flex-col justify-between" id="widget-viet-calendar">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest bg-slate-50 dark:bg-slate-700/40 px-2.5 py-1 rounded-md">
                Thời tiết & Lễ Hội
              </span>
              {showCityInput ? (
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (citySearchText.trim()) {
                      setSelectedCity(citySearchText.trim());
                      setShowCityInput(false);
                    }
                  }}
                  className="flex items-center gap-1 bg-slate-50 dark:bg-slate-700/50 p-1 rounded-xl border border-slate-200 dark:border-slate-650"
                >
                  <input
                    type="text"
                    placeholder="Tên nơi khác..."
                    value={citySearchText}
                    onChange={(e) => setCitySearchText(e.target.value)}
                    className="text-[11px] font-bold px-2 py-0.5 bg-transparent border-none text-slate-800 dark:text-white focus:outline-none w-24 placeholder-slate-400"
                    autoFocus
                  />
                  <button 
                    type="submit"
                    className="p-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer transition-colors"
                    title="Xác nhận"
                  >
                    <Check className="w-3 h-3" />
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setShowCityInput(false)}
                    className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-650 text-slate-400 dark:text-slate-300 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-455 bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100/40 dark:border-indigo-900/40 px-2 py-0.5 rounded-lg select-all">
                    {selectedCity}
                  </span>
                  <button
                    onClick={() => {
                      setCitySearchText(selectedCity);
                      setShowCityInput(true);
                    }}
                    className="text-slate-455 dark:text-slate-400 hover:text-indigo-650 dark:hover:text-indigo-400 p-1 hover:bg-slate-50 dark:hover:bg-slate-700/50 rounded-lg cursor-pointer transition-all"
                    title="Chọn nơi khác..."
                  >
                    <Search className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Current Weather display */}
            <div className="mt-4 flex items-center justify-between">
              <div>
                <span className="text-4xl">{weather.icon}</span>
                <p className="text-2xl font-black mt-2 text-slate-900 dark:text-white leading-none">
                  {weather.temp}°C
                </p>
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mt-1">{weather.desc}</p>
              </div>
              <div className="text-right text-xs text-slate-500 dark:text-slate-400 space-y-1">
                <p><span className="font-semibold">Độ ẩm:</span> {weather.humidity}</p>
                <p><span className="font-semibold">Gió:</span> {weather.wind}</p>
              </div>
            </div>

            {/* Special Holiday highlights */}
            <div className="border-t border-slate-100 dark:border-slate-700 pt-4 mt-4">
              <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Hôm nay có sự kiện gì?</p>
              {holidays.length > 0 ? (
                <div className="space-y-1.5">
                  {holidays.map((h, i) => (
                    <div key={i} className={`flex items-center gap-2 p-2 rounded-xl text-xs font-bold ${
                      h.isRed 
                        ? "bg-red-50 text-red-600 dark:bg-red-950/20 dark:text-red-400 border border-red-100 dark:border-red-900" 
                        : "bg-slate-50 text-slate-700 dark:bg-slate-700/30 dark:text-slate-300"
                    }`}>
                      <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                      <span>{h.name}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400 italic">Hôm nay không phải ngày Quốc lễ đặc biệt.</p>
              )}
            </div>
          </div>
        </div>

      </div>
      {/* 5. Interactive Gamification System: RPG Hero Journey */}
      <div className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700/80 p-6 rounded-3xl shadow-sm" id="widget-rpg-journey">
        
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between border-b border-indigo-100/30 dark:border-slate-700/60 pb-4 mb-5 gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sword className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <span className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Hành Trình Anh Hùng</span>
            </div>
            <h3 className="text-base font-bold text-slate-800 dark:text-white mt-1">Đánh Bại Lười Biếng</h3>
            <p className="text-xs text-slate-500 mt-1 dark:text-slate-400">Hoàn thành kế hoạch thực tế để gây sát thương, nhận vàng và thăng cấp!</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Hero Section */}
          <div className="bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100/50 dark:border-indigo-900/40 p-4 rounded-3xl flex items-center justify-between shadow-inner">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-indigo-200 dark:bg-indigo-800 flex items-center justify-center text-3xl shadow-md border-2 border-indigo-300 dark:border-indigo-700">
                🛡️
              </div>
              <div>
                <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-0.5">Anh Hùng</p>
                <p className="text-sm font-bold text-slate-800 dark:text-white leading-tight">{userProfile?.fullName || "Bạn"}</p>
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="text-[10px] font-black bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 px-1.5 py-0.5 rounded uppercase">Lv. {heroLvl}</span>
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">🪙 {heroGold}</span>
                </div>
              </div>
            </div>
            <div className="text-right w-1/3">
              <div className="mb-1 text-[9px] font-bold text-indigo-600 dark:text-indigo-400">{heroExp} / {heroLvl * 100} EXP</div>
              <div className="w-full bg-indigo-100 dark:bg-indigo-900/60 rounded-full h-1.5">
                <div className="bg-indigo-500 h-1.5 rounded-full transition-all duration-300" style={{ width: `${Math.min(100, (heroExp / (heroLvl * 100)) * 100)}%` }} />
              </div>
            </div>
          </div>

          {/* Monster Section */}
          <div className="bg-rose-50/50 dark:bg-rose-950/20 border border-rose-100/50 dark:border-rose-900/40 p-4 rounded-3xl flex items-center justify-between shadow-inner">
            <div className="text-left w-1/3">
              <div className="mb-1 text-[9px] font-bold text-rose-600 dark:text-rose-400">{monsterHp} / {monsterMaxHp} HP</div>
              <div className="w-full bg-rose-100 dark:bg-rose-900/60 rounded-full h-1.5 flex justify-end">
                <div className="bg-rose-500 h-1.5 rounded-full transition-all duration-300" style={{ width: `${Math.min(100, Math.max(0, (monsterHp / monsterMaxHp) * 100))}%` }} />
              </div>
            </div>
            <div className="flex items-center gap-4 flex-row-reverse">
              <div className="w-16 h-16 rounded-2xl bg-rose-200 dark:bg-rose-900 flex items-center justify-center text-4xl shadow-md border-2 border-rose-300 dark:border-rose-700 animate-bounce" style={{ animationDuration: "2s" }}>
                {monsterEmoji}
              </div>
              <div className="text-right">
                <p className="text-[10px] font-black text-rose-500 uppercase tracking-widest mb-0.5">Kẻ Thù</p>
                <p className="text-sm font-bold text-slate-800 dark:text-white leading-tight">{monsterName}</p>
                <p className="text-[9px] font-bold text-slate-500 dark:text-slate-400 mt-1">Đang tấn công!</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Stat Counts Metrics Grid row (7 metrics) */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4" id="stats-grid">
        
        {/* Metric 1: Tasks today */}
        <div className="bg-white dark:bg-slate-800 p-4 border border-slate-100 dark:border-slate-700 rounded-2xl flex flex-col justify-between">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Task Hôm nay</p>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">{todayTasks.length}</span>
            <span className="text-[11px] font-bold bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 px-1.5 py-0.5 rounded">Hiện có</span>
          </div>
        </div>

        {/* Metric 2: Upcoming tasks */}
        <div className="bg-white dark:bg-slate-800 p-4 border border-slate-100 dark:border-slate-700 rounded-2xl flex flex-col justify-between">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Task Sắp đến</p>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">{upcomingTasks.length}</span>
            <span className="text-[11px] font-bold bg-purple-50 dark:bg-purple-950/20 text-purple-600 dark:text-purple-400 px-1.5 py-0.5 rounded">Tương lai</span>
          </div>
        </div>

        {/* Metric 3: Overdue tasks */}
        <div className="bg-white dark:bg-slate-800 p-4 border border-slate-100 dark:border-slate-700 rounded-2xl flex flex-col justify-between">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Task Quá hạn</p>
          <div className="flex items-baseline justify-between mt-2">
            <span className={`text-2xl font-black ${overdueTasks.length > 0 ? "text-red-500" : "text-slate-900 dark:text-white"}`}>
              {overdueTasks.length}
            </span>
            <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded ${
              overdueTasks.length > 0 ? "bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400" : "bg-slate-150 text-slate-500"
            }`}>Cảnh báo</span>
          </div>
        </div>

        {/* Metric 4: Completed today */}
        <div className="bg-white dark:bg-slate-800 p-4 border border-slate-100 dark:border-slate-700 rounded-2xl flex flex-col justify-between">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Hoàn thành hôm nay</p>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">{completedToday.length}</span>
            <span className="text-[11px] font-bold bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 px-1.5 py-0.5 rounded">Xong</span>
          </div>
        </div>

        {/* Metric 5: Streak count */}
        <div className="bg-white dark:bg-slate-800 p-4 border border-slate-100 dark:border-slate-700 rounded-2xl flex flex-col justify-between">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Streak Liên tiếp</p>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-1">
              <Flame className="w-5 h-5 text-orange-500 fill-orange-500" />
              {computeStreakCount()}
            </span>
            <span className="text-[10px] font-extrabold text-orange-600">Ngày</span>
          </div>
        </div>

        {/* Metric 6: Weekly completion rate */}
        <div className="bg-white dark:bg-slate-800 p-4 border border-slate-100 dark:border-slate-700 rounded-2xl flex flex-col justify-between">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Tỷ lệ hoàn thành tuần</p>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">{computeWeeklyCompletion()}%</span>
            <span className="text-[10px] font-extrabold text-teal-600">7 ngày</span>
          </div>
        </div>

        {/* Metric 7: Productivity score */}
        <div className="bg-white dark:bg-slate-800 p-4 border border-slate-100 dark:border-slate-700 rounded-2xl flex flex-col justify-between">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Productivity Score</p>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">{computeProductivityScore()}</span>
            <span className="text-[11px] font-bold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded">Trạng thái</span>
          </div>
        </div>

      </div>

      {/* 3. Mood Widget & Mood chart display */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="mood-tracker-row">
        
        {/* Mood Check-In Widget */}
        <div className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 p-6 rounded-3xl shadow-sm flex flex-col justify-between" id="widget-mood-selector">
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <Activity className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Tâm trạng hôm nay</span>
            </div>
            <h2 className="text-lg font-bold text-slate-800 dark:text-white">Bạn cảm thấy như thế nào hôm nay?</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Lưu trữ để quan sát và điều chỉnh năng lượng</p>

            <div className="space-y-2 mt-4">
              {[
                { label: "Rất vui", emoji: "😆", details: "Ngày tràn trề nhiệt huyết" },
                { label: "Vui", emoji: "😊", details: "Bình yên và hạnh phúc" },
                { label: "Bình thường", emoji: "😐", details: "Mọi việc vẫn trôi chảy" },
                { label: "Buồn", emoji: "😞", details: "Cần thời gian nghỉ ngơi" },
                { label: "Căng thẳng", emoji: "🤯", details: "Áp lực, cần điều hòa thở" }
              ].map((m) => (
                <button
                  key={m.label}
                  onClick={() => handleLogMood(m.label)}
                  className={`w-full p-2.5 rounded-xl border border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-left cursor-pointer transition-all duration-200 hover:bg-slate-50 dark:hover:bg-slate-700/35 ${
                    mood === m.label ? moodColors[m.label] : "text-slate-700 dark:text-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl">{m.emoji}</span>
                    <div>
                      <p className="font-bold text-xs">{m.label}</p>
                      <p className={`text-[10px] ${mood === m.label ? "text-white/80" : "text-slate-500 dark:text-slate-400"}`}>{m.details}</p>
                    </div>
                  </div>
                  {mood === m.label && <Check className="w-4 h-4 text-white" />}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Mood Charts Panel (Line / Area charts) */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 p-6 rounded-3xl shadow-sm flex flex-col justify-between" id="widget-mood-chart">
          <div>
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Biểu đồ Trực Quan hóa</span>
                <h3 className="text-lg font-bold text-slate-800 dark:text-white mt-1">Biểu Đồ Tâm Trạng Cá Nhân</h3>
              </div>
              <div className="bg-slate-100 dark:bg-slate-700 p-1 rounded-xl flex gap-1">
                <button
                  onClick={() => setMoodTab("7days")}
                  className={`px-3 py-1 text-xs font-bold rounded-lg cursor-pointer transition-all ${
                    moodTab === "7days" ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm" : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  7 Ngày
                </button>
                <button
                  onClick={() => setMoodTab("30days")}
                  className={`px-3 py-1 text-xs font-bold rounded-lg cursor-pointer transition-all ${
                    moodTab === "30days" ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm" : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  30 Ngày
                </button>
              </div>
            </div>

            {/* Recharts Area Plot */}
            <div className="h-64 mt-6 w-full" id="area-chart">
              {moodHistory.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorMood" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis 
                      dataKey="name" 
                      tick={{ fontSize: 10, fill: "#94a3b8" }} 
                      axisLine={false} 
                      tickLine={false}
                    />
                    <YAxis 
                      domain={[0, 5]} 
                      ticks={[1, 2, 3, 4, 5]}
                      tickFormatter={(value) => {
                        if (value === 5) return "😆";
                        if (value === 4) return "😊";
                        if (value === 3) return "😐";
                        if (value === 2) return "😞";
                        if (value === 1) return "🤯";
                        return "";
                      }}
                      tick={{ fontSize: 13 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip 
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          return (
                            <div className="bg-slate-950 text-white p-2.5 rounded-xl text-xs border border-slate-850 shadow-xl">
                              <p className="font-bold text-slate-300">{data.name}</p>
                              <p className="font-extrabold text-indigo-400 mt-0.5">Tâm trạng: {data.moodLabel}</p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Area type="monotone" dataKey="weight" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorMood)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl flex-col p-4 text-center">
                  <p className="text-sm font-bold text-slate-500 dark:text-slate-400">Chưa có lịch sử tâm trạng</p>
                  <p className="text-xs text-slate-400 mt-1">Ghi nhận phía trái để bắt đầu theo dõi thống kê sức khỏe tinh thần!</p>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* 4. Quick Add Task Widget & List today's core tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="dashboard-tasks-quick">
        
        {/* Quick Add Form Card */}
        <div className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 p-6 rounded-3xl shadow-sm flex flex-col justify-between" id="widget-quickadd">
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <Plus className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Thêm nhanh kế hoạch</span>
            </div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-white">Thêm nhiệm vụ hôm nay</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Task khởi tạo mặc định mứcƯu Tiên: Bình thường, kết thúc trong ngày</p>

            <form onSubmit={handleQuickAddSubmit} className="mt-4 space-y-3">
              <input
                type="text"
                required
                placeholder="Ví dụ: Đọc sách, Đi chợ, Học tiếng Anh..."
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                className="w-full px-4 py-3 text-sm border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-slate-400"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs cursor-pointer shadow-md transition-all flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm ngay nhiệm vụ</span>
              </button>
            </form>
          </div>
        </div>

        {/* Today's Tasks Brief Showcase */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 p-6 rounded-3xl shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Theo dõi hôm nay</span>
              <h3 className="text-lg font-bold text-slate-800 dark:text-white mt-1">Danh Sách Nhiệm Vụ Hôm Nay</h3>
            </div>
            <button
              onClick={() => onNavigate("plans")}
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center cursor-pointer"
            >
              <span>Xem chi tiết danh mục</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto" id="dashboard-tasks-scroller">
            {todayTasks.length > 0 ? (
              todayTasks.map((t) => (
                <div key={t.id} className="flex items-center justify-between p-3.5 border border-slate-100 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-700/20">
                  <div className="flex items-center gap-3">
                    <div className={`w-2.5 h-2.5 rounded-full ${
                      t.priority === "Khẩn cấp" 
                        ? "bg-red-500" 
                        : t.priority === "Quan trọng" 
                          ? "bg-amber-500" 
                          : t.priority === "Bình thường" 
                            ? "bg-blue-500" 
                            : "bg-slate-400"
                    }`} title={t.priority} />
                    <div>
                      <p className={`text-xs font-bold text-slate-800 dark:text-white ${
                        t.completed 
                          ? "line-through text-slate-400 dark:text-slate-500 font-normal" 
                          : t.failed 
                            ? "line-through text-rose-450 dark:text-rose-500 font-normal italic opacity-85" 
                            : ""
                      }`}>
                        {t.title}
                        {t.failed && <span className="text-[9px] ml-1.5 px-1 bg-rose-50 text-rose-550 border border-rose-100 rounded dark:bg-rose-950/20">TRỄ HẠN</span>}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {t.category} • Giờ: {t.startTime} - {t.endTime}
                      </p>
                    </div>
                  </div>

                  <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded ${
                    t.completed 
                      ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/25 dark:text-indigo-400" 
                      : t.failed 
                        ? "bg-rose-50 text-rose-600 dark:bg-rose-950/25 dark:text-rose-400" 
                        : "bg-amber-50 text-amber-600 dark:bg-amber-950/25 dark:text-amber-400"
                  }`}>
                    {t.completed ? "Đã xong" : t.failed ? "Thất bại" : "Đang làm"}
                  </span>
                </div>
              ))
            ) : (
              <div className="py-8 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl">
                <p className="text-xs font-bold text-slate-400 dark:text-slate-500">Hôm nay chưa có ghi nhận kế hoạch!</p>
                <button
                  onClick={() => onNavigate("plans")}
                  className="mt-2 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1 cursor-pointer focus:outline-none"
                >
                  <Plus className="w-3 h-3" /> Thêm kế hoạch ngay
                </button>
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
