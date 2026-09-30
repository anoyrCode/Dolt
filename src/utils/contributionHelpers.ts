import type { Task } from "../types/task";
import { formatLongDate, toDateKey } from "./dateHelpers";

export type DailyCounts = Map<string, number>;
export type IntensityLevel = 0 | 1 | 2 | 3 | 4;

export function completionDate(task: Task): Date | null {
  if (!task.completed || !task.completedAt) return null;
  const date = new Date(task.completedAt);
  return Number.isNaN(date.getTime()) ? null : date;
}

// completedAt is stored in UTC; toDateKey reads it back in the device's local
// time zone, so a task finished at 06:00 WIB counts on that WIB date (§26).
export function buildDailyCounts(tasks: Task[]): DailyCounts {
  const counts: DailyCounts = new Map();
  for (const task of tasks) {
    const done = completionDate(task);
    if (!done) continue;
    const key = toDateKey(done);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

export function intensityLevel(count: number): IntensityLevel {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count <= 3) return 2;
  if (count <= 5) return 3;
  return 4;
}

export function countLabel(count: number): string {
  if (count === 0) return "No tasks completed";
  return `${count} ${count === 1 ? "task" : "tasks"} completed`;
}

export function describeDay(dateKey: string, count: number, separator = " · "): string {
  return `${formatLongDate(dateKey)}${separator}${countLabel(count)}`;
}
