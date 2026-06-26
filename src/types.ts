export interface UserProfile {
  uid: string;
  email: string;
  fullName: string;
  age?: number;
  gender?: "Nam" | "Nữ" | "Khác" | string;
  avatar: string;
  createdAt: string;
}

export interface Task {
  id: string;
  userId: string;
  title: string;
  details: string;
  category: "Học tập" | "Công việc" | "Sức khỏe" | "Tài chính" | "Cá nhân" | "Gia đình" | "Khác";
  priority: "Khẩn cấp" | "Quan trọng" | "Bình thường" | "Thấp";
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  completed: boolean;
  pinned?: boolean;
  progress?: number; // 0, 25, 50, 75, 100
  subtasks?: { id: string; text: string; completed: boolean }[];
  failed?: boolean;
  recurrenceId?: string; // Links to recurrence definition
  recurrenceParentId?: string; // Links to original task
  createdAt: string;
  completedAt?: string;
  failedAt?: string;
  completionImage?: string; // Image base64 string or url
}

export interface TaskRecurrence {
  id: string;
  userId: string;
  type: "none" | "daily" | "weekly" | "monthly" | "yearly";
  daysOfWeek?: string[]; // ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
  taskId: string;
  createdAt: string;
}

export interface MoodEntry {
  id: string;
  userId: string;
  mood: "Rất vui" | "Vui" | "Bình thường" | "Buồn" | "Căng thẳng";
  date: string; // YYYY-MM-DD
  createdAt: string;
}

export interface UserSettings {
  userId: string;
  theme: "light" | "dark" | "system";
  language: "vi" | "en";
  dateTimeFormat: "12h" | "24h";
  notifyBeforeMinutes: 5 | 15 | 30 | 60 | 0; // minutes before
  notifySound: boolean;
  interfaceColor: string; // Tailwind color class or hex, e.g. "teal" or "indigo"
}
