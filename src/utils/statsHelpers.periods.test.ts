import type { Task } from "../types/task";
import { buildDailyCounts } from "./contributionHelpers";
import {
  compareCounts,
  countCompletedBetween,
  countInCurrentPeriod,
  describeChange,
  periodStat,
  previousComparableRange,
} from "./statsHelpers";

const now = new Date(2026, 8, 30, 14, 0); // Wednesday, Sep 30 2026, 14:00

function doneOn(id: string, date: Date): Task {
  return {
    id,
    title: id,
    completed: true,
    priority: "medium",
    projectId: "personal",
    createdAt: "2026-09-01T00:00:00.000Z",
    completedAt: date.toISOString(),
  };
}

describe("countInCurrentPeriod", () => {
  const counts = new Map([
    ["2026-08-31", 4],
    ["2026-09-01", 1],
    ["2026-09-27", 2],
    ["2026-09-28", 3],
    ["2026-09-30", 1],
    ["2026-10-01", 7],
  ]);

  it("counts today, this week from Monday, and this month from the 1st, up to today", () => {
    expect(countInCurrentPeriod(counts, "day", now)).toBe(1);
    expect(countInCurrentPeriod(counts, "week", now)).toBe(4);
    expect(countInCurrentPeriod(counts, "month", now)).toBe(7);
  });
});

describe("previousComparableRange", () => {
  it("compares today with yesterday up to the same time", () => {
    expect(previousComparableRange("day", now)).toEqual({ start: new Date(2026, 8, 29), end: new Date(2026, 8, 29, 14, 0) });
  });

  it("compares this week with last week from Monday up to the same weekday and time", () => {
    expect(previousComparableRange("week", now)).toEqual({ start: new Date(2026, 8, 21), end: new Date(2026, 8, 23, 14, 0) });
  });

  it("compares this month with last month up to the same day and time, cut at a shorter month's end", () => {
    expect(previousComparableRange("month", now)).toEqual({ start: new Date(2026, 7, 1), end: new Date(2026, 7, 30, 14, 0) });
    expect(previousComparableRange("month", new Date(2026, 2, 31, 9, 0))).toEqual({
      start: new Date(2026, 1, 1),
      end: new Date(2026, 1, 28, 9, 0),
    });
  });
});

describe("countCompletedBetween", () => {
  it("counts completions inside the range, including both ends", () => {
    const tasks = [
      doneOn("start", new Date(2026, 8, 29, 0, 0)),
      doneOn("end", new Date(2026, 8, 29, 14, 0)),
      doneOn("after", new Date(2026, 8, 29, 14, 1)),
    ];
    expect(countCompletedBetween(tasks, new Date(2026, 8, 29), new Date(2026, 8, 29, 14, 0))).toBe(2);
  });
});

describe("compareCounts", () => {
  it("reports rounded percent changes, 'new' after an empty period, and nothing when both are empty", () => {
    expect(compareCounts(12, 9)).toEqual({ kind: "up", percent: 33 });
    expect(compareCounts(4, 5)).toEqual({ kind: "down", percent: 20 });
    expect(compareCounts(0, 4)).toEqual({ kind: "down", percent: 100 });
    expect(compareCounts(5, 5)).toEqual({ kind: "same", percent: 0 });
    expect(compareCounts(3, 0)).toEqual({ kind: "new" });
    expect(compareCounts(0, 0)).toEqual({ kind: "none" });
  });
});

describe("periodStat", () => {
  it("compares today so far with yesterday up to the same time, not all of yesterday", () => {
    const tasks = [
      doneOn("yesterday-morning", new Date(2026, 8, 29, 10, 0)),
      doneOn("yesterday-evening", new Date(2026, 8, 29, 16, 0)),
      doneOn("today", new Date(2026, 8, 30, 9, 0)),
    ];
    expect(periodStat(tasks, buildDailyCounts(tasks), "day", now)).toEqual({
      count: 1,
      change: { kind: "same", percent: 0 },
    });
  });

  it("on a Monday morning, compares with last Monday up to the same time", () => {
    const mondayMorning = new Date(2026, 8, 28, 9, 0);
    const tasks = [
      doneOn("last-monday", new Date(2026, 8, 21, 8, 0)),
      doneOn("last-tuesday", new Date(2026, 8, 22, 8, 0)),
      doneOn("monday-1", new Date(2026, 8, 28, 8, 30)),
      doneOn("monday-2", new Date(2026, 8, 28, 8, 45)),
    ];
    expect(periodStat(tasks, buildDailyCounts(tasks), "week", mondayMorning)).toEqual({
      count: 2,
      change: { kind: "up", percent: 100 },
    });
  });
});

describe("describeChange", () => {
  it("puts the change into words for screen readers", () => {
    expect(describeChange({ kind: "up", percent: 33 }, "week")).toBe("up 33% from last week");
    expect(describeChange({ kind: "down", percent: 20 }, "day")).toBe("down 20% from yesterday");
    expect(describeChange({ kind: "same", percent: 0 }, "month")).toBe("same as last month");
    expect(describeChange({ kind: "new" }, "week")).toBe("none last week");
    expect(describeChange({ kind: "none" }, "week")).toBeNull();
  });
});
