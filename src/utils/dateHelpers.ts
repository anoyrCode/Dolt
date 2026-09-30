function parseDateOnly(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function toDateOnly(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function daysBetween(from: Date, to: Date): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((toDateOnly(to).getTime() - toDateOnly(from).getTime()) / msPerDay);
}

function formatShortDate(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function getDueLabel(
  dueDate?: string,
  dueTime?: string,
  referenceDate: Date = new Date()
): string | null {
  if (!dueDate) return null;
  if (isOverdue(dueDate, dueTime, referenceDate)) return "Overdue";
  const diffDays = daysBetween(referenceDate, parseDateOnly(dueDate));
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  return formatShortDate(parseDateOnly(dueDate));
}

export function isOverdue(
  dueDate?: string,
  dueTime?: string,
  referenceDate: Date = new Date()
): boolean {
  if (!dueDate) return false;
  const due = parseDateOnly(dueDate);
  if (dueTime) {
    const [hours, minutes] = dueTime.split(":").map(Number);
    due.setHours(hours, minutes, 0, 0);
  } else {
    due.setHours(23, 59, 59, 999);
  }
  return due.getTime() < referenceDate.getTime();
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function toTimeKey(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function dateFromKeys(dateKey: string, timeKey?: string): Date {
  const date = parseDateOnly(dateKey);
  if (timeKey) {
    const [hours, minutes] = timeKey.split(":").map(Number);
    date.setHours(hours, minutes, 0, 0);
  }
  return date;
}

export function formatDateKey(dateKey: string): string {
  return parseDateOnly(dateKey).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatTodayHeading(now: Date = new Date()): string {
  const weekday = now.toLocaleDateString("en-US", { weekday: "long" });
  const month = now.toLocaleDateString("en-US", { month: "long" });
  return `${weekday}, ${now.getDate()} ${month}`;
}

export function daysFromToday(dateKey: string, now: Date = new Date()): number {
  return daysBetween(now, parseDateOnly(dateKey));
}

export function daysLeftInWeek(now: Date = new Date()): number {
  // Weeks start on Monday, so Sunday (getDay() === 0) is the last day.
  return (7 - now.getDay()) % 7;
}

export function formatDayHeading(dateKey: string, now: Date = new Date()): string {
  if (daysFromToday(dateKey, now) === 1) return "Tomorrow";
  const date = parseDateOnly(dateKey);
  const weekday = date.toLocaleDateString("en-US", { weekday: "short" });
  const month = date.toLocaleDateString("en-US", { month: "short" });
  return `${weekday}, ${date.getDate()} ${month}`;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function startOfWeek(date: Date): Date {
  // Weeks start on Monday; getDay() is 0 on Sunday, so Sunday goes back 6 days.
  return addDays(date, -((date.getDay() + 6) % 7));
}

export function formatLongDate(dateKey: string): string {
  return parseDateOnly(dateKey).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

export function formatMonthDay(dateKey: string): string {
  return parseDateOnly(dateKey).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
