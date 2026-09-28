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
