import type { Priority } from "../types/task";

export const PRIORITY_ORDER: Priority[] = ["urgent", "high", "medium", "low"];

const PRIORITY_LABELS: Record<Priority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

export function getPriorityLabel(priority: Priority): string {
  return PRIORITY_LABELS[priority];
}

export function comparePriority(a: Priority, b: Priority): number {
  return PRIORITY_ORDER.indexOf(a) - PRIORITY_ORDER.indexOf(b);
}
