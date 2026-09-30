import { defaultProjects } from "../data/seedData";
import type { Task } from "../types/task";
import { DEFAULT_SORT_DIRECTION, DEFAULT_TASK_QUERY, applyTaskQuery, sortTasks } from "./taskQuery";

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

const ids = (tasks: Task[]) => tasks.map((t) => t.id);

describe("sortTasks — due date", () => {
  const tasks = [
    task({ id: "later", dueDate: "2026-10-05" }),
    task({ id: "none" }),
    task({ id: "soon", dueDate: "2026-10-01" }),
  ];

  it("puts the nearest deadline first and undated tasks last", () => {
    expect(ids(sortTasks(tasks, { field: "dueDate", direction: "asc" }))).toEqual(["soon", "later", "none"]);
  });

  it("still puts undated tasks last when reversed", () => {
    expect(ids(sortTasks(tasks, { field: "dueDate", direction: "desc" }))).toEqual(["later", "soon", "none"]);
  });

  it("orders a day's tasks by time, with untimed tasks at the end of the day", () => {
    const sameDay = [
      task({ id: "untimed", dueDate: "2026-10-01" }),
      task({ id: "evening", dueDate: "2026-10-01", dueTime: "20:00" }),
      task({ id: "morning", dueDate: "2026-10-01", dueTime: "08:00" }),
    ];
    expect(ids(sortTasks(sameDay, { field: "dueDate", direction: "asc" }))).toEqual(["morning", "evening", "untimed"]);
  });

  it("breaks due-date ties by priority, then by oldest created", () => {
    const tied = [
      task({ id: "lowOld", priority: "low", dueDate: "2026-10-01", createdAt: "2026-09-01T00:00:00.000Z" }),
      task({ id: "urgentNew", priority: "urgent", dueDate: "2026-10-01", createdAt: "2026-09-10T00:00:00.000Z" }),
      task({ id: "urgentOld", priority: "urgent", dueDate: "2026-10-01", createdAt: "2026-09-02T00:00:00.000Z" }),
    ];
    expect(ids(sortTasks(tied, { field: "dueDate", direction: "asc" }))).toEqual(["urgentOld", "urgentNew", "lowOld"]);
  });
});

describe("sortTasks — other fields", () => {
  it("priority descending puts Urgent first and breaks ties by nearest deadline", () => {
    const tasks = [
      task({ id: "low", priority: "low" }),
      task({ id: "urgentLater", priority: "urgent", dueDate: "2026-10-05" }),
      task({ id: "high", priority: "high" }),
      task({ id: "urgentSoon", priority: "urgent", dueDate: "2026-10-01" }),
    ];
    expect(ids(sortTasks(tasks, { field: "priority", direction: "desc" }))).toEqual([
      "urgentSoon",
      "urgentLater",
      "high",
      "low",
    ]);
  });

  it("priority ascending puts Low first", () => {
    const tasks = [task({ id: "urgent", priority: "urgent" }), task({ id: "low", priority: "low" })];
    expect(ids(sortTasks(tasks, { field: "priority", direction: "asc" }))).toEqual(["low", "urgent"]);
  });

  it("created date sorts newest first descending and oldest first ascending", () => {
    const tasks = [
      task({ id: "middle", createdAt: "2026-09-10T00:00:00.000Z" }),
      task({ id: "newest", createdAt: "2026-09-20T00:00:00.000Z" }),
      task({ id: "oldest", createdAt: "2026-09-01T00:00:00.000Z" }),
    ];
    expect(ids(sortTasks(tasks, { field: "createdAt", direction: "desc" }))).toEqual(["newest", "middle", "oldest"]);
    expect(ids(sortTasks(tasks, { field: "createdAt", direction: "asc" }))).toEqual(["oldest", "middle", "newest"]);
  });

  it("alphabetical ignores case", () => {
    const tasks = [
      task({ id: "banana", title: "banana" }),
      task({ id: "apple", title: "Apple" }),
      task({ id: "cherry", title: "cherry" }),
    ];
    expect(ids(sortTasks(tasks, { field: "title", direction: "asc" }))).toEqual(["apple", "banana", "cherry"]);
    expect(ids(sortTasks(tasks, { field: "title", direction: "desc" }))).toEqual(["cherry", "banana", "apple"]);
  });
});

describe("sortTasks — completion and purity", () => {
  it("always lists completed tasks below open ones", () => {
    const tasks = [
      task({ id: "doneSoon", dueDate: "2026-09-30", completed: true, completedAt: "2026-09-30T01:00:00.000Z" }),
      task({ id: "openLater", dueDate: "2026-12-01" }),
      task({ id: "openSoon", dueDate: "2026-10-01" }),
    ];
    expect(ids(sortTasks(tasks, DEFAULT_TASK_QUERY.sort))).toEqual(["openSoon", "openLater", "doneSoon"]);
  });

  it("returns a new array and leaves the input order untouched", () => {
    const tasks = [task({ id: "b", title: "b" }), task({ id: "a", title: "a" })];
    const sorted = sortTasks(tasks, { field: "title", direction: "asc" });
    expect(sorted).not.toBe(tasks);
    expect(ids(tasks)).toEqual(["b", "a"]);
  });
});

describe("defaults and applyTaskQuery", () => {
  it("uses each field's default direction from the spec", () => {
    expect(DEFAULT_SORT_DIRECTION).toEqual({ dueDate: "asc", priority: "desc", createdAt: "desc", title: "asc" });
    expect(DEFAULT_TASK_QUERY.sort).toEqual({ field: "dueDate", direction: "asc" });
  });

  it("filters first, then sorts with the query's sort", () => {
    const tasks = [
      task({ id: "highLater", priority: "high", dueDate: "2026-10-05" }),
      task({ id: "low", priority: "low", dueDate: "2026-10-01" }),
      task({ id: "highSoon", priority: "high", dueDate: "2026-10-02" }),
    ];
    const result = applyTaskQuery(tasks, defaultProjects, { ...DEFAULT_TASK_QUERY, priorities: ["high"] }, new Date(2026, 8, 30));
    expect(ids(result)).toEqual(["highSoon", "highLater"]);
  });
});
