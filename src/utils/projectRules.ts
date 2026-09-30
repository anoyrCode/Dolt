import { PROJECT_COLORS } from "../theme/projectCatalog";
import type { Project } from "../types/project";
import type { Task } from "../types/task";

export const PROJECT_NAME_MAX_LENGTH = 30;

export function validateProjectName(name: string, projects: Project[], editingId?: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return "Name is required";
  if (trimmed.length > PROJECT_NAME_MAX_LENGTH) return `Name can be at most ${PROJECT_NAME_MAX_LENGTH} characters`;
  const wanted = trimmed.toLowerCase();
  const taken = projects.some(
    (project) => project.id !== editingId && project.name.trim().toLowerCase() === wanted
  );
  return taken ? "A project with that name already exists" : null;
}

export function pickDefaultColor(projects: Project[]): string {
  const used = new Set(projects.map((project) => project.color.toUpperCase()));
  return (PROJECT_COLORS.find((color) => !used.has(color.hex.toUpperCase())) ?? PROJECT_COLORS[0]).hex;
}

export function countOpenTasksByProject(tasks: Task[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const task of tasks) {
    if (task.completed) continue;
    counts.set(task.projectId, (counts.get(task.projectId) ?? 0) + 1);
  }
  return counts;
}
