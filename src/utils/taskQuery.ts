import type { Project } from "../types/project";
import type { Priority, Task } from "../types/task";
import { dateFromKeys, daysFromToday, daysLeftInWeek, isOverdue } from "./dateHelpers";

export type StatusFilter = "all" | "active" | "completed" | "overdue";
export type DeadlineFilter = "today" | "tomorrow" | "thisWeek" | "upcoming" | "noDeadline" | "overdue";
export type SortField = "dueDate" | "priority" | "createdAt" | "title";
export type SortDirection = "asc" | "desc";

export interface TaskSort {
  field: SortField;
  direction: SortDirection;
}

export interface TaskQuery {
  search: string;
  status: StatusFilter;
  priorities: Priority[];
  projectIds: string[];
  deadline: DeadlineFilter | null;
  sort: TaskSort;
}

export const DEFAULT_TASK_QUERY: TaskQuery = {
  search: "",
  status: "all",
  priorities: [],
  projectIds: [],
  deadline: null,
  sort: { field: "dueDate", direction: "asc" },
};

function matchesSearch(task: Task, search: string, projectName: string | undefined): boolean {
  const needle = search.trim().toLowerCase();
  if (!needle) return true;
  return [task.title, task.description, projectName].some((text) => text?.toLowerCase().includes(needle));
}

function isOpenAndOverdue(task: Task, now: Date): boolean {
  return !task.completed && isOverdue(task.dueDate, task.dueTime, now);
}

function matchesStatus(task: Task, status: StatusFilter, now: Date): boolean {
  switch (status) {
    case "all":
      return true;
    case "active":
      return !task.completed;
    case "completed":
      return task.completed;
    case "overdue":
      return isOpenAndOverdue(task, now);
  }
}

function matchesDeadline(task: Task, deadline: DeadlineFilter | null, now: Date): boolean {
  if (!deadline) return true;
  if (deadline === "noDeadline") return !task.dueDate;
  if (deadline === "overdue") return isOpenAndOverdue(task, now);
  if (!task.dueDate) return false;
  const days = daysFromToday(task.dueDate, now);
  switch (deadline) {
    case "today":
      return days === 0;
    case "tomorrow":
      return days === 1;
    case "thisWeek":
      return days >= 0 && days <= daysLeftInWeek(now);
    case "upcoming":
      return days > 0;
  }
}

export function matchesQuery(
  task: Task,
  query: TaskQuery,
  projectsById: Map<string, Project>,
  now: Date = new Date()
): boolean {
  return (
    matchesSearch(task, query.search, projectsById.get(task.projectId)?.name) &&
    matchesStatus(task, query.status, now) &&
    (query.priorities.length === 0 || query.priorities.includes(task.priority)) &&
    (query.projectIds.length === 0 || query.projectIds.includes(task.projectId)) &&
    matchesDeadline(task, query.deadline, now)
  );
}

export function toggleValue<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

export function countChipFilters(query: TaskQuery): number {
  return (query.priorities.length > 0 ? 1 : 0) + (query.projectIds.length > 0 ? 1 : 0) + (query.deadline ? 1 : 0);
}

export function clearChipFilters(query: TaskQuery): TaskQuery {
  return { ...query, priorities: [], projectIds: [], deadline: null };
}

export function clearAllFilters(query: TaskQuery): TaskQuery {
  return { ...DEFAULT_TASK_QUERY, sort: query.sort };
}

export function isFiltering(query: TaskQuery): boolean {
  return query.search.trim() !== "" || query.status !== "all" || countChipFilters(query) > 0;
}

export const DEFAULT_SORT_DIRECTION: Record<SortField, SortDirection> = {
  dueDate: "asc",
  priority: "desc",
  createdAt: "desc",
  title: "asc",
};

const PRIORITY_RANK: Record<Priority, number> = { low: 0, medium: 1, high: 2, urgent: 3 };

function applyDirection(diff: number, direction: SortDirection): number {
  return direction === "asc" ? diff : -diff;
}

function dueTimestamp(task: Task): number | null {
  if (!task.dueDate) return null;
  const due = dateFromKeys(task.dueDate, task.dueTime);
  // Untimed tasks are due at the end of their day, as in isOverdue.
  if (!task.dueTime) due.setHours(23, 59, 59, 999);
  return due.getTime();
}

function compareDue(a: Task, b: Task, direction: SortDirection): number {
  const aDue = dueTimestamp(a);
  const bDue = dueTimestamp(b);
  if (aDue === null && bDue === null) return 0;
  // Undated tasks go last whichever way the list is sorted.
  if (aDue === null) return 1;
  if (bDue === null) return -1;
  return applyDirection(aDue - bDue, direction);
}

function comparePriorityRank(a: Task, b: Task, direction: SortDirection): number {
  return applyDirection(PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority], direction);
}

function compareCreated(a: Task, b: Task, direction: SortDirection): number {
  return applyDirection(a.createdAt.localeCompare(b.createdAt), direction);
}

function compareTitle(a: Task, b: Task, direction: SortDirection): number {
  return applyDirection(a.title.toLowerCase().localeCompare(b.title.toLowerCase()), direction);
}

function compareBySort(a: Task, b: Task, sort: TaskSort): number {
  switch (sort.field) {
    case "dueDate":
      return compareDue(a, b, sort.direction) || comparePriorityRank(a, b, "desc") || compareCreated(a, b, "asc");
    case "priority":
      return comparePriorityRank(a, b, sort.direction) || compareDue(a, b, "asc") || compareCreated(a, b, "asc");
    case "createdAt":
      return compareCreated(a, b, sort.direction);
    case "title":
      return compareTitle(a, b, sort.direction) || compareCreated(a, b, "asc");
  }
}

export function sortTasks(tasks: Task[], sort: TaskSort): Task[] {
  return [...tasks].sort((a, b) => Number(a.completed) - Number(b.completed) || compareBySort(a, b, sort));
}

export function applyTaskQuery(
  tasks: Task[],
  projects: Project[],
  query: TaskQuery,
  now: Date = new Date()
): Task[] {
  const projectsById = new Map(projects.map((project) => [project.id, project]));
  return sortTasks(
    tasks.filter((task) => matchesQuery(task, query, projectsById, now)),
    query.sort
  );
}

export function pruneMissingProjects(query: TaskQuery, projects: Project[]): TaskQuery {
  const known = new Set(projects.map((project) => project.id));
  const projectIds = query.projectIds.filter((id) => known.has(id));
  return projectIds.length === query.projectIds.length ? query : { ...query, projectIds };
}
