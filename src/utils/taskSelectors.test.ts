import type { Task } from "../types/task";
import { getGreeting, selectTodayTasks, summarizeToday } from "./taskSelectors";

function task(overrides: Partial<Task>): Task {
  return {
    id: "t",
    title: "T",
    completed: false,
    priority: "medium",
    projectId: "personal",
    createdAt: "2026-09-01T00:00:00.000Z",
    completedAt: null,
    ...overrides,
  };
}

const now = new Date(2026, 8, 28, 14, 0);
const doneAt = "2026-09-28T01:00:00.000Z";

describe("selectTodayTasks", () => {
  it("includes every task due today, done or not", () => {
    const tasks = [
      task({ id: "open", dueDate: "2026-09-28" }),
      task({ id: "done", dueDate: "2026-09-28", completed: true, completedAt: doneAt }),
    ];
    expect(selectTodayTasks(tasks, now).map((t) => t.id)).toEqual(["open", "done"]);
  });

  it("includes incomplete overdue tasks from earlier days", () => {
    expect(selectTodayTasks([task({ id: "late", dueDate: "2026-09-20" })], now).map((t) => t.id)).toEqual(["late"]);
  });

  it("excludes completed overdue tasks, future tasks and undated tasks", () => {
    const tasks = [
      task({ id: "doneLate", dueDate: "2026-09-20", completed: true, completedAt: doneAt }),
      task({ id: "future", dueDate: "2026-09-29" }),
      task({ id: "undated" }),
    ];
    expect(selectTodayTasks(tasks, now)).toEqual([]);
  });
});

describe("summarizeToday", () => {
  it("counts tasks due today and how many of them are done", () => {
    const tasks = [
      task({ id: "a", dueDate: "2026-09-28" }),
      task({ id: "b", dueDate: "2026-09-28", completed: true, completedAt: doneAt }),
      task({ id: "late", dueDate: "2026-09-20" }),
      task({ id: "tomorrow", dueDate: "2026-09-29" }),
    ];
    expect(summarizeToday(tasks, now)).toEqual({ dueToday: 2, completedToday: 1 });
  });
});

describe("getGreeting", () => {
  it("picks the greeting by hour, switching at 12:00 and 18:00", () => {
    expect(getGreeting(new Date(2026, 8, 28, 9, 0))).toBe("Good morning.");
    expect(getGreeting(new Date(2026, 8, 28, 11, 59))).toBe("Good morning.");
    expect(getGreeting(new Date(2026, 8, 28, 12, 0))).toBe("Good afternoon.");
    expect(getGreeting(new Date(2026, 8, 28, 17, 59))).toBe("Good afternoon.");
    expect(getGreeting(new Date(2026, 8, 28, 18, 0))).toBe("Good evening.");
  });
});
