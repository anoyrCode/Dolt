import type { Task } from "../types/task";
import {
  buildMonthCalendar,
  buildRecentWeeks,
  buildWeekdayBars,
  buildYearWeeks,
  countByHour,
  fitCellSize,
  monthLabelsForWeeks,
  summarizeCells,
  yearScrollOffset,
  type DailyCounts,
  type GridWeek,
} from "./contributionHelpers";

const now = new Date(2026, 8, 30, 14, 0); // Wednesday, Sep 30 2026
const counts: DailyCounts = new Map([
  ["2026-06-15", 3],
  ["2026-09-28", 5],
  ["2026-09-29", 1],
  ["2026-10-01", 2], // after "today": never shown as done
]);

const keys = (week: GridWeek) => week.map((cell) => cell?.dateKey ?? null);

function doneAt(id: string, date: Date): Task {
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

describe("buildRecentWeeks", () => {
  it("builds 16 Monday-first weeks ending with the current one, leaving out days after today", () => {
    const weeks = buildRecentWeeks(counts, now);
    expect(weeks).toHaveLength(16);
    expect(weeks[0][0]?.dateKey).toBe("2026-06-15");
    expect(keys(weeks[15])).toEqual(["2026-09-28", "2026-09-29", "2026-09-30", null, null, null, null]);
  });

  it("gives each drawn day its count, shade level and today flag", () => {
    const weeks = buildRecentWeeks(counts, now);
    expect(weeks[0][0]).toMatchObject({ count: 3, level: 2, isToday: false });
    expect(weeks[15][0]).toMatchObject({ dateKey: "2026-09-28", count: 5, level: 3 });
    expect(weeks[15][2]).toMatchObject({ dateKey: "2026-09-30", count: 0, level: 0, isToday: true });
  });
});

describe("buildYearWeeks", () => {
  const weeks = buildYearWeeks(counts, 2026, now);

  it("covers the calendar year in 53 Monday-first weeks, leaving out days outside the year", () => {
    expect(weeks).toHaveLength(53);
    expect(keys(weeks[0])).toEqual([null, null, null, "2026-01-01", "2026-01-02", "2026-01-03", "2026-01-04"]);
    expect(keys(weeks[52])).toEqual(["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", null, null, null]);
  });

  it("keeps days after today as empty future days, whatever the data says", () => {
    expect(weeks[39][3]).toMatchObject({ dateKey: "2026-10-01", isFuture: true, count: 0, level: 0 });
  });

  it("labels each month above the week that holds its first day", () => {
    const labels = monthLabelsForWeeks(weeks);
    expect(labels.map((label) => label.label)).toEqual([
      "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ]);
    expect(labels[0]).toEqual({ weekIndex: 0, label: "Jan" });
    expect(labels[9]).toEqual({ weekIndex: 39, label: "Oct" });
  });
});

describe("buildMonthCalendar", () => {
  it("lays out the current month in Monday-first weeks, leaving out other months' days", () => {
    const weeks = buildMonthCalendar(counts, now);
    expect(weeks).toHaveLength(5);
    expect(keys(weeks[0])).toEqual([null, "2026-09-01", "2026-09-02", "2026-09-03", "2026-09-04", "2026-09-05", "2026-09-06"]);
    expect(keys(weeks[4])).toEqual(["2026-09-28", "2026-09-29", "2026-09-30", null, null, null, null]);
    expect(weeks[4][0]).toMatchObject({ count: 5, level: 3 });
  });
});

describe("buildWeekdayBars", () => {
  it("lists this week Monday to Sunday with counts, marking today and the days still to come", () => {
    const bars = buildWeekdayBars(counts, now);
    expect(bars.map((bar) => bar.label)).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
    expect(bars[0]).toEqual({
      dateKey: "2026-09-28",
      label: "Mon",
      fullLabel: "Monday",
      count: 5,
      isToday: false,
      isFuture: false,
    });
    expect(bars[2]).toMatchObject({ isToday: true, count: 0 });
    expect(bars[3]).toMatchObject({ dateKey: "2026-10-01", isFuture: true, count: 0 });
  });
});

describe("countByHour", () => {
  it("counts today's completions per local hour", () => {
    const hours = countByHour(
      [
        doneAt("a", new Date(2026, 8, 30, 9, 10)),
        doneAt("b", new Date(2026, 8, 30, 9, 50)),
        doneAt("c", new Date(2026, 8, 30, 13, 5)),
        doneAt("yesterday", new Date(2026, 8, 29, 9, 0)),
      ],
      now
    );
    expect(hours).toHaveLength(24);
    expect(hours[9]).toBe(2);
    expect(hours[13]).toBe(1);
    expect(hours.reduce((sum, count) => sum + count, 0)).toBe(3);
  });
});

describe("summarizeCells", () => {
  it("adds up the tasks and active days a grid shows", () => {
    expect(summarizeCells(buildRecentWeeks(counts, now))).toEqual({ total: 9, activeDays: 3 });
  });
});

describe("yearScrollOffset", () => {
  it("scrolls so the current week sits near the right edge, within the grid's bounds", () => {
    expect(yearScrollOffset(buildYearWeeks(counts, 2026, now), 16, 320)).toBe(336);
    expect(yearScrollOffset(buildYearWeeks(counts, 2026, new Date(2026, 0, 2)), 16, 320)).toBe(0);
    expect(yearScrollOffset(buildYearWeeks(counts, 2026, new Date(2026, 11, 31)), 16, 320)).toBe(528);
    expect(yearScrollOffset(buildYearWeeks(counts, 2025, now), 16, 320)).toBe(0);
  });
});

describe("yearScrollOffset with the weekday-label column", () => {
  it("counts the label column in front of the weeks, so the last week of the year is still in view", () => {
    const weeks = buildYearWeeks(counts, 2026, new Date(2026, 11, 29));
    const offset = yearScrollOffset(weeks, 17, 302, 20);
    const lastColumnEnd = 20 + 53 * 17 - 3;
    expect(offset + 302).toBeGreaterThanOrEqual(lastColumnEnd);
    expect(offset).toBe(20 + 53 * 17 - 302);
  });
});

describe("fitCellSize", () => {
  it("shrinks squares to fit the width, between 10 and 14pt", () => {
    expect(fitCellSize(286, 16, 3, 20)).toBe(13);
    expect(fitCellSize(400, 16, 3, 20)).toBe(14);
    expect(fitCellSize(200, 16, 3, 20)).toBe(10);
    expect(fitCellSize(0, 16, 3, 20)).toBe(10);
  });
});
