import { Task } from "../types";

/**
 * Checks if a task is overdue/expired based on its end date and end time
 */
export function isTaskExpired(task: Task): boolean {
  if (task.completed || task.failed) return false;
  try {
    // End datetime combining YYYY-MM-DD + HH:MM
    const endStr = `${task.endDate}T${task.endTime || "23:59"}:00`;
    const endDateTime = new Date(endStr);
    const now = new Date();
    return endDateTime.getTime() < now.getTime();
  } catch (err) {
    return false;
  }
}

/**
 * Custom text label for task status
 */
export function getTaskStatusLabel(task: Task, lang: "vi" | "en" = "vi"): string {
  if (task.completed) {
    return lang === "vi" ? "Đã hoàn thành" : "Completed";
  }
  if (task.failed) {
    return lang === "vi" ? "Không hoàn thành" : "Failed";
  }
  if (isTaskExpired(task)) {
    return lang === "vi" ? "Hết hạn (Khóa)" : "Overdue (Locked)";
  }
  return lang === "vi" ? "Đang thực hiện" : "In Progress";
}
