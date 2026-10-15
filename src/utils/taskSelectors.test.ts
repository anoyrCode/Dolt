import type { Task } from "../types/task";
import {
  filterTodayTasks,
  getGreeting,
  groupByDueDate,
  selectTodayTasks,
  selectUpcomingTasks,
  summarizeToday,
} from "./taskSelectors";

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
const ids = (tasks: Task[]) => tasks.map((t) => t.id);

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
  it("counts tasks due today, how many are done, and every open overdue task", () => {
    const tasks = [
      task({ id: "a", dueDate: "2026-09-28" }),
      task({ id: "b", dueDate: "2026-09-28", completed: true, completedAt: doneAt }),
      task({ id: "late", dueDate: "2026-09-20" }),
      task({ id: "tomorrow", dueDate: "2026-09-29" }),
    ];
    expect(summarizeToday(tasks, now)).toEqual({ dueToday: 2, completedToday: 1, overdue: 1 });
  });

  it("counts a task due earlier today as both due today and overdue", () => {
    const tasks = [task({ id: "morning", dueDate: "2026-09-28", dueTime: "10:00" })];
    expect(summarizeToday(tasks, now)).toEqual({ dueToday: 1, completedToday: 0, overdue: 1 });
  });

  it("never counts finished or undated tasks as overdue", () => {
    const tasks = [
      task({ id: "doneLate", dueDate: "2026-09-20", completed: true, completedAt: doneAt }),
      task({ id: "undated" }),
    ];
    expect(summarizeToday(tasks, now).overdue).toBe(0);
  });
});

describe("filterTodayTasks", () => {
  const list = [
    task({ id: "late", dueDate: "2026-09-20" }),
    task({ id: "open", dueDate: "2026-09-28" }),
    task({ id: "done", dueDate: "2026-09-28", completed: true, completedAt: doneAt }),
  ];

  it("keeps the whole list, in order, for All", () => {
    expect(ids(filterTodayTasks(list, "all"))).toEqual(["late", "open", "done"]);
  });

  it("keeps only open tasks for To Do and only done ones for Completed", () => {
    expect(ids(filterTodayTasks(list, "todo"))).toEqual(["late", "open"]);
    expect(ids(filterTodayTasks(list, "completed"))).toEqual(["done"]);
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

describe("selectTodayTasks — order", () => {
  it("orders today's tasks nearest deadline first, with done tasks last", () => {
    const tasks = [
      task({ id: "done", dueDate: "2026-09-28", completed: true, completedAt: doneAt }),
      task({ id: "evening", dueDate: "2026-09-28", dueTime: "20:00" }),
      task({ id: "late", dueDate: "2026-09-20" }),
    ];
    expect(ids(selectTodayTasks(tasks, now))).toEqual(["late", "evening", "done"]);
  });
});

describe("selectUpcomingTasks", () => {
  it("lists open tasks due after today, nearest first", () => {
    const tasks = [
      task({ id: "later", dueDate: "2026-10-03" }),
      task({ id: "today", dueDate: "2026-09-28" }),
      task({ id: "soon", dueDate: "2026-09-29" }),
      task({ id: "done", dueDate: "2026-09-29", completed: true, completedAt: doneAt }),
      task({ id: "undated" }),
      task({ id: "late", dueDate: "2026-09-20" }),
    ];
    expect(ids(selectUpcomingTasks(tasks, now))).toEqual(["soon", "later"]);
  });

  it("shows at most five by default, the nearest ones", () => {
    const tasks = [1, 2, 3, 4, 5, 6, 7].map((day) =>
      task({ id: `day${day}`, dueDate: `2026-10-0${day}` })
    );
    expect(ids(selectUpcomingTasks(tasks, now))).toEqual(["day1", "day2", "day3", "day4", "day5"]);
  });
});

describe("groupByDueDate", () => {
  it("groups consecutive tasks that share a due date, keeping their order", () => {
    const tasks = [
      task({ id: "a", dueDate: "2026-09-29" }),
      task({ id: "b", dueDate: "2026-09-29" }),
      task({ id: "c", dueDate: "2026-10-02" }),
    ];
    expect(groupByDueDate(tasks).map((group) => [group.dateKey, ids(group.tasks)])).toEqual([
      ["2026-09-29", ["a", "b"]],
      ["2026-10-02", ["c"]],
    ]);
  });
});
