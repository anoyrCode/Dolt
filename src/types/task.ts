export type Priority = "low" | "medium" | "high" | "urgent";

export interface Task {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  priority: Priority;
  dueDate?: string; // "YYYY-MM-DD"
  dueTime?: string; // "HH:MM"
  projectId: string;
  createdAt: string; // ISO datetime
  completedAt: string | null;
}
