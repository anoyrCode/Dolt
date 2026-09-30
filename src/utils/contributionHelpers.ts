import type { Task } from "../types/task";
import { addDays, dateFromKeys, formatLongDate, startOfWeek, toDateKey } from "./dateHelpers";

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

export interface GridCell {
  dateKey: string;
  count: number;
  level: IntensityLevel;
  isFuture: boolean;
  isToday: boolean;
}

// Seven entries, Monday first; null means "not drawn".
export type GridWeek = (GridCell | null)[];

function cellFor(date: Date, counts: DailyCounts, todayKey: string): GridCell {
  const dateKey = toDateKey(date);
  const isFuture = dateKey > todayKey;
  const count = isFuture ? 0 : counts.get(dateKey) ?? 0;
  return { dateKey, count, level: intensityLevel(count), isFuture, isToday: dateKey === todayKey };
}

export function buildRecentWeeks(counts: DailyCounts, now: Date, weekCount = 16): GridWeek[] {
  const todayKey = toDateKey(now);
  const firstMonday = addDays(startOfWeek(now), -7 * (weekCount - 1));
  return Array.from({ length: weekCount }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => {
      const cell = cellFor(addDays(firstMonday, week * 7 + day), counts, todayKey);
      // Days after today aren't drawn in the Overview grid (§7.1).
      return cell.isFuture ? null : cell;
    })
  );
}

function weeksCovering(first: Date, last: Date, counts: DailyCounts, now: Date, inRange: (date: Date) => boolean): GridWeek[] {
  const todayKey = toDateKey(now);
  const weeks: GridWeek[] = [];
  for (let monday = startOfWeek(first); monday <= last; monday = addDays(monday, 7)) {
    weeks.push(
      Array.from({ length: 7 }, (_, day) => {
        const date = addDays(monday, day);
        return inRange(date) ? cellFor(date, counts, todayKey) : null;
      })
    );
  }
  return weeks;
}

export function buildYearWeeks(counts: DailyCounts, year: number, now: Date): GridWeek[] {
  return weeksCovering(new Date(year, 0, 1), new Date(year, 11, 31), counts, now, (date) => date.getFullYear() === year);
}

export function buildMonthCalendar(counts: DailyCounts, now: Date): GridWeek[] {
  const month = now.getMonth();
  return weeksCovering(
    new Date(now.getFullYear(), month, 1),
    new Date(now.getFullYear(), month + 1, 0),
    counts,
    now,
    (date) => date.getMonth() === month
  );
}

export function monthLabelsForWeeks(weeks: GridWeek[]): { weekIndex: number; label: string }[] {
  const labels: { weekIndex: number; label: string }[] = [];
  weeks.forEach((week, weekIndex) => {
    const firstOfMonth = week.find((cell) => cell?.dateKey.endsWith("-01"));
    if (firstOfMonth) {
      labels.push({
        weekIndex,
        label: dateFromKeys(firstOfMonth.dateKey).toLocaleDateString("en-US", { month: "short" }),
      });
    }
  });
  return labels;
}

export interface WeekdayBar {
  dateKey: string;
  label: string;
  fullLabel: string;
  count: number;
  isToday: boolean;
  isFuture: boolean;
}

const WEEKDAYS: [string, string][] = [
  ["Mon", "Monday"],
  ["Tue", "Tuesday"],
  ["Wed", "Wednesday"],
  ["Thu", "Thursday"],
  ["Fri", "Friday"],
  ["Sat", "Saturday"],
  ["Sun", "Sunday"],
];

export function buildWeekdayBars(counts: DailyCounts, now: Date): WeekdayBar[] {
  const todayKey = toDateKey(now);
  const monday = startOfWeek(now);
  return WEEKDAYS.map(([label, fullLabel], index) => {
    const dateKey = toDateKey(addDays(monday, index));
    const isFuture = dateKey > todayKey;
    return { dateKey, label, fullLabel, count: isFuture ? 0 : counts.get(dateKey) ?? 0, isToday: dateKey === todayKey, isFuture };
  });
}

export function countByHour(tasks: Task[], now: Date): number[] {
  const todayKey = toDateKey(now);
  const hours = new Array<number>(24).fill(0);
  for (const task of tasks) {
    const done = completionDate(task);
    if (done && toDateKey(done) === todayKey) hours[done.getHours()] += 1;
  }
  return hours;
}

export function summarizeCells(weeks: GridWeek[]): { total: number; activeDays: number } {
  let total = 0;
  let activeDays = 0;
  for (const week of weeks) {
    for (const cell of week) {
      if (!cell || cell.count === 0) continue;
      total += cell.count;
      activeDays += 1;
    }
  }
  return { total, activeDays };
}

// Where the year grid should start scrolled so the current week sits near the
// right edge (one spare column), clamped to the grid's scrollable width.
// `leadingInset` is the weekday-label column drawn before the first week.
export function yearScrollOffset(
  weeks: GridWeek[],
  columnPitch: number,
  viewportWidth: number,
  leadingInset = 0
): number {
  const currentWeek = weeks.findIndex((week) => week.some((cell) => cell?.isToday));
  if (currentWeek === -1) return 0;
  const maxOffset = Math.max(0, leadingInset + weeks.length * columnPitch - viewportWidth);
  return Math.min(maxOffset, Math.max(0, leadingInset + (currentWeek + 2) * columnPitch - viewportWidth));
}

// The largest square size (clamped) at which `weekCount` columns, their gaps and
// the weekday-label column fit in `availableWidth` (§22).
export function fitCellSize(
  availableWidth: number,
  weekCount: number,
  gap: number,
  leadingInset: number,
  min = 10,
  max = 14
): number {
  const size = Math.floor((availableWidth - leadingInset - (weekCount - 1) * gap) / weekCount);
  return Math.max(min, Math.min(max, size));
}
