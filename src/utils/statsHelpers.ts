import type { Project } from "../types/project";
import type { Task } from "../types/task";
import { completionDate, type DailyCounts } from "./contributionHelpers";
import { addDays, daysFromToday, startOfWeek, toDateKey } from "./dateHelpers";

export type StatPeriod = "day" | "week" | "month";

function periodStartKey(period: StatPeriod, now: Date): string {
  if (period === "day") return toDateKey(now);
  if (period === "week") return toDateKey(startOfWeek(now));
  return toDateKey(new Date(now.getFullYear(), now.getMonth(), 1));
}

// The whole current period up to and including today — by date, not by clock,
// so a task ticked a moment ago counts even if `now` is up to a minute old.
export function countInCurrentPeriod(counts: DailyCounts, period: StatPeriod, now: Date): number {
  const fromKey = periodStartKey(period, now);
  const todayKey = toDateKey(now);
  let total = 0;
  for (const [key, count] of counts) {
    if (key >= fromKey && key <= todayKey) total += count;
  }
  return total;
}

function sameTimeOn(year: number, month: number, day: number, now: Date): Date {
  return new Date(year, month, day, now.getHours(), now.getMinutes(), now.getSeconds(), now.getMilliseconds());
}

// The start of the previous period and the same point inside it (§7.1).
export function previousComparableRange(period: StatPeriod, now: Date): { start: Date; end: Date } {
  const year = now.getFullYear();
  const month = now.getMonth();
  const day = now.getDate();
  if (period === "day") {
    return { start: new Date(year, month, day - 1), end: sameTimeOn(year, month, day - 1, now) };
  }
  if (period === "week") {
    return { start: addDays(startOfWeek(now), -7), end: sameTimeOn(year, month, day - 7, now) };
  }
  const lastDayOfPreviousMonth = new Date(year, month, 0).getDate();
  return {
    start: new Date(year, month - 1, 1),
    end: sameTimeOn(year, month - 1, Math.min(day, lastDayOfPreviousMonth), now),
  };
}

export function countCompletedBetween(tasks: Task[], start: Date, end: Date): number {
  const from = start.getTime();
  const to = end.getTime();
  return tasks.filter((task) => {
    const done = completionDate(task);
    return done !== null && done.getTime() >= from && done.getTime() <= to;
  }).length;
}

export type Change = { kind: "up" | "down" | "same"; percent: number } | { kind: "new" } | { kind: "none" };

export function compareCounts(current: number, previous: number): Change {
  if (previous === 0) return current > 0 ? { kind: "new" } : { kind: "none" };
  const percent = Math.round(((current - previous) / previous) * 100);
  if (percent > 0) return { kind: "up", percent };
  if (percent < 0) return { kind: "down", percent: -percent };
  return { kind: "same", percent: 0 };
}

export interface PeriodStat {
  count: number;
  change: Change;
}

export function periodStat(tasks: Task[], counts: DailyCounts, period: StatPeriod, now: Date): PeriodStat {
  const count = countInCurrentPeriod(counts, period, now);
  const { start, end } = previousComparableRange(period, now);
  return { count, change: compareCounts(count, countCompletedBetween(tasks, start, end)) };
}

const PREVIOUS_PERIOD: Record<StatPeriod, string> = { day: "yesterday", week: "last week", month: "last month" };

export function describeChange(change: Change, period: StatPeriod): string | null {
  const previous = PREVIOUS_PERIOD[period];
  switch (change.kind) {
    case "up":
      return `up ${change.percent}% from ${previous}`;
    case "down":
      return `down ${change.percent}% from ${previous}`;
    case "same":
      return `same as ${previous}`;
    case "new":
      return `none ${previous}`;
    case "none":
      return null;
  }
}

export interface ProjectCount {
  project: Project;
  count: number;
}

export function projectBreakdown(tasks: Task[], projects: Project[], now: Date): ProjectCount[] {
  const monthPrefix = toDateKey(now).slice(0, 7);
  const counts = new Map<string, number>();
  for (const task of tasks) {
    const done = completionDate(task);
    if (done && toDateKey(done).startsWith(monthPrefix)) {
      counts.set(task.projectId, (counts.get(task.projectId) ?? 0) + 1);
    }
  }
  return projects
    .map((project, index) => ({ project, count: counts.get(project.id) ?? 0, index }))
    .sort((a, b) => b.count - a.count || a.index - b.index)
    .map(({ project, count }) => ({ project, count }));
}

export interface BestDay {
  dateKey: string;
  count: number;
}

function bestDayOf(entries: Iterable<[string, number]>): BestDay | null {
  let best: BestDay | null = null;
  for (const [dateKey, count] of entries) {
    if (count <= 0) continue;
    // On a tie the most recent day wins (§7.2).
    if (!best || count > best.count || (count === best.count && dateKey > best.dateKey)) best = { dateKey, count };
  }
  return best;
}

function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export interface MonthSummary {
  total: number;
  averagePerDay: number;
  bestDay: BestDay | null;
}

export function monthSummary(counts: DailyCounts, now: Date): MonthSummary {
  const todayKey = toDateKey(now);
  const monthPrefix = todayKey.slice(0, 7);
  const entries = [...counts].filter(([key]) => key.startsWith(monthPrefix) && key <= todayKey);
  const total = entries.reduce((sum, [, count]) => sum + count, 0);
  return { total, averagePerDay: roundToOneDecimal(total / now.getDate()), bestDay: bestDayOf(entries) };
}

export interface AllTimeSummary {
  total: number;
  averagePerDay: number | null;
  bestDay: BestDay | null;
  completionRate: number | null;
}

export function allTimeSummary(tasks: Task[], counts: DailyCounts, now: Date): AllTimeSummary {
  let total = 0;
  let firstKey: string | null = null;
  for (const [key, count] of counts) {
    total += count;
    if (firstKey === null || key < firstKey) firstKey = key;
  }
  // Days from the first completion through today, counting both ends.
  const days = firstKey === null ? 0 : Math.max(1, 1 - daysFromToday(firstKey, now));
  // Finished tasks without a valid completion time are ignored everywhere in
  // the stats (§7), so they count in neither part of the rate.
  const counted = tasks.filter((task) => !task.completed || completionDate(task) !== null);
  const completed = counted.filter((task) => task.completed).length;
  return {
    total,
    averagePerDay: firstKey === null ? null : roundToOneDecimal(total / days),
    bestDay: bestDayOf(counts),
    completionRate: counted.length === 0 ? null : Math.round((completed / counted.length) * 100),
  };
}
