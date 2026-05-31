/**
 * Premium Skin Visual Themes Configuration for LifePlanner
 */

export type VisualStyleTheme = 
  | "indigo-modern"
  | "emerald-health"
  | "cyberpunk-neon"
  | "sunset-gold"
  | "nordic-ocean"
  | "luxury-gold";

export interface ThemeColors {
  id: VisualStyleTheme;
  nameKey: string; // Translation dictionary key or literal translation
  bgColor: string; // Document container base style
  sidebarBg: string; // Sidebar element style
  cardStyle: string; // Theme-specific panel design
  textMuted: string; 
  textHeading: string;
  gradient: string; // Accent flow, e.g. "from-indigo-600 to-indigo-500"
  primaryBtn: string; // Interactive primary element
  secondaryBtn: string; // Interactive cancel/secondary element
  accentText: string; // Focused label color or highlighted indices
  accentBg: string; // Accent solid backgrounds
  lightBg: string; // Soft background highlights
  borderColored: string; // Outline structures
  ringColor: string; // Interactive focuses
  badgeStyle: string; // Decorative status labels
}

export const THEME_PRESETS: Record<VisualStyleTheme, ThemeColors> = {
  "indigo-modern": {
    id: "indigo-modern",
    nameKey: "themeModernIndigo",
    bgColor: "bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100",
    sidebarBg: "bg-white dark:bg-slate-950 border-r border-slate-100 dark:border-slate-850",
    cardStyle: "bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-705 shadow-xs transition-all",
    textMuted: "text-slate-500 dark:text-slate-400",
    textHeading: "text-slate-900 dark:text-white",
    gradient: "from-indigo-700 to-indigo-600",
    primaryBtn: "bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/10",
    secondaryBtn: "bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-700 dark:hover:bg-slate-650 dark:text-slate-200",
    accentText: "text-indigo-600 dark:text-indigo-400",
    accentBg: "bg-indigo-600",
    lightBg: "bg-indigo-50/50 dark:bg-indigo-950/20",
    borderColored: "border-indigo-150 dark:border-indigo-900/40",
    ringColor: "focus:ring-2 focus:ring-indigo-500",
    badgeStyle: "bg-indigo-100 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-400"
  },
  "emerald-health": {
    id: "emerald-health",
    nameKey: "themeEmeraldHealth",
    bgColor: "bg-emerald-50/10 dark:bg-slate-900 text-slate-800 dark:text-slate-100",
    sidebarBg: "bg-white dark:bg-slate-950 border-r border-emerald-100/50 dark:border-slate-850",
    cardStyle: "bg-white dark:bg-slate-800 border border-emerald-100/40 dark:border-slate-700/60 shadow-xs transition-all",
    textMuted: "text-slate-500 dark:text-slate-400",
    textHeading: "text-slate-900 dark:text-white",
    gradient: "from-emerald-700 to-teal-600",
    primaryBtn: "bg-emerald-650 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/10",
    secondaryBtn: "bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-700 dark:hover:bg-slate-650 dark:text-slate-200",
    accentText: "text-emerald-655 dark:text-emerald-400",
    accentBg: "bg-emerald-600",
    lightBg: "bg-emerald-50/70 dark:bg-emerald-950/20",
    borderColored: "border-emerald-150 dark:border-emerald-900/40",
    ringColor: "focus:ring-2 focus:ring-emerald-555",
    badgeStyle: "bg-emerald-100 dark:bg-emerald-950/40 text-emerald-850 dark:text-emerald-400"
  },
  "cyberpunk-neon": {
    id: "cyberpunk-neon",
    nameKey: "themeCyberpunk",
    bgColor: "bg-black text-slate-200",
    sidebarBg: "bg-neutral-950 border-r border-fuchsia-950/80",
    cardStyle: "bg-zinc-950 border border-purple-900/60 shadow-md shadow-fuchsia-950/5 transition-all",
    textMuted: "text-zinc-400",
    textHeading: "text-fuchsia-100 font-display",
    gradient: "from-fuchsia-700 to-purple-600",
    primaryBtn: "bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-700 hover:to-purple-700 text-white shadow-md shadow-fuchsia-500/20",
    secondaryBtn: "bg-zinc-900 hover:bg-zinc-850 text-purple-300 border border-purple-950",
    accentText: "text-cyan-400",
    accentBg: "bg-fuchsia-600",
    lightBg: "bg-cyan-950/20 border border-cyan-900/30",
    borderColored: "border-fuchsia-900/50",
    ringColor: "focus:ring-2 focus:ring-fuchsia-550",
    badgeStyle: "bg-purple-950/60 text-cyan-300 border border-cyan-900/40"
  },
  "sunset-gold": {
    id: "sunset-gold",
    nameKey: "themeSunset",
    bgColor: "bg-amber-50/20 dark:bg-slate-900 text-slate-800 dark:text-slate-100",
    sidebarBg: "bg-white dark:bg-slate-950 border-r border-amber-100/40 dark:border-slate-850",
    cardStyle: "bg-white dark:bg-slate-800 border border-amber-100/30 dark:border-slate-705 shadow-xs transition-all",
    textMuted: "text-slate-500 dark:text-slate-400",
    textHeading: "text-slate-900 dark:text-white",
    gradient: "from-amber-600 to-orange-500",
    primaryBtn: "bg-amber-600 hover:bg-amber-700 text-white shadow-md shadow-amber-600/10",
    secondaryBtn: "bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-705 dark:hover:bg-slate-650 dark:text-slate-200",
    accentText: "text-amber-653 dark:text-amber-400",
    accentBg: "bg-amber-550",
    lightBg: "bg-amber-50/60 dark:bg-amber-950/25",
    borderColored: "border-amber-150 dark:border-amber-900/40",
    ringColor: "focus:ring-2 focus:ring-amber-500",
    badgeStyle: "bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-400"
  },
  "nordic-ocean": {
    id: "nordic-ocean",
    nameKey: "themeOcean",
    bgColor: "bg-slate-100/60 dark:bg-slate-900 text-slate-800 dark:text-slate-100",
    sidebarBg: "bg-[#1e293b]/5 dark:bg-slate-950 border-r border-slate-200 dark:border-slate-850",
    cardStyle: "bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 shadow-xs transition-all",
    textMuted: "text-slate-500 dark:text-slate-400",
    textHeading: "text-slate-900 dark:text-white",
    gradient: "from-[#0f766e] to-[#0d9488]",
    primaryBtn: "bg-teal-700 hover:bg-teal-800 text-white shadow-md shadow-teal-700/10",
    secondaryBtn: "bg-slate-100 hover:bg-slate-200 text-slate-750 dark:bg-slate-700 dark:hover:bg-slate-650 dark:text-slate-200",
    accentText: "text-teal-700 dark:text-teal-400",
    accentBg: "bg-teal-700",
    lightBg: "bg-teal-50/50 dark:bg-teal-950/25",
    borderColored: "border-teal-150 dark:border-[#0f766e]/30",
    ringColor: "focus:ring-2 focus:ring-teal-600",
    badgeStyle: "bg-teal-50 dark:bg-teal-950/30 text-teal-800 dark:text-teal-350 border border-teal-100/40"
  },
  "luxury-gold": {
    id: "luxury-gold",
    nameKey: "themeLuxury",
    bgColor: "bg-[#090d16] text-amber-50/90",
    sidebarBg: "bg-[#0c1220] border-r border-amber-950/40",
    cardStyle: "bg-[#111827] border border-amber-900/30 shadow-md shadow-amber-950/5 transition-all",
    textMuted: "text-zinc-400",
    textHeading: "text-amber-250 font-display",
    gradient: "from-amber-700 to-[#1e1b4b]",
    primaryBtn: "bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-neutral-950 font-black shadow-lg shadow-amber-500/10",
    secondaryBtn: "bg-[#181a26] hover:bg-[#202336] text-amber-100 border border-amber-900/20",
    accentText: "text-amber-400",
    accentBg: "bg-amber-600",
    lightBg: "bg-amber-950/10 border border-amber-900/20",
    borderColored: "border-amber-900/30",
    ringColor: "focus:ring-2 focus:ring-amber-500",
    badgeStyle: "bg-amber-950/30 text-amber-300 border border-amber-950/40"
  }
};
