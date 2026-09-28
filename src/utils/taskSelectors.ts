import type { Task } from "../types/task";
import { isOverdue, toDateKey } from "./dateHelpers";

export function selectTodayTasks(tasks: Task[], now: Date = new Date()): Task[] {
  const todayKey = toDateKey(now);
  return tasks.filter(
    (task) => task.dueDate === todayKey || (!task.completed && isOverdue(task.dueDate, task.dueTime, now))
  );
}

export function summarizeToday(
  tasks: Task[],
  now: Date = new Date()
): { dueToday: number; completedToday: number } {
  const todayKey = toDateKey(now);
  const dueToday = tasks.filter((task) => task.dueDate === todayKey);
  return { dueToday: dueToday.length, completedToday: dueToday.filter((task) => task.completed).length };
}

export function getGreeting(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return "Good morning.";
  if (hour < 18) return "Good afternoon.";
  return "Good evening.";
}
