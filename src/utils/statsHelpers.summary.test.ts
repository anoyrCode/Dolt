import { defaultProjects } from "../data/seedData";
import type { Task } from "../types/task";
import { buildDailyCounts } from "./contributionHelpers";
import { allTimeSummary, monthSummary, projectBreakdown } from "./statsHelpers";

const now = new Date(2026, 8, 30, 14, 0);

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

function doneOn(id: string, projectId: string, date: Date): Task {
  return task({ id, projectId, completed: true, completedAt: date.toISOString() });
}

describe("projectBreakdown", () => {
  it("counts this month's completions per project, most first, keeping empty projects", () => {
    const tasks = [
      doneOn("a", "coding", new Date(2026, 8, 2, 9)),
      doneOn("b", "coding", new Date(2026, 8, 20, 9)),
      doneOn("c", "kuliah", new Date(2026, 8, 5, 9)),
      doneOn("d", "personal", new Date(2026, 7, 31, 9)), // last month
      task({ id: "e", projectId: "kerja" }), // still open
      doneOn("f", "gone", new Date(2026, 8, 10, 9)), // its project was deleted
    ];
    expect(projectBreakdown(tasks, defaultProjects, now).map((row) => [row.project.id, row.count])).toEqual([
      ["coding", 2],
      ["kuliah", 1],
      ["personal", 0],
      ["kerja", 0],
    ]);
  });
});

describe("monthSummary", () => {
  it("totals this month, averages over the days so far and picks the best day, the latest on a tie", () => {
    const counts = new Map([
      ["2026-08-31", 9],
      ["2026-09-03", 3],
      ["2026-09-14", 3],
      ["2026-09-20", 1],
    ]);
    expect(monthSummary(counts, now)).toEqual({ total: 7, averagePerDay: 0.2, bestDay: { dateKey: "2026-09-14", count: 3 } });
  });

  it("has no best day in a month without completions", () => {
    expect(monthSummary(new Map(), now)).toEqual({ total: 0, averagePerDay: 0, bestDay: null });
  });
});

describe("allTimeSummary", () => {
  it("leaves finished tasks without a completion time out of the rate entirely", () => {
    const tasks = [
      doneOn("a", "coding", new Date(2026, 8, 27, 9)),
      task({ id: "legacy", completed: true, completedAt: null }),
      task({ id: "open" }),
    ];
    expect(allTimeSummary(tasks, buildDailyCounts(tasks), now).completionRate).toBe(50);
  });

  it("summarizes all history: total, average since the first completion, best day and completion rate", () => {
    const tasks = [
      doneOn("a", "coding", new Date(2026, 8, 27, 9)),
      doneOn("b", "coding", new Date(2026, 8, 27, 10)),
      doneOn("c", "coding", new Date(2026, 8, 29, 9)),
      task({ id: "d" }),
    ];
    expect(allTimeSummary(tasks, buildDailyCounts(tasks), now)).toEqual({
      total: 3,
      averagePerDay: 0.8,
      bestDay: { dateKey: "2026-09-27", count: 2 },
      completionRate: 75,
    });
  });

  it("has nothing to average or rate before there is anything", () => {
    expect(allTimeSummary([], new Map(), now)).toEqual({
      total: 0,
      averagePerDay: null,
      bestDay: null,
      completionRate: null,
    });
  });
});
