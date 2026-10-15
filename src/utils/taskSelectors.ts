import type { Task } from "../types/task";
import { daysFromToday, isOverdue, toDateKey } from "./dateHelpers";
import { DEFAULT_TASK_QUERY, sortTasks } from "./taskQuery";

export function selectTodayTasks(tasks: Task[], now: Date = new Date()): Task[] {
  const todayKey = toDateKey(now);
  return sortTasks(
    tasks.filter(
      (task) => task.dueDate === todayKey || (!task.completed && isOverdue(task.dueDate, task.dueTime, now))
    ),
    DEFAULT_TASK_QUERY.sort
  );
}

export function selectUpcomingTasks(tasks: Task[], now: Date = new Date(), limit = 5): Task[] {
  return sortTasks(
    tasks.filter((task) => !task.completed && task.dueDate !== undefined && daysFromToday(task.dueDate, now) > 0),
    DEFAULT_TASK_QUERY.sort
  ).slice(0, limit);
}

export interface DayGroup {
  dateKey: string;
  tasks: Task[];
}

export function groupByDueDate(tasks: Task[]): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const task of tasks) {
    if (!task.dueDate) continue;
    const last = groups[groups.length - 1];
    if (last && last.dateKey === task.dueDate) {
      last.tasks.push(task);
    } else {
      groups.push({ dateKey: task.dueDate, tasks: [task] });
    }
  }
  return groups;
}

export function summarizeToday(
  tasks: Task[],
  now: Date = new Date()
): { dueToday: number; completedToday: number; overdue: number } {
  const todayKey = toDateKey(now);
  const dueToday = tasks.filter((task) => task.dueDate === todayKey);
  return {
    dueToday: dueToday.length,
    completedToday: dueToday.filter((task) => task.completed).length,
    // Open tasks past their deadline — including today's whose time has passed (§6.2).
    overdue: tasks.filter((task) => !task.completed && isOverdue(task.dueDate, task.dueTime, now)).length,
  };
}

export type TodayFilter = "all" | "todo" | "completed";

// Today's list narrowed by its All / To Do / Completed tabs, keeping its order (§6.3).
export function filterTodayTasks(todayTasks: Task[], filter: TodayFilter): Task[] {
  if (filter === "todo") return todayTasks.filter((task) => !task.completed);
  if (filter === "completed") return todayTasks.filter((task) => task.completed);
  return todayTasks;
}

export function getGreeting(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return "Good morning.";
  if (hour < 18) return "Good afternoon.";
  return "Good evening.";
}
