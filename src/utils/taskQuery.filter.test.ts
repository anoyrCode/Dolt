import { defaultProjects } from "../data/seedData";
import type { Task } from "../types/task";
import {
  DEFAULT_TASK_QUERY,
  clearAllFilters,
  clearChipFilters,
  countChipFilters,
  isFiltering,
  matchesQuery,
  pruneMissingProjects,
  toggleValue,
  type TaskQuery,
} from "./taskQuery";

const projectsById = new Map(defaultProjects.map((project) => [project.id, project]));
const now = new Date(2026, 8, 30, 14, 0); // Wednesday, Sep 30 2026, 14:00
const doneAt = "2026-09-29T02:00:00.000Z";

function task(overrides: Partial<Task>): Task {
  return {
    id: "t",
    title: "Task",
    completed: false,
    priority: "medium",
    projectId: "personal",
    createdAt: "2026-09-01T00:00:00.000Z",
    completedAt: null,
    ...overrides,
  };
}

function matchingIds(tasks: Task[], query: Partial<TaskQuery>, at: Date = now): string[] {
  const full: TaskQuery = { ...DEFAULT_TASK_QUERY, ...query };
  return tasks.filter((t) => matchesQuery(t, full, projectsById, at)).map((t) => t.id);
}

describe("matchesQuery — search", () => {
  const tasks = [
    task({ id: "title", title: "Design dashboard" }),
    task({ id: "desc", title: "Report", description: "Quarterly dashboard numbers" }),
    task({ id: "project", title: "Essay", projectId: "kuliah" }),
    task({ id: "other", title: "Groceries" }),
  ];

  it("matches the title regardless of case and surrounding spaces", () => {
    expect(matchingIds(tasks, { search: "  DESIGN " })).toEqual(["title"]);
  });

  it("matches the description", () => {
    expect(matchingIds(tasks, { search: "dashboard" })).toEqual(["title", "desc"]);
  });

  it("matches the project's name", () => {
    expect(matchingIds(tasks, { search: "kuliah" })).toEqual(["project"]);
  });

  it("matches everything when the search is blank", () => {
    expect(matchingIds(tasks, { search: "   " })).toEqual(["title", "desc", "project", "other"]);
  });
});

describe("matchesQuery — status", () => {
  const tasks = [
    task({ id: "open", dueDate: "2026-10-05" }),
    task({ id: "late", dueDate: "2026-09-29" }),
    task({ id: "done", dueDate: "2026-09-29", completed: true, completedAt: doneAt }),
  ];

  it("keeps only unfinished tasks for Active", () => {
    expect(matchingIds(tasks, { status: "active" })).toEqual(["open", "late"]);
  });

  it("keeps only finished tasks for Completed", () => {
    expect(matchingIds(tasks, { status: "completed" })).toEqual(["done"]);
  });

  it("keeps only unfinished, past-due tasks for Overdue", () => {
    expect(matchingIds(tasks, { status: "overdue" })).toEqual(["late"]);
  });
});

describe("matchesQuery — priority and project", () => {
  it("keeps any of the chosen priorities", () => {
    const tasks = [
      task({ id: "low", priority: "low" }),
      task({ id: "high", priority: "high" }),
      task({ id: "urgent", priority: "urgent" }),
    ];
    expect(matchingIds(tasks, { priorities: ["high", "urgent"] })).toEqual(["high", "urgent"]);
  });

  it("keeps any of the chosen projects", () => {
    const tasks = [
      task({ id: "coding", projectId: "coding" }),
      task({ id: "kerja", projectId: "kerja" }),
      task({ id: "personal", projectId: "personal" }),
    ];
    expect(matchingIds(tasks, { projectIds: ["coding", "kerja"] })).toEqual(["coding", "kerja"]);
  });
});

describe("matchesQuery — deadline", () => {
  const tasks = [
    task({ id: "yesterday", dueDate: "2026-09-29" }),
    task({ id: "today", dueDate: "2026-09-30" }),
    task({ id: "tomorrow", dueDate: "2026-10-01" }),
    task({ id: "sunday", dueDate: "2026-10-04" }),
    task({ id: "nextMonday", dueDate: "2026-10-05" }),
    task({ id: "farFuture", dueDate: "2027-03-01" }),
    task({ id: "undated" }),
    task({ id: "doneLate", dueDate: "2026-09-29", completed: true, completedAt: doneAt }),
  ];

  it("Today and Tomorrow match only that day", () => {
    expect(matchingIds(tasks, { deadline: "today" })).toEqual(["today"]);
    expect(matchingIds(tasks, { deadline: "tomorrow" })).toEqual(["tomorrow"]);
  });

  it("This Week runs from today through Sunday, not into next Monday", () => {
    expect(matchingIds(tasks, { deadline: "thisWeek" })).toEqual(["today", "tomorrow", "sunday"]);
  });

  it("This Week on a Sunday is just that day", () => {
    expect(matchingIds(tasks, { deadline: "thisWeek" }, new Date(2026, 9, 4, 9, 0))).toEqual(["sunday"]);
  });

  it("Upcoming is any date after today, however far", () => {
    expect(matchingIds(tasks, { deadline: "upcoming" })).toEqual(["tomorrow", "sunday", "nextMonday", "farFuture"]);
  });

  it("No Deadline matches only undated tasks", () => {
    expect(matchingIds(tasks, { deadline: "noDeadline" })).toEqual(["undated"]);
  });

  it("Overdue matches unfinished past-due tasks only", () => {
    expect(matchingIds(tasks, { deadline: "overdue" })).toEqual(["yesterday"]);
  });

  it("other date filters ignore whether the task is done", () => {
    const done = [task({ id: "doneTomorrow", dueDate: "2026-10-01", completed: true, completedAt: doneAt })];
    expect(matchingIds(done, { deadline: "tomorrow" })).toEqual(["doneTomorrow"]);
  });
});

describe("matchesQuery — combining", () => {
  it("combines search, status, priority, project and deadline with AND", () => {
    const due = "2026-10-01";
    const tasks = [
      task({ id: "match", title: "Fix login", projectId: "coding", priority: "high", dueDate: due }),
      task({ id: "wrongProject", title: "Fix login", projectId: "kerja", priority: "high", dueDate: due }),
      task({ id: "wrongPriority", title: "Fix login", projectId: "coding", priority: "low", dueDate: due }),
      task({ id: "done", title: "Fix login", projectId: "coding", priority: "high", dueDate: due, completed: true, completedAt: doneAt }),
      task({ id: "noSearchMatch", title: "Refactor", projectId: "coding", priority: "high", dueDate: due }),
      task({ id: "wrongDeadline", title: "Fix login", projectId: "coding", priority: "high" }),
    ];
    expect(
      matchingIds(tasks, { search: "fix", status: "active", priorities: ["high"], projectIds: ["coding"], deadline: "upcoming" })
    ).toEqual(["match"]);
  });
});

describe("query helpers", () => {
  it("toggleValue adds a missing value and removes a present one", () => {
    expect(toggleValue(["high"], "urgent")).toEqual(["high", "urgent"]);
    expect(toggleValue(["high", "urgent"], "high")).toEqual(["urgent"]);
  });

  it("countChipFilters counts priority, project and deadline — not search, status or sort", () => {
    expect(countChipFilters({ ...DEFAULT_TASK_QUERY, search: "x", status: "completed" })).toBe(0);
    expect(
      countChipFilters({ ...DEFAULT_TASK_QUERY, priorities: ["high", "low"], projectIds: ["coding"], deadline: "today" })
    ).toBe(3);
  });

  it("clearChipFilters keeps search, status and sort", () => {
    const query: TaskQuery = {
      search: "x",
      status: "active",
      priorities: ["high"],
      projectIds: ["coding"],
      deadline: "today",
      sort: { field: "title", direction: "asc" },
    };
    expect(clearChipFilters(query)).toEqual({ ...query, priorities: [], projectIds: [], deadline: null });
  });

  it("clearAllFilters resets everything except the sort", () => {
    const query: TaskQuery = {
      search: "x",
      status: "active",
      priorities: ["high"],
      projectIds: ["coding"],
      deadline: "today",
      sort: { field: "title", direction: "desc" },
    };
    expect(clearAllFilters(query)).toEqual({ ...DEFAULT_TASK_QUERY, sort: { field: "title", direction: "desc" } });
  });

  it("isFiltering is true only when something can hide tasks", () => {
    expect(isFiltering(DEFAULT_TASK_QUERY)).toBe(false);
    expect(isFiltering({ ...DEFAULT_TASK_QUERY, sort: { field: "title", direction: "asc" } })).toBe(false);
    expect(isFiltering({ ...DEFAULT_TASK_QUERY, search: "  " })).toBe(false);
    expect(isFiltering({ ...DEFAULT_TASK_QUERY, search: "a" })).toBe(true);
    expect(isFiltering({ ...DEFAULT_TASK_QUERY, status: "overdue" })).toBe(true);
    expect(isFiltering({ ...DEFAULT_TASK_QUERY, deadline: "today" })).toBe(true);
  });
});

describe("pruneMissingProjects", () => {
  it("drops project ids whose project no longer exists", () => {
    const query: TaskQuery = { ...DEFAULT_TASK_QUERY, projectIds: ["coding", "deleted"] };
    expect(pruneMissingProjects(query, defaultProjects).projectIds).toEqual(["coding"]);
  });

  it("returns the same query when every project still exists", () => {
    const query: TaskQuery = { ...DEFAULT_TASK_QUERY, projectIds: ["coding"] };
    expect(pruneMissingProjects(query, defaultProjects)).toBe(query);
  });
});
