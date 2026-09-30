import type { Task } from "../types/task";
import { buildDailyCounts, completionDate, countLabel, describeDay, intensityLevel } from "./contributionHelpers";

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

function doneAt(date: Date): Partial<Task> {
  return { completed: true, completedAt: date.toISOString() };
}

describe("buildDailyCounts", () => {
  it("counts finished tasks per local day, including just after midnight and just before the next", () => {
    const counts = buildDailyCounts([
      task({ id: "a", ...doneAt(new Date(2026, 8, 28, 0, 30)) }),
      task({ id: "b", ...doneAt(new Date(2026, 8, 28, 23, 30)) }),
      task({ id: "c", ...doneAt(new Date(2026, 8, 29, 9, 0)) }),
    ]);
    expect(Object.fromEntries(counts)).toEqual({ "2026-09-28": 2, "2026-09-29": 1 });
  });

  it("ignores open tasks and finished tasks without a valid completion time", () => {
    const counts = buildDailyCounts([
      task({ id: "open" }),
      task({ id: "noTime", completed: true, completedAt: null }),
      task({ id: "bad", completed: true, completedAt: "not a date" }),
      task({ id: "reopened", completed: false, completedAt: new Date(2026, 8, 28, 9, 0).toISOString() }),
    ]);
    expect(counts.size).toBe(0);
  });
});

describe("completionDate", () => {
  it("returns a finished task's completion time, or null for an open task", () => {
    const at = new Date(2026, 8, 28, 9, 15);
    expect(completionDate(task(doneAt(at)))?.getTime()).toBe(at.getTime());
    expect(completionDate(task({}))).toBeNull();
  });
});

describe("intensityLevel", () => {
  it("follows the spec's 0 / 1 / 2–3 / 4–5 / 6+ steps", () => {
    expect([0, 1, 2, 3, 4, 5, 6, 20].map(intensityLevel)).toEqual([0, 1, 2, 2, 3, 3, 4, 4]);
  });
});

describe("describeDay", () => {
  it("names the day and how many tasks were completed on it", () => {
    expect(describeDay("2026-09-28", 5)).toBe("September 28, 2026 · 5 tasks completed");
    expect(describeDay("2026-09-28", 1)).toBe("September 28, 2026 · 1 task completed");
    expect(describeDay("2026-09-28", 0, ", ")).toBe("September 28, 2026, No tasks completed");
  });

  it("pluralizes the count", () => {
    expect([countLabel(0), countLabel(1), countLabel(2)]).toEqual([
      "No tasks completed",
      "1 task completed",
      "2 tasks completed",
    ]);
  });
});
