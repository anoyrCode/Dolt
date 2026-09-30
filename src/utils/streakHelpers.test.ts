import { computeStreaks, recentDays } from "./streakHelpers";

const now = new Date(2026, 8, 30, 14, 0); // Wednesday, Sep 30 2026

function days(...keys: string[]): Map<string, number> {
  return new Map(keys.map((key) => [key, 1]));
}

describe("computeStreaks", () => {
  it("counts back from today when a task is done today", () => {
    expect(computeStreaks(days("2026-09-28", "2026-09-29", "2026-09-30"), now)).toMatchObject({
      current: 3,
      completedToday: true,
    });
  });

  it("keeps a streak that ended yesterday alive until today is over", () => {
    expect(computeStreaks(days("2026-09-28", "2026-09-29"), now)).toMatchObject({ current: 2, completedToday: false });
  });

  it("drops to zero once a whole day is missed", () => {
    expect(computeStreaks(days("2026-09-27", "2026-09-28"), now)).toMatchObject({ current: 0, completedToday: false });
  });

  it("counts a busy day once, and runs across month ends", () => {
    const counts = new Map([
      ["2026-08-31", 4],
      ["2026-09-01", 2],
      ["2026-09-02", 1],
    ]);
    expect(computeStreaks(counts, now).longest).toEqual({ length: 3, start: "2026-08-31", end: "2026-09-02" });
  });

  it("finds the longest run, preferring the most recent on a tie, even when it is the current one", () => {
    const counts = days("2026-09-01", "2026-09-02", "2026-09-10", "2026-09-11", "2026-09-29", "2026-09-30");
    expect(computeStreaks(counts, now)).toEqual({
      current: 2,
      completedToday: true,
      longest: { length: 2, start: "2026-09-29", end: "2026-09-30" },
    });
  });

  it("has no streak and no record without completions", () => {
    expect(computeStreaks(new Map(), now)).toEqual({ current: 0, completedToday: false, longest: null });
  });
});

describe("recentDays", () => {
  it("lists the last 14 days oldest first, ending today, marking the active ones", () => {
    const strip = recentDays(days("2026-09-17", "2026-09-30"), now);
    expect(strip).toHaveLength(14);
    expect(strip[0]).toEqual({ dateKey: "2026-09-17", active: true, isToday: false });
    expect(strip[13]).toEqual({ dateKey: "2026-09-30", active: true, isToday: true });
    expect(strip.filter((day) => day.active)).toHaveLength(2);
  });
});
