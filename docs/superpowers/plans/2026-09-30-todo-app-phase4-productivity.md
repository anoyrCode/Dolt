# Todo App — Phase 4: Productivity (Overview, Insights, Streaks) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Stats tab — an Overview (16-week activity grid, Today/Week/Month cards with change badges, Tasks by Project), Insights (Day/Week/Month/Year views plus an all-time summary) and Streaks — all computed from tasks' completion times by local day.

**Architecture:** Pure functions do every calculation: `contributionHelpers.ts` (per-day counts, shade levels, grid layouts, hourly/weekday totals), `statsHelpers.ts` (period comparisons, per-project totals, summaries) and `streakHelpers.ts`. `useContributionData()` memoizes the per-day counts and follows the clock. Presentational components under `src/components/stats/` draw grids and bars from plain `View`s (no chart library); three panels compose them, and the Stats screen switches between the panels.

**Tech Stack:** Expo Router, NativeWind, lucide-react-native, Jest + `@testing-library/react-native` 14 (async `render`/`renderHook`; `fireEvent` returns a promise — await it).

**Spec:** [prd.md](../../../prd.md) — the "Keputusan Phase 4" parts of §7 (general), §7.1 (Overview), §7.2 (Insights), §7.3 (Streaks) and §26 (Contribution Data), plus §32 (accessibility) and §17 (no AI-slop decoration). They are binding; where this plan and the spec disagree, the spec wins.

**Builds on (current code — use these exact names):**
- `src/types/task.ts`: `Task { id; title; description?; completed; priority; dueDate?; dueTime?; projectId; createdAt; completedAt: string | null }` — `completedAt` is an ISO UTC string.
- `src/utils/dateHelpers.ts`: `toDateKey(date)` (local `"YYYY-MM-DD"`), `dateFromKeys(dateKey, timeKey?)` (local midnight when no time), `daysFromToday(dateKey, now)`, `formatDateKey`, private `parseDateOnly`.
- `src/hooks/useTasks.ts` (`{ tasks, isLoaded, loadError, toggleComplete, … }`), `src/hooks/useProjects.ts` (`{ projects, … }`), `src/hooks/useNow.ts` (`useNow(): Date`, ticks every 60s and on app resume).
- `src/components/ui/SegmentedControl.tsx` (`options`, `value`, `onChange`, `accessibilityLabel`, `testID` → segments `${testID}-${value}`), `LoadErrorMessage.tsx` ("Couldn't load your tasks. Close the app and open it again."), `src/components/projects/ProjectIcon.tsx` (`{ icon, color, size?, testID? }`).
- `src/theme/colors.ts`: `colors.light/dark` (`background`, `surface`, `border`, `textPrimary`, `textSecondary`, `accent`), `ThemeMode`.
- `src/data/seedData.ts`: `defaultProjects` (ids `personal`, `coding`, `kuliah`, `kerja`).
- Route tests mock `../../hooks/useNow` and use `renderWithProviders` (`src/test-utils/renderWithProviders.tsx`, providers passed as `wrapper`).
- Useful 2026 calendar facts for tests: Jan 1 is a Thursday; Sep 1 is a Tuesday; Sep 28 is a Monday; Sep 30 is a Wednesday; Oct 4 is a Sunday; Dec 31 is a Thursday.

## Global Constraints

- A task counts as "completed on date X" when `completed` is true and `completedAt` falls on X in the **device's local time zone**; a completed task without a valid `completedAt` is ignored (§7, §26).
- Only current tasks count — unticked or deleted tasks drop out of every number; no separate history (§7).
- Periods: Today; This Week = Monday–Sunday; This Month; This Year = Jan 1–Dec 31 (§7).
- Numbers follow `useNow()`, so "Today" rolls over at midnight without a restart (§7).
- No chart library; grids and bars are `View`s (§7).
- Intensity: 0 → level 0, 1 → 1, 2–3 → 2, 4–5 → 3, 6+ → 4; five shades of the blue accent with separate light and dark palettes; legend "Less ▢▢▢▢▢ More" (§7, §7.2).
- Change badge: current period so far vs the same point in the previous period; "↑ +33%", "↓ −20%" (true minus sign), "0%", rounded to whole percent; previous 0 and current > 0 → "New"; both 0 → no badge (§7.1).
- Day caption text: "September 28, 2026 · 5 tasks completed" / "1 task completed" / "No tasks completed" (§7.1, §7.2).
- Overview: grid of the last 16 weeks (rows Mon–Sun labelled M/W/F, current week rightmost, days after today not drawn); "N completed in the last 16 weeks"; empty history → "Complete a task to see your activity here."; Tasks by Project for this month, most first, ties in project order, zero projects kept (§7.1).
- Insights: Day / Week / Month / Year, default Week, current period only; Productivity Summary is all-time: Total Completed, Average / Day (since the first completion, 1 decimal), Best Day (latest on a tie), Completion Rate (completed ÷ all tasks, "of all tasks"); "—" when there is nothing (§7.2).
- Streaks: current counts back from today, or from yesterday if nothing is done yet today; longest with its date range, latest on a tie; 14-day strip with today outlined; the three messages verbatim (§7.3).
- Sub-tab and Insights period persist while switching tabs and reset on restart (§7, §7.2).
- Carried over: NativeWind classes with `dark:` counterparts; JS colors from `colors[scheme]` / `contributionColors[scheme]` via `useColorScheme()` from `nativewind`; every pressable has `accessibilityRole` + `accessibilityLabel`; small text meets 4.5:1; radius 8–12px; no console errors or unused imports.
- Deliberate exceptions: contribution-grid squares are 14pt (a dense data grid cannot use 44pt cells) and use a 3px radius — each square is still a labelled button and the chosen day is also spelled out in the caption; the month calendar's day cells do meet 44pt.

## Review Focus

- **A task finished just after local midnight** (the previous day in UTC) — it counts on the local day in the Today card, every grid and the streak.
- **Comparisons at the start of a period and at month ends** — on a Monday morning the week badge compares with last Monday up to the same time, and on Mar 31 the month badge compares with Feb 1–28.
- **A streak before anything is finished today** — it still counts from yesterday and says how to keep it; once a whole day is missed it is 0.
- **Unticking a finished task** — it disappears from every number immediately.
- **The year grid's shape** — Jan 1 sits on its weekday row, days outside the year aren't drawn, future days can't be tapped, and the grid opens scrolled to the current week.

---

### Task 1: Date Helpers for Weeks and Labels

**Files:**
- Modify: `src/utils/dateHelpers.ts` (append)
- Modify: `src/utils/dateHelpers.test.ts` (append tests; add the new names to the existing multi-line import)

**Interfaces:**
- Produces: `addDays(date: Date, days: number): Date` (local midnight of the resulting day), `startOfWeek(date: Date): Date` (Monday 00:00 of the date's week), `formatLongDate(dateKey: string): string` ("September 28, 2026"), `formatMonthDay(dateKey: string): string` ("Sep 3"). Tasks 2–6 and 11 consume these.

- [ ] **Step 1: Write the failing tests**

Add `addDays`, `formatLongDate`, `formatMonthDay` and `startOfWeek` to the import at the top of `src/utils/dateHelpers.test.ts`, then append:
```ts
describe("addDays", () => {
  it("moves by calendar days across month and year ends, landing on local midnight", () => {
    const next = addDays(new Date(2026, 8, 30, 15, 45), 1);
    expect([next.getFullYear(), next.getMonth(), next.getDate(), next.getHours()]).toEqual([2026, 9, 1, 0]);
    expect(toDateKey(addDays(new Date(2026, 0, 1), -1))).toBe("2025-12-31");
  });
});

describe("startOfWeek", () => {
  it("returns the Monday of the date's week, since weeks start on Monday", () => {
    expect(toDateKey(startOfWeek(new Date(2026, 8, 30, 14, 0)))).toBe("2026-09-28"); // Wednesday
    expect(toDateKey(startOfWeek(new Date(2026, 9, 4)))).toBe("2026-09-28"); // Sunday
    expect(toDateKey(startOfWeek(new Date(2026, 8, 28)))).toBe("2026-09-28"); // Monday
  });
});

describe("formatLongDate", () => {
  it("formats a date key as 'Month D, YYYY'", () => {
    expect(formatLongDate("2026-09-28")).toBe("September 28, 2026");
  });
});

describe("formatMonthDay", () => {
  it("formats a date key as 'Mon D'", () => {
    expect(formatMonthDay("2026-09-03")).toBe("Sep 3");
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/utils/dateHelpers`
Expected: FAIL — "addDays is not a function" (and likewise for the other three).

- [ ] **Step 3: Write the implementation**

Append to `src/utils/dateHelpers.ts`:
```ts
export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function startOfWeek(date: Date): Date {
  // Weeks start on Monday; getDay() is 0 on Sunday, so Sunday goes back 6 days.
  return addDays(date, -((date.getDay() + 6) % 7));
}

export function formatLongDate(dateKey: string): string {
  return parseDateOnly(dateKey).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

export function formatMonthDay(dateKey: string): string {
  return parseDateOnly(dateKey).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest src/utils/dateHelpers`
Expected: PASS, 28 tests (24 existing + 4 new).

- [ ] **Step 5: Commit**

```bash
git add src/utils/dateHelpers.ts src/utils/dateHelpers.test.ts
git commit -m "feat: add week and label date helpers for stats"
```

---

### Task 2: Contribution Counts

**Files:**
- Create: `src/utils/contributionHelpers.ts`
- Test: `src/utils/contributionHelpers.counts.test.ts`

**Interfaces:**
- Consumes: `toDateKey`, `formatLongDate` (Task 1 / existing).
- Produces: `DailyCounts = Map<string, number>` (only dates with ≥1 completion); `IntensityLevel = 0 | 1 | 2 | 3 | 4`; `completionDate(task: Task): Date | null`; `buildDailyCounts(tasks: Task[]): DailyCounts`; `intensityLevel(count: number): IntensityLevel`; `countLabel(count: number): string`; `describeDay(dateKey: string, count: number, separator = " · "): string`. Tasks 3–14 consume these.

- [ ] **Step 1: Write the failing test**

Create `src/utils/contributionHelpers.counts.test.ts`:
```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/utils/contributionHelpers.counts`
Expected: FAIL with "Cannot find module './contributionHelpers'"

- [ ] **Step 3: Write the implementation**

Create `src/utils/contributionHelpers.ts`:
```ts
import type { Task } from "../types/task";
import { formatLongDate, toDateKey } from "./dateHelpers";

export type DailyCounts = Map<string, number>;
export type IntensityLevel = 0 | 1 | 2 | 3 | 4;

export function completionDate(task: Task): Date | null {
  if (!task.completed || !task.completedAt) return null;
  const date = new Date(task.completedAt);
  return Number.isNaN(date.getTime()) ? null : date;
}

// completedAt is stored in UTC; toDateKey reads it back in the device's local
// time zone, so a task finished at 06:00 WIB counts on that WIB date (§26).
export function buildDailyCounts(tasks: Task[]): DailyCounts {
  const counts: DailyCounts = new Map();
  for (const task of tasks) {
    const done = completionDate(task);
    if (!done) continue;
    const key = toDateKey(done);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

export function intensityLevel(count: number): IntensityLevel {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count <= 3) return 2;
  if (count <= 5) return 3;
  return 4;
}

export function countLabel(count: number): string {
  if (count === 0) return "No tasks completed";
  return `${count} ${count === 1 ? "task" : "tasks"} completed`;
}

export function describeDay(dateKey: string, count: number, separator = " · "): string {
  return `${formatLongDate(dateKey)}${separator}${countLabel(count)}`;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/utils/contributionHelpers.counts`
Expected: PASS, 6 tests.

- [ ] **Step 5: Commit**

```bash
git add src/utils/contributionHelpers.ts src/utils/contributionHelpers.counts.test.ts
git commit -m "feat: count completed tasks per local day"
```

---

### Task 3: Grid Layouts, Weekday and Hourly Totals

**Files:**
- Modify: `src/utils/contributionHelpers.ts` (append)
- Test: `src/utils/contributionHelpers.grids.test.ts`

**Interfaces:**
- Consumes: `DailyCounts`, `IntensityLevel`, `intensityLevel`, `completionDate` (Task 2); `addDays`, `startOfWeek` (Task 1); `toDateKey`, `dateFromKeys` (existing).
- Produces: `GridCell { dateKey; count; level: IntensityLevel; isFuture; isToday }` (future cells always have count 0, level 0); `GridWeek = (GridCell | null)[]` (7 entries, Monday first, `null` = not drawn); `buildRecentWeeks(counts, now, weekCount = 16): GridWeek[]` (future days `null`); `buildYearWeeks(counts, year, now): GridWeek[]` (days outside the year `null`, future days kept with `isFuture`); `monthLabelsForWeeks(weeks): { weekIndex: number; label: string }[]`; `buildMonthCalendar(counts, now): GridWeek[]`; `WeekdayBar { dateKey; label; fullLabel; count; isToday; isFuture }` and `buildWeekdayBars(counts, now): WeekdayBar[]`; `countByHour(tasks, now): number[]` (24 entries, today only); `summarizeCells(weeks): { total: number; activeDays: number }`; `yearScrollOffset(weeks, columnPitch: number, viewportWidth: number): number`. Tasks 8, 10, 12, 13 consume these.

- [ ] **Step 1: Write the failing test**

Create `src/utils/contributionHelpers.grids.test.ts`:
```ts
import type { Task } from "../types/task";
import {
  buildMonthCalendar,
  buildRecentWeeks,
  buildWeekdayBars,
  buildYearWeeks,
  countByHour,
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/utils/contributionHelpers.grids`
Expected: FAIL — "buildRecentWeeks is not a function" (and the other new functions).

- [ ] **Step 3: Write the implementation**

In `src/utils/contributionHelpers.ts`, change the dateHelpers import to:
```ts
import { addDays, dateFromKeys, formatLongDate, startOfWeek, toDateKey } from "./dateHelpers";
```
and append:
```ts
export interface GridCell {
  dateKey: string;
  count: number;
  level: IntensityLevel;
  isFuture: boolean;
  isToday: boolean;
}

// Seven entries, Monday first; null means "not drawn".
export type GridWeek = (GridCell | null)[];

function cellFor(date: Date, counts: DailyCounts, todayKey: string): GridCell {
  const dateKey = toDateKey(date);
  const isFuture = dateKey > todayKey;
  const count = isFuture ? 0 : counts.get(dateKey) ?? 0;
  return { dateKey, count, level: intensityLevel(count), isFuture, isToday: dateKey === todayKey };
}

export function buildRecentWeeks(counts: DailyCounts, now: Date, weekCount = 16): GridWeek[] {
  const todayKey = toDateKey(now);
  const firstMonday = addDays(startOfWeek(now), -7 * (weekCount - 1));
  return Array.from({ length: weekCount }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => {
      const cell = cellFor(addDays(firstMonday, week * 7 + day), counts, todayKey);
      // Days after today aren't drawn in the Overview grid (§7.1).
      return cell.isFuture ? null : cell;
    })
  );
}

function weeksCovering(first: Date, last: Date, counts: DailyCounts, now: Date, inRange: (date: Date) => boolean): GridWeek[] {
  const todayKey = toDateKey(now);
  const weeks: GridWeek[] = [];
  for (let monday = startOfWeek(first); monday <= last; monday = addDays(monday, 7)) {
    weeks.push(
      Array.from({ length: 7 }, (_, day) => {
        const date = addDays(monday, day);
        return inRange(date) ? cellFor(date, counts, todayKey) : null;
      })
    );
  }
  return weeks;
}

export function buildYearWeeks(counts: DailyCounts, year: number, now: Date): GridWeek[] {
  return weeksCovering(new Date(year, 0, 1), new Date(year, 11, 31), counts, now, (date) => date.getFullYear() === year);
}

export function buildMonthCalendar(counts: DailyCounts, now: Date): GridWeek[] {
  const month = now.getMonth();
  return weeksCovering(
    new Date(now.getFullYear(), month, 1),
    new Date(now.getFullYear(), month + 1, 0),
    counts,
    now,
    (date) => date.getMonth() === month
  );
}

export function monthLabelsForWeeks(weeks: GridWeek[]): { weekIndex: number; label: string }[] {
  const labels: { weekIndex: number; label: string }[] = [];
  weeks.forEach((week, weekIndex) => {
    const firstOfMonth = week.find((cell) => cell?.dateKey.endsWith("-01"));
    if (firstOfMonth) {
      labels.push({
        weekIndex,
        label: dateFromKeys(firstOfMonth.dateKey).toLocaleDateString("en-US", { month: "short" }),
      });
    }
  });
  return labels;
}

export interface WeekdayBar {
  dateKey: string;
  label: string;
  fullLabel: string;
  count: number;
  isToday: boolean;
  isFuture: boolean;
}

const WEEKDAYS: [string, string][] = [
  ["Mon", "Monday"],
  ["Tue", "Tuesday"],
  ["Wed", "Wednesday"],
  ["Thu", "Thursday"],
  ["Fri", "Friday"],
  ["Sat", "Saturday"],
  ["Sun", "Sunday"],
];

export function buildWeekdayBars(counts: DailyCounts, now: Date): WeekdayBar[] {
  const todayKey = toDateKey(now);
  const monday = startOfWeek(now);
  return WEEKDAYS.map(([label, fullLabel], index) => {
    const dateKey = toDateKey(addDays(monday, index));
    const isFuture = dateKey > todayKey;
    return { dateKey, label, fullLabel, count: isFuture ? 0 : counts.get(dateKey) ?? 0, isToday: dateKey === todayKey, isFuture };
  });
}

export function countByHour(tasks: Task[], now: Date): number[] {
  const todayKey = toDateKey(now);
  const hours = new Array<number>(24).fill(0);
  for (const task of tasks) {
    const done = completionDate(task);
    if (done && toDateKey(done) === todayKey) hours[done.getHours()] += 1;
  }
  return hours;
}

export function summarizeCells(weeks: GridWeek[]): { total: number; activeDays: number } {
  let total = 0;
  let activeDays = 0;
  for (const week of weeks) {
    for (const cell of week) {
      if (!cell || cell.count === 0) continue;
      total += cell.count;
      activeDays += 1;
    }
  }
  return { total, activeDays };
}

// Where the year grid should start scrolled so the current week sits near the
// right edge (one spare column), clamped to the grid's scrollable width.
export function yearScrollOffset(weeks: GridWeek[], columnPitch: number, viewportWidth: number): number {
  const currentWeek = weeks.findIndex((week) => week.some((cell) => cell?.isToday));
  if (currentWeek === -1) return 0;
  const maxOffset = Math.max(0, weeks.length * columnPitch - viewportWidth);
  return Math.min(maxOffset, Math.max(0, (currentWeek + 2) * columnPitch - viewportWidth));
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest src/utils/contributionHelpers`
Expected: PASS — grids 10 tests, counts 6 tests.

- [ ] **Step 5: Commit**

```bash
git add src/utils/contributionHelpers.ts src/utils/contributionHelpers.grids.test.ts
git commit -m "feat: lay out contribution grids and weekday/hourly totals"
```

---

### Task 4: Period Comparisons

**Files:**
- Create: `src/utils/statsHelpers.ts`
- Test: `src/utils/statsHelpers.periods.test.ts`

**Interfaces:**
- Consumes: `DailyCounts`, `completionDate` (Task 2); `addDays`, `startOfWeek` (Task 1); `toDateKey` (existing).
- Produces: `StatPeriod = "day" | "week" | "month"`; `countInCurrentPeriod(counts, period, now): number` (all of the current period up to and including today); `previousComparableRange(period, now): { start: Date; end: Date }`; `countCompletedBetween(tasks, start, end): number` (inclusive); `Change = { kind: "up" | "down" | "same"; percent: number } | { kind: "new" } | { kind: "none" }`; `compareCounts(current, previous): Change`; `PeriodStat { count: number; change: Change }`; `periodStat(tasks, counts, period, now): PeriodStat`; `describeChange(change, period): string | null`. Tasks 9, 12, 13 consume these.

- [ ] **Step 1: Write the failing test**

Create `src/utils/statsHelpers.periods.test.ts`:
```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/utils/statsHelpers.periods`
Expected: FAIL with "Cannot find module './statsHelpers'"

- [ ] **Step 3: Write the implementation**

Create `src/utils/statsHelpers.ts`:
```ts
import type { Task } from "../types/task";
import { completionDate, type DailyCounts } from "./contributionHelpers";
import { addDays, startOfWeek, toDateKey } from "./dateHelpers";

export type StatPeriod = "day" | "week" | "month";

function periodStartKey(period: StatPeriod, now: Date): string {
  if (period === "day") return toDateKey(now);
  if (period === "week") return toDateKey(startOfWeek(now));
  return toDateKey(new Date(now.getFullYear(), now.getMonth(), 1));
}

// The whole current period up to and including today — by date, not by clock,
// so a task ticked a moment ago counts even if `now` is up to a minute old.
export function countInCurrentPeriod(counts: DailyCounts, period: StatPeriod, now: Date): number {
  const fromKey = periodStartKey(period, now);
  const todayKey = toDateKey(now);
  let total = 0;
  for (const [key, count] of counts) {
    if (key >= fromKey && key <= todayKey) total += count;
  }
  return total;
}

function sameTimeOn(year: number, month: number, day: number, now: Date): Date {
  return new Date(year, month, day, now.getHours(), now.getMinutes(), now.getSeconds(), now.getMilliseconds());
}

// The start of the previous period and the same point inside it (§7.1).
export function previousComparableRange(period: StatPeriod, now: Date): { start: Date; end: Date } {
  const year = now.getFullYear();
  const month = now.getMonth();
  const day = now.getDate();
  if (period === "day") {
    return { start: new Date(year, month, day - 1), end: sameTimeOn(year, month, day - 1, now) };
  }
  if (period === "week") {
    return { start: addDays(startOfWeek(now), -7), end: sameTimeOn(year, month, day - 7, now) };
  }
  const lastDayOfPreviousMonth = new Date(year, month, 0).getDate();
  return {
    start: new Date(year, month - 1, 1),
    end: sameTimeOn(year, month - 1, Math.min(day, lastDayOfPreviousMonth), now),
  };
}

export function countCompletedBetween(tasks: Task[], start: Date, end: Date): number {
  const from = start.getTime();
  const to = end.getTime();
  return tasks.filter((task) => {
    const done = completionDate(task);
    return done !== null && done.getTime() >= from && done.getTime() <= to;
  }).length;
}

export type Change = { kind: "up" | "down" | "same"; percent: number } | { kind: "new" } | { kind: "none" };

export function compareCounts(current: number, previous: number): Change {
  if (previous === 0) return current > 0 ? { kind: "new" } : { kind: "none" };
  const percent = Math.round(((current - previous) / previous) * 100);
  if (percent > 0) return { kind: "up", percent };
  if (percent < 0) return { kind: "down", percent: -percent };
  return { kind: "same", percent: 0 };
}

export interface PeriodStat {
  count: number;
  change: Change;
}

export function periodStat(tasks: Task[], counts: DailyCounts, period: StatPeriod, now: Date): PeriodStat {
  const count = countInCurrentPeriod(counts, period, now);
  const { start, end } = previousComparableRange(period, now);
  return { count, change: compareCounts(count, countCompletedBetween(tasks, start, end)) };
}

const PREVIOUS_PERIOD: Record<StatPeriod, string> = { day: "yesterday", week: "last week", month: "last month" };

export function describeChange(change: Change, period: StatPeriod): string | null {
  const previous = PREVIOUS_PERIOD[period];
  switch (change.kind) {
    case "up":
      return `up ${change.percent}% from ${previous}`;
    case "down":
      return `down ${change.percent}% from ${previous}`;
    case "same":
      return `same as ${previous}`;
    case "new":
      return `none ${previous}`;
    case "none":
      return null;
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/utils/statsHelpers.periods`
Expected: PASS, 9 tests.

- [ ] **Step 5: Commit**

```bash
git add src/utils/statsHelpers.ts src/utils/statsHelpers.periods.test.ts
git commit -m "feat: compare stat periods with the same point in the previous one"
```

---

### Task 5: Project Breakdown and Summaries

**Files:**
- Modify: `src/utils/statsHelpers.ts` (append)
- Test: `src/utils/statsHelpers.summary.test.ts`

**Interfaces:**
- Consumes: `DailyCounts`, `completionDate` (Task 2); `toDateKey`, `daysFromToday` (existing).
- Produces: `ProjectCount { project: Project; count: number }`, `projectBreakdown(tasks, projects, now): ProjectCount[]`; `BestDay { dateKey: string; count: number }`; `MonthSummary { total; averagePerDay: number; bestDay: BestDay | null }`, `monthSummary(counts, now)`; `AllTimeSummary { total; averagePerDay: number | null; bestDay: BestDay | null; completionRate: number | null }`, `allTimeSummary(tasks, counts, now)`. Tasks 12 and 13 consume these.

- [ ] **Step 1: Write the failing test**

Create `src/utils/statsHelpers.summary.test.ts`:
```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/utils/statsHelpers.summary`
Expected: FAIL — "projectBreakdown is not a function" (and the two summaries).

- [ ] **Step 3: Write the implementation**

In `src/utils/statsHelpers.ts`, add `import type { Project } from "../types/project";` and change the dateHelpers import to `import { addDays, daysFromToday, startOfWeek, toDateKey } from "./dateHelpers";`, then append:
```ts
export interface ProjectCount {
  project: Project;
  count: number;
}

export function projectBreakdown(tasks: Task[], projects: Project[], now: Date): ProjectCount[] {
  const monthPrefix = toDateKey(now).slice(0, 7);
  const counts = new Map<string, number>();
  for (const task of tasks) {
    const done = completionDate(task);
    if (done && toDateKey(done).startsWith(monthPrefix)) {
      counts.set(task.projectId, (counts.get(task.projectId) ?? 0) + 1);
    }
  }
  return projects
    .map((project, index) => ({ project, count: counts.get(project.id) ?? 0, index }))
    .sort((a, b) => b.count - a.count || a.index - b.index)
    .map(({ project, count }) => ({ project, count }));
}

export interface BestDay {
  dateKey: string;
  count: number;
}

function bestDayOf(entries: Iterable<[string, number]>): BestDay | null {
  let best: BestDay | null = null;
  for (const [dateKey, count] of entries) {
    if (count <= 0) continue;
    // On a tie the most recent day wins (§7.2).
    if (!best || count > best.count || (count === best.count && dateKey > best.dateKey)) best = { dateKey, count };
  }
  return best;
}

function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export interface MonthSummary {
  total: number;
  averagePerDay: number;
  bestDay: BestDay | null;
}

export function monthSummary(counts: DailyCounts, now: Date): MonthSummary {
  const todayKey = toDateKey(now);
  const monthPrefix = todayKey.slice(0, 7);
  const entries = [...counts].filter(([key]) => key.startsWith(monthPrefix) && key <= todayKey);
  const total = entries.reduce((sum, [, count]) => sum + count, 0);
  return { total, averagePerDay: roundToOneDecimal(total / now.getDate()), bestDay: bestDayOf(entries) };
}

export interface AllTimeSummary {
  total: number;
  averagePerDay: number | null;
  bestDay: BestDay | null;
  completionRate: number | null;
}

export function allTimeSummary(tasks: Task[], counts: DailyCounts, now: Date): AllTimeSummary {
  let total = 0;
  let firstKey: string | null = null;
  for (const [key, count] of counts) {
    total += count;
    if (firstKey === null || key < firstKey) firstKey = key;
  }
  // Days from the first completion through today, counting both ends.
  const days = firstKey === null ? 0 : Math.max(1, 1 - daysFromToday(firstKey, now));
  const completed = tasks.filter((task) => task.completed).length;
  return {
    total,
    averagePerDay: firstKey === null ? null : roundToOneDecimal(total / days),
    bestDay: bestDayOf(counts),
    completionRate: tasks.length === 0 ? null : Math.round((completed / tasks.length) * 100),
  };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest src/utils/statsHelpers`
Expected: PASS — summary 5 tests, periods 9 tests.

- [ ] **Step 5: Commit**

```bash
git add src/utils/statsHelpers.ts src/utils/statsHelpers.summary.test.ts
git commit -m "feat: add per-project, monthly and all-time stats"
```

---

### Task 6: Streaks

**Files:**
- Create: `src/utils/streakHelpers.ts`
- Test: `src/utils/streakHelpers.test.ts`

**Interfaces:**
- Consumes: `DailyCounts` (Task 2); `addDays` (Task 1); `dateFromKeys`, `toDateKey` (existing).
- Produces: `StreakRun { length: number; start: string; end: string }`; `StreakInfo { current: number; completedToday: boolean; longest: StreakRun | null }`; `computeStreaks(counts, now): StreakInfo`; `StripDay { dateKey; active; isToday }`; `recentDays(counts, now, days = 14): StripDay[]` (oldest first, ending today). Task 11 consumes these.

- [ ] **Step 1: Write the failing test**

Create `src/utils/streakHelpers.test.ts`:
```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/utils/streakHelpers`
Expected: FAIL with "Cannot find module './streakHelpers'"

- [ ] **Step 3: Write the implementation**

Create `src/utils/streakHelpers.ts`:
```ts
import type { DailyCounts } from "./contributionHelpers";
import { addDays, dateFromKeys, toDateKey } from "./dateHelpers";

export interface StreakRun {
  length: number;
  start: string;
  end: string;
}

export interface StreakInfo {
  current: number;
  completedToday: boolean;
  longest: StreakRun | null;
}

function isActive(counts: DailyCounts, dateKey: string): boolean {
  return (counts.get(dateKey) ?? 0) > 0;
}

export function computeStreaks(counts: DailyCounts, now: Date): StreakInfo {
  const completedToday = isActive(counts, toDateKey(now));
  // Today isn't over yet, so a streak that reached yesterday still counts (§7.3).
  let cursor = completedToday ? now : addDays(now, -1);
  let current = 0;
  while (isActive(counts, toDateKey(cursor))) {
    current += 1;
    cursor = addDays(cursor, -1);
  }

  const activeKeys = [...counts.keys()].filter((key) => isActive(counts, key)).sort();
  let longest: StreakRun | null = null;
  let runStart = "";
  let runLength = 0;
  let previous: string | null = null;
  for (const key of activeKeys) {
    const continues = previous !== null && toDateKey(addDays(dateFromKeys(previous), 1)) === key;
    runStart = continues ? runStart : key;
    runLength = continues ? runLength + 1 : 1;
    previous = key;
    // `>=` lets a later run of the same length win (§7.3).
    if (!longest || runLength >= longest.length) longest = { length: runLength, start: runStart, end: key };
  }

  return { current, completedToday, longest };
}

export interface StripDay {
  dateKey: string;
  active: boolean;
  isToday: boolean;
}

export function recentDays(counts: DailyCounts, now: Date, days = 14): StripDay[] {
  return Array.from({ length: days }, (_, index) => {
    const dateKey = toDateKey(addDays(now, index - (days - 1)));
    return { dateKey, active: isActive(counts, dateKey), isToday: index === days - 1 };
  });
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/utils/streakHelpers`
Expected: PASS, 7 tests.

- [ ] **Step 5: Commit**

```bash
git add src/utils/streakHelpers.ts src/utils/streakHelpers.test.ts
git commit -m "feat: compute current and longest streaks"
```

---

### Task 7: `useContributionData`

**Files:**
- Create: `src/hooks/useContributionData.ts`
- Test: `src/hooks/useContributionData.test.tsx`

**Interfaces:**
- Consumes: `useTasks`, `useNow` (existing), `buildDailyCounts` (Task 2).
- Produces: `useContributionData(): { counts: DailyCounts; now: Date }` — `counts` is recomputed only when the task list changes. Task 14 consumes it.

- [ ] **Step 1: Write the failing test**

Create `src/hooks/useContributionData.test.tsx`:
```tsx
import { act, renderHook, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { TasksProvider } from "../context/TasksContext";
import { useContributionData } from "./useContributionData";
import { useTasks } from "./useTasks";

function useBoth() {
  return { data: useContributionData(), tasks: useTasks() };
}

describe("useContributionData", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("counts stored completions by local day and drops a task the moment it is unticked", async () => {
    await AsyncStorage.setItem(
      "tasks",
      JSON.stringify([
        {
          id: "t1",
          title: "Essay",
          completed: true,
          priority: "medium",
          projectId: "kuliah",
          createdAt: "2026-09-20T01:00:00.000Z",
          completedAt: new Date(2026, 8, 28, 9, 0).toISOString(),
        },
      ])
    );
    const { result } = await renderHook(() => useBoth(), { wrapper: TasksProvider });
    await waitFor(() => expect(result.current.data.counts.get("2026-09-28")).toBe(1));
    expect(result.current.data.now).toBeInstanceOf(Date);

    await act(async () => {
      result.current.tasks.toggleComplete("t1");
    });

    expect(result.current.data.counts.get("2026-09-28")).toBeUndefined();
  });

  it("keeps the same counts while the tasks are unchanged", async () => {
    const { result, rerender } = await renderHook(() => useBoth(), { wrapper: TasksProvider });
    await waitFor(() => expect(result.current.tasks.isLoaded).toBe(true));
    const first = result.current.data.counts;

    await rerender(undefined);

    expect(result.current.data.counts).toBe(first);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/hooks/useContributionData`
Expected: FAIL with "Cannot find module './useContributionData'"

- [ ] **Step 3: Write the implementation**

Create `src/hooks/useContributionData.ts`:
```ts
import { useMemo } from "react";
import { buildDailyCounts, type DailyCounts } from "../utils/contributionHelpers";
import { useNow } from "./useNow";
import { useTasks } from "./useTasks";

export function useContributionData(): { counts: DailyCounts; now: Date } {
  const { tasks } = useTasks();
  const now = useNow();
  const counts = useMemo(() => buildDailyCounts(tasks), [tasks]);
  return { counts, now };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/hooks/useContributionData`
Expected: PASS, 2 tests.

- [ ] **Step 5: Commit**

```bash
git add src/hooks/useContributionData.ts src/hooks/useContributionData.test.tsx
git commit -m "feat: add useContributionData"
```

---

### Task 8: Contribution Grid, Caption and Legend

**Files:**
- Modify: `src/theme/colors.ts` (add `contributionColors`)
- Create: `src/components/stats/ContributionGrid.tsx` (exports `ContributionGrid`, `ContributionLegend`, `GRID_COLUMN_PITCH`)
- Create: `src/components/stats/CellCaption.tsx`
- Test: `src/components/stats/ContributionGrid.test.tsx`

**Interfaces:**
- Consumes: `GridWeek`, `GridCell`, `describeDay` (Tasks 2–3).
- Produces: `contributionColors: Record<ThemeMode, { cells: readonly string[]; text: readonly string[] }>` (index = intensity level); `ContributionGrid({ weeks: GridWeek[]; selectedKey: string | null; onSelect(dateKey: string); monthLabels?: { weekIndex: number; label: string }[]; testID: string })` — squares `${testID}-${dateKey}`; `ContributionLegend()` (testID `contribution-legend`); `GRID_COLUMN_PITCH = 17`; `CellCaption({ dateKey: string | null; count: number })` (testID `cell-caption`). Tasks 10, 12, 13 consume these.

- [ ] **Step 1: Write the failing test**

Create `src/components/stats/ContributionGrid.test.tsx`:
```tsx
import { StyleSheet } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { contributionColors } from "../../theme/colors";
import { buildRecentWeeks, buildYearWeeks, monthLabelsForWeeks } from "../../utils/contributionHelpers";
import { CellCaption } from "./CellCaption";
import { ContributionGrid, ContributionLegend } from "./ContributionGrid";

const now = new Date(2026, 8, 30, 14, 0);
const counts = new Map([
  ["2026-09-28", 5],
  ["2026-09-29", 1],
]);

function background(testID: string) {
  return StyleSheet.flatten(screen.getByTestId(testID).props.style).backgroundColor;
}

describe("ContributionGrid", () => {
  it("shades each day by how many tasks were completed, leaving out days not drawn", async () => {
    await render(<ContributionGrid weeks={buildRecentWeeks(counts, now)} selectedKey={null} onSelect={jest.fn()} testID="grid" />);
    expect(background("grid-2026-09-28")).toBe(contributionColors.light.cells[3]);
    expect(background("grid-2026-09-29")).toBe(contributionColors.light.cells[1]);
    expect(background("grid-2026-09-30")).toBe(contributionColors.light.cells[0]);
    expect(screen.queryByTestId("grid-2026-10-01")).toBeNull();
  });

  it("labels each day for screen readers, marks the chosen one and reports taps", async () => {
    const onSelect = jest.fn();
    await render(
      <ContributionGrid weeks={buildRecentWeeks(counts, now)} selectedKey="2026-09-28" onSelect={onSelect} testID="grid" />
    );
    const monday = screen.getByTestId("grid-2026-09-28");
    expect(monday.props.accessibilityLabel).toBe("September 28, 2026, 5 tasks completed");
    expect(monday.props.accessibilityState).toMatchObject({ selected: true });

    await fireEvent.press(screen.getByTestId("grid-2026-09-29"));

    expect(onSelect).toHaveBeenCalledWith("2026-09-29");
  });

  it("draws future days in a year grid without letting them be picked", async () => {
    const onSelect = jest.fn();
    await render(<ContributionGrid weeks={buildYearWeeks(counts, 2026, now)} selectedKey={null} onSelect={onSelect} testID="grid" />);
    const tomorrow = screen.getByTestId("grid-2026-10-01");
    expect(tomorrow.props.accessibilityRole).toBeUndefined();

    await fireEvent.press(tomorrow);

    expect(onSelect).not.toHaveBeenCalled();
  });

  it("shows month labels above a year grid", async () => {
    const weeks = buildYearWeeks(counts, 2026, now);
    await render(
      <ContributionGrid weeks={weeks} selectedKey={null} onSelect={jest.fn()} monthLabels={monthLabelsForWeeks(weeks)} testID="grid" />
    );
    expect(screen.getByText("Jan")).toBeTruthy();
    expect(screen.getByText("Dec")).toBeTruthy();
  });
});

describe("CellCaption", () => {
  it("hints to tap until a day is chosen, then describes that day", async () => {
    const { rerender } = await render(<CellCaption dateKey={null} count={0} />);
    expect(screen.getByText("Tap a square to see that day.")).toBeTruthy();

    await rerender(<CellCaption dateKey="2026-09-28" count={5} />);

    expect(screen.getByText("September 28, 2026 · 5 tasks completed")).toBeTruthy();
  });
});

describe("ContributionLegend", () => {
  it("explains the shades from less to more", async () => {
    await render(<ContributionLegend />);
    expect(screen.getByText("Less")).toBeTruthy();
    expect(screen.getByText("More")).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/components/stats/ContributionGrid`
Expected: FAIL — "Cannot find module './CellCaption'" (the grid module is missing too).

- [ ] **Step 3: Add the shades**

Append to `src/theme/colors.ts`:
```ts
// Contribution grid shades (§7.2), indexed by intensity level 0–4, plus the
// day-number color that stays readable (≥4.5:1) on each shade.
export const contributionColors: Record<ThemeMode, { cells: readonly string[]; text: readonly string[] }> = {
  light: {
    cells: ["#EEF0F3", "#DBEAFE", "#93C5FD", "#3B82F6", "#1D4ED8"],
    text: ["#18181B", "#18181B", "#18181B", "#18181B", "#FFFFFF"],
  },
  dark: {
    cells: ["#27272A", "#172554", "#1E3A8A", "#1D4ED8", "#2563EB"],
    text: ["#FAFAFA", "#FAFAFA", "#FAFAFA", "#FAFAFA", "#FAFAFA"],
  },
};
```

- [ ] **Step 4: Write the grid, legend and caption**

Create `src/components/stats/ContributionGrid.tsx`:
```tsx
import { Pressable, Text, View } from "react-native";
import { useColorScheme } from "nativewind";
import { colors, contributionColors } from "../../theme/colors";
import { describeDay, type GridCell, type GridWeek } from "../../utils/contributionHelpers";

// Dense data grid: squares are smaller than the 44pt touch target on purpose;
// each is still a labelled button and the chosen day is spelled out below it.
const CELL_SIZE = 14;
const CELL_GAP = 3;
export const GRID_COLUMN_PITCH = CELL_SIZE + CELL_GAP;
const ROW_LABELS = ["M", "", "W", "", "F", "", ""];

interface ContributionGridProps {
  weeks: GridWeek[];
  selectedKey: string | null;
  onSelect: (dateKey: string) => void;
  monthLabels?: { weekIndex: number; label: string }[];
  testID: string;
}

export function ContributionGrid({ weeks, selectedKey, onSelect, monthLabels, testID }: ContributionGridProps) {
  const { colorScheme } = useColorScheme();
  const scheme = colorScheme === "dark" ? "dark" : "light";
  const shades = contributionColors[scheme].cells;
  const outline = colors[scheme].textPrimary;

  return (
    <View testID={testID}>
      {monthLabels ? (
        <View className="ml-5 h-4" style={{ width: weeks.length * GRID_COLUMN_PITCH }}>
          {monthLabels.map(({ weekIndex, label }) => (
            <Text
              key={label}
              className="absolute text-[10px] text-text-secondary dark:text-text-secondary-dark"
              style={{ left: weekIndex * GRID_COLUMN_PITCH }}
            >
              {label}
            </Text>
          ))}
        </View>
      ) : null}
      <View className="flex-row">
        <View className="mr-1 w-4" style={{ gap: CELL_GAP }}>
          {ROW_LABELS.map((label, index) => (
            <Text
              key={index}
              className="text-[10px] text-text-secondary dark:text-text-secondary-dark"
              style={{ height: CELL_SIZE, lineHeight: CELL_SIZE }}
            >
              {label}
            </Text>
          ))}
        </View>
        <View className="flex-row" style={{ gap: CELL_GAP }}>
          {weeks.map((week, weekIndex) => (
            <View key={weekIndex} style={{ gap: CELL_GAP }}>
              {week.map((cell, dayIndex) =>
                cell ? (
                  <GridSquare
                    key={cell.dateKey}
                    cell={cell}
                    color={shades[cell.level]}
                    outline={outline}
                    selected={cell.dateKey === selectedKey}
                    onSelect={onSelect}
                    testID={`${testID}-${cell.dateKey}`}
                  />
                ) : (
                  <View key={`empty-${dayIndex}`} style={{ width: CELL_SIZE, height: CELL_SIZE }} />
                )
              )}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

interface GridSquareProps {
  cell: GridCell;
  color: string;
  outline: string;
  selected: boolean;
  onSelect: (dateKey: string) => void;
  testID: string;
}

function GridSquare({ cell, color, outline, selected, onSelect, testID }: GridSquareProps) {
  const style = { width: CELL_SIZE, height: CELL_SIZE, borderRadius: 3, backgroundColor: color };
  // Days that haven't happened yet are drawn but can't be picked.
  if (cell.isFuture) return <View style={style} testID={testID} />;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={describeDay(cell.dateKey, cell.count, ", ")}
      accessibilityState={{ selected }}
      onPress={() => onSelect(cell.dateKey)}
      style={selected ? [style, { borderWidth: 2, borderColor: outline }] : style}
      testID={testID}
    />
  );
}

export function ContributionLegend() {
  const { colorScheme } = useColorScheme();
  const shades = contributionColors[colorScheme === "dark" ? "dark" : "light"].cells;
  return (
    <View
      accessible
      accessibilityLabel="Squares go from fewer to more tasks completed"
      className="flex-row items-center gap-1"
      testID="contribution-legend"
    >
      <Text className="mr-1 text-[10px] text-text-secondary dark:text-text-secondary-dark">Less</Text>
      {shades.map((shade) => (
        <View key={shade} style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: shade }} />
      ))}
      <Text className="ml-1 text-[10px] text-text-secondary dark:text-text-secondary-dark">More</Text>
    </View>
  );
}
```

Create `src/components/stats/CellCaption.tsx`:
```tsx
import { Text } from "react-native";
import { describeDay } from "../../utils/contributionHelpers";

export function CellCaption({ dateKey, count }: { dateKey: string | null; count: number }) {
  return (
    <Text
      accessibilityLiveRegion="polite"
      className="mt-2 text-sm text-text-secondary dark:text-text-secondary-dark"
      testID="cell-caption"
    >
      {dateKey ? describeDay(dateKey, count) : "Tap a square to see that day."}
    </Text>
  );
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx jest src/components/stats/ContributionGrid`
Expected: PASS, 6 tests.

- [ ] **Step 6: Commit**

```bash
git add src/theme/colors.ts src/components/stats/ContributionGrid.tsx src/components/stats/CellCaption.tsx src/components/stats/ContributionGrid.test.tsx
git commit -m "feat: add the contribution grid, day caption and legend"
```

---

### Task 9: Stat Cards and Project Bars

**Files:**
- Create: `src/components/stats/ChangeBadge.tsx`, `src/components/stats/StatCard.tsx`, `src/components/stats/ProjectBars.tsx`
- Test: `src/components/stats/StatCard.test.tsx`, `src/components/stats/ProjectBars.test.tsx`

**Interfaces:**
- Consumes: `Change`, `PeriodStat`, `StatPeriod`, `describeChange`, `ProjectCount` (Tasks 4–5); `countLabel` (Task 2); `ProjectIcon` (existing).
- Produces: `ChangeBadge({ change: Change; testID?: string })` (renders nothing for `none`); `StatCard({ label: string; period: StatPeriod; stat: PeriodStat; testID: string })` — one accessible element; `ProjectBars({ rows: ProjectCount[]; testID?: string })` — rows `${testID}-${projectId}`, fills `${testID}-${projectId}-fill` (default testID `"project-bars"`). Task 12 consumes these.

- [ ] **Step 1: Write the failing tests**

Create `src/components/stats/StatCard.test.tsx`:
```tsx
import { render, screen } from "@testing-library/react-native";
import { ChangeBadge } from "./ChangeBadge";
import { StatCard } from "./StatCard";

describe("ChangeBadge", () => {
  it("shows the direction and size of a change", async () => {
    const { rerender } = await render(<ChangeBadge change={{ kind: "up", percent: 33 }} />);
    expect(screen.getByText("↑ +33%")).toBeTruthy();
    await rerender(<ChangeBadge change={{ kind: "down", percent: 20 }} />);
    expect(screen.getByText("↓ −20%")).toBeTruthy();
    await rerender(<ChangeBadge change={{ kind: "same", percent: 0 }} />);
    expect(screen.getByText("0%")).toBeTruthy();
    await rerender(<ChangeBadge change={{ kind: "new" }} />);
    expect(screen.getByText("New")).toBeTruthy();
  });

  it("shows nothing when there is nothing to compare", async () => {
    const result = await render(<ChangeBadge change={{ kind: "none" }} />);
    expect(result.toJSON()).toBeNull();
  });
});

describe("StatCard", () => {
  it("shows the count and reads the whole card as one sentence", async () => {
    await render(
      <StatCard label="This Week" period="week" stat={{ count: 12, change: { kind: "up", percent: 33 } }} testID="card" />
    );
    expect(screen.getByText("12")).toBeTruthy();
    expect(screen.getByTestId("card").props.accessibilityLabel).toBe("This Week, 12 completed, up 33% from last week");
  });

  it("leaves the change out of the sentence when there is none", async () => {
    await render(<StatCard label="Today" period="day" stat={{ count: 0, change: { kind: "none" } }} testID="card" />);
    expect(screen.getByTestId("card").props.accessibilityLabel).toBe("Today, 0 completed");
  });
});
```

Create `src/components/stats/ProjectBars.test.tsx`:
```tsx
import { StyleSheet } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { defaultProjects } from "../../data/seedData";
import { ProjectBars } from "./ProjectBars";

const rows = [
  { project: defaultProjects[0], count: 12 }, // Personal
  { project: defaultProjects[1], count: 6 }, // Coding
  { project: defaultProjects[3], count: 0 }, // Kerja
];

function fill(projectId: string) {
  return StyleSheet.flatten(screen.getByTestId(`project-bars-${projectId}-fill`).props.style);
}

describe("ProjectBars", () => {
  it("draws each project's bar in its color, relative to the busiest project", async () => {
    await render(<ProjectBars rows={rows} />);
    expect(fill("personal")).toMatchObject({ width: "100%", backgroundColor: "#22C55E" });
    expect(fill("coding")).toMatchObject({ width: "50%", backgroundColor: "#3B82F6" });
    expect(fill("kerja").width).toBe("0%");
  });

  it("labels each row with its project and count", async () => {
    await render(<ProjectBars rows={rows} />);
    expect(screen.getByTestId("project-bars-coding").props.accessibilityLabel).toBe("Coding, 6 tasks completed");
    expect(screen.getByTestId("project-bars-kerja").props.accessibilityLabel).toBe("Kerja, No tasks completed");
    expect(screen.getByText("12")).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/components/stats/StatCard src/components/stats/ProjectBars`
Expected: FAIL with "Cannot find module './ChangeBadge'" and "Cannot find module './ProjectBars'"

- [ ] **Step 3: Write the implementations**

Create `src/components/stats/ChangeBadge.tsx`:
```tsx
import { Text } from "react-native";
import type { Change } from "../../utils/statsHelpers";

export function ChangeBadge({ change, testID }: { change: Change; testID?: string }) {
  if (change.kind === "none") return null;
  if (change.kind === "new") {
    return (
      <Text className="text-xs font-medium text-accent dark:text-accent-dark" testID={testID}>
        New
      </Text>
    );
  }
  if (change.kind === "same") {
    return (
      <Text className="text-xs font-medium text-text-secondary dark:text-text-secondary-dark" testID={testID}>
        0%
      </Text>
    );
  }
  const up = change.kind === "up";
  return (
    <Text
      className={
        up
          ? "text-xs font-medium text-green-700 dark:text-green-400"
          : "text-xs font-medium text-red-600 dark:text-red-400"
      }
      testID={testID}
    >
      {up ? `↑ +${change.percent}%` : `↓ −${change.percent}%`}
    </Text>
  );
}
```

Create `src/components/stats/StatCard.tsx`:
```tsx
import { Text, View } from "react-native";
import { describeChange, type PeriodStat, type StatPeriod } from "../../utils/statsHelpers";
import { ChangeBadge } from "./ChangeBadge";

interface StatCardProps {
  label: string;
  period: StatPeriod;
  stat: PeriodStat;
  testID: string;
}

export function StatCard({ label, period, stat, testID }: StatCardProps) {
  const spoken = [label, `${stat.count} completed`, describeChange(stat.change, period)].filter(Boolean).join(", ");
  return (
    <View
      accessible
      accessibilityLabel={spoken}
      className="flex-1 rounded-lg border border-border bg-surface p-3 dark:border-border-dark dark:bg-surface-dark"
      testID={testID}
    >
      <Text className="text-xs text-text-secondary dark:text-text-secondary-dark">{label}</Text>
      <Text className="mt-1 text-2xl font-semibold text-text-primary dark:text-text-primary-dark">{stat.count}</Text>
      <Text className="text-xs text-text-secondary dark:text-text-secondary-dark">completed</Text>
      <View className="mt-1 min-h-4">
        <ChangeBadge change={stat.change} testID={`${testID}-change`} />
      </View>
    </View>
  );
}
```

Create `src/components/stats/ProjectBars.tsx`:
```tsx
import { Text, View } from "react-native";
import { countLabel } from "../../utils/contributionHelpers";
import type { ProjectCount } from "../../utils/statsHelpers";
import { ProjectIcon } from "../projects/ProjectIcon";

export function ProjectBars({ rows, testID = "project-bars" }: { rows: ProjectCount[]; testID?: string }) {
  const max = Math.max(1, ...rows.map((row) => row.count));
  return (
    <View className="gap-3" testID={testID}>
      {rows.map(({ project, count }) => (
        <View
          key={project.id}
          accessible
          accessibilityLabel={`${project.name}, ${countLabel(count)}`}
          className="flex-row items-center gap-3"
          testID={`${testID}-${project.id}`}
        >
          <ProjectIcon icon={project.icon} color={project.color} />
          <Text numberOfLines={1} className="w-20 text-sm text-text-primary dark:text-text-primary-dark">
            {project.name}
          </Text>
          <View className="h-2 flex-1 rounded-sm bg-border dark:bg-border-dark">
            <View
              className="h-2 rounded-sm"
              style={{ width: `${(count / max) * 100}%`, backgroundColor: project.color }}
              testID={`${testID}-${project.id}-fill`}
            />
          </View>
          <Text className="w-6 text-right text-sm text-text-secondary dark:text-text-secondary-dark">{count}</Text>
        </View>
      ))}
    </View>
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest src/components/stats/StatCard src/components/stats/ProjectBars`
Expected: PASS — StatCard 4, ProjectBars 2.

- [ ] **Step 5: Commit**

```bash
git add src/components/stats/ChangeBadge.tsx src/components/stats/StatCard.tsx src/components/stats/ProjectBars.tsx src/components/stats/StatCard.test.tsx src/components/stats/ProjectBars.test.tsx
git commit -m "feat: add stat cards with change badges and project bars"
```

---

### Task 10: Week Bars, Hour Bars, Month Calendar and Summary Grid

**Files:**
- Create: `src/components/stats/WeekBars.tsx`, `src/components/stats/HourBars.tsx`, `src/components/stats/MonthCalendar.tsx`, `src/components/stats/SummaryGrid.tsx`
- Test: `src/components/stats/WeekBars.test.tsx`, `src/components/stats/MonthCalendar.test.tsx`

**Interfaces:**
- Consumes: `WeekdayBar`, `GridWeek`, `countLabel`, `describeDay` (Tasks 2–3); `contributionColors` (Task 8).
- Produces: `WeekBars({ days: WeekdayBar[] })` — rows `week-bar-${label}`, fills `week-bar-${label}-fill`; `HourBars({ hours: number[]; currentHour: number })` — bars `hour-bar-${hour}`; `MonthCalendar({ weeks: GridWeek[]; selectedKey: string | null; onSelect(dateKey: string) })` — days `month-day-${dateKey}`; `SummaryItem { label; value; detail?; testID }`, `SummaryGrid({ items: SummaryItem[]; columns?: 2 | 3 })`. Task 13 consumes these.

- [ ] **Step 1: Write the failing tests**

Create `src/components/stats/WeekBars.test.tsx`:
```tsx
import { StyleSheet } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { buildWeekdayBars } from "../../utils/contributionHelpers";
import { HourBars } from "./HourBars";
import { SummaryGrid } from "./SummaryGrid";
import { WeekBars } from "./WeekBars";

describe("WeekBars", () => {
  it("draws a bar per weekday relative to the busiest day, with days to come left empty", async () => {
    const days = buildWeekdayBars(
      new Map([
        ["2026-09-28", 4],
        ["2026-09-29", 2],
      ]),
      new Date(2026, 8, 30, 14, 0)
    );
    await render(<WeekBars days={days} />);

    const width = (label: string) => StyleSheet.flatten(screen.getByTestId(`week-bar-${label}-fill`).props.style).width;
    expect([width("Mon"), width("Tue"), width("Wed"), width("Thu")]).toEqual(["100%", "50%", "0%", "0%"]);
    expect(screen.getByTestId("week-bar-Mon").props.accessibilityLabel).toBe("Monday, 4 tasks completed");
    expect(screen.getByTestId("week-bar-Thu").props.accessibilityLabel).toBe("Thursday, upcoming");
  });
});

describe("HourBars", () => {
  it("draws 24 hourly bars, labels them and dims the hours still to come", async () => {
    const hours = Array.from({ length: 24 }, (_, hour) => (hour === 9 ? 2 : 0));
    await render(<HourBars hours={hours} currentHour={14} />);

    expect(screen.getAllByTestId(/^hour-bar-\d+$/)).toHaveLength(24);
    expect(screen.getByTestId("hour-bar-9").props.accessibilityLabel).toBe("09:00, 2 tasks completed");
    expect(screen.getByTestId("hour-bar-15").props.className).toContain("opacity-40");
    expect(screen.getByTestId("hour-bar-14").props.className).not.toContain("opacity-40");
    expect(screen.getByText("18")).toBeTruthy();
  });
});

describe("SummaryGrid", () => {
  it("shows each figure with its label and reads them out together", async () => {
    await render(
      <SummaryGrid
        items={[
          { label: "Total Completed", value: "42", testID: "total" },
          { label: "Best Day", value: "5", detail: "Sep 14", testID: "best" },
        ]}
      />
    );
    expect(screen.getByText("42")).toBeTruthy();
    expect(screen.getByTestId("best").props.accessibilityLabel).toBe("Best Day, 5, Sep 14");
  });
});
```

Create `src/components/stats/MonthCalendar.test.tsx`:
```tsx
import { StyleSheet } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { contributionColors } from "../../theme/colors";
import { buildMonthCalendar } from "../../utils/contributionHelpers";
import { MonthCalendar } from "./MonthCalendar";

const weeks = buildMonthCalendar(
  new Map([
    ["2026-09-28", 6],
    ["2026-09-03", 1],
  ]),
  new Date(2026, 8, 30, 14, 0)
);

describe("MonthCalendar", () => {
  it("shows each day's number on its shade, in a color readable on it, and reports taps", async () => {
    const onSelect = jest.fn();
    await render(<MonthCalendar weeks={weeks} selectedKey={null} onSelect={onSelect} />);

    expect(StyleSheet.flatten(screen.getByTestId("month-day-2026-09-28").props.style).backgroundColor).toBe(
      contributionColors.light.cells[4]
    );
    expect(StyleSheet.flatten(screen.getByText("28").props.style).color).toBe(contributionColors.light.text[4]);

    await fireEvent.press(screen.getByTestId("month-day-2026-09-03"));

    expect(onSelect).toHaveBeenCalledWith("2026-09-03");
  });

  it("labels days for screen readers and leaves other months' days out", async () => {
    await render(<MonthCalendar weeks={weeks} selectedKey={null} onSelect={jest.fn()} />);
    expect(screen.getByTestId("month-day-2026-09-03").props.accessibilityLabel).toBe("September 3, 2026, 1 task completed");
    expect(screen.queryByTestId("month-day-2026-08-31")).toBeNull();
    expect(screen.getAllByText(/^\d+$/)).toHaveLength(30);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/components/stats/WeekBars src/components/stats/MonthCalendar`
Expected: FAIL with "Cannot find module './HourBars'" and "Cannot find module './MonthCalendar'"

- [ ] **Step 3: Write the implementations**

Create `src/components/stats/WeekBars.tsx`:
```tsx
import { Text, View } from "react-native";
import { countLabel, type WeekdayBar } from "../../utils/contributionHelpers";

export function WeekBars({ days }: { days: WeekdayBar[] }) {
  const max = Math.max(1, ...days.map((day) => day.count));
  return (
    <View className="gap-2" testID="week-bars">
      {days.map((day) => (
        <View
          key={day.dateKey}
          accessible
          accessibilityLabel={`${day.fullLabel}, ${day.isFuture ? "upcoming" : countLabel(day.count)}`}
          className="flex-row items-center gap-3"
          testID={`week-bar-${day.label}`}
        >
          <Text
            className={
              day.isToday
                ? "w-9 text-sm font-semibold text-text-primary dark:text-text-primary-dark"
                : "w-9 text-sm text-text-secondary dark:text-text-secondary-dark"
            }
          >
            {day.label}
          </Text>
          <View className="h-3 flex-1 rounded-sm bg-border dark:bg-border-dark">
            <View
              className="h-3 rounded-sm bg-accent dark:bg-accent-dark"
              style={{ width: `${(day.count / max) * 100}%` }}
              testID={`week-bar-${day.label}-fill`}
            />
          </View>
          <Text className="w-6 text-right text-sm text-text-secondary dark:text-text-secondary-dark">
            {day.isFuture ? "" : day.count}
          </Text>
        </View>
      ))}
    </View>
  );
}
```

Create `src/components/stats/HourBars.tsx`:
```tsx
import { Text, View } from "react-native";
import { useColorScheme } from "nativewind";
import { colors } from "../../theme/colors";
import { countLabel } from "../../utils/contributionHelpers";

const AXIS_LABELS = ["00", "06", "12", "18"];

export function HourBars({ hours, currentHour }: { hours: number[]; currentHour: number }) {
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  const max = Math.max(1, ...hours);
  return (
    <View testID="hour-bars">
      <View className="h-24 flex-row items-end" style={{ gap: 2 }}>
        {hours.map((count, hour) => (
          <View
            key={hour}
            accessible
            accessibilityLabel={`${String(hour).padStart(2, "0")}:00, ${countLabel(count)}`}
            className={`flex-1 rounded-sm ${hour > currentHour ? "opacity-40" : ""}`}
            style={{
              height: `${Math.max(4, (count / max) * 100)}%`,
              backgroundColor: count > 0 ? palette.accent : palette.border,
            }}
            testID={`hour-bar-${hour}`}
          />
        ))}
      </View>
      <View className="mt-1 flex-row">
        {AXIS_LABELS.map((label) => (
          <Text key={label} className="flex-1 text-[10px] text-text-secondary dark:text-text-secondary-dark">
            {label}
          </Text>
        ))}
      </View>
    </View>
  );
}
```

Create `src/components/stats/MonthCalendar.tsx`:
```tsx
import { Pressable, Text, View } from "react-native";
import { useColorScheme } from "nativewind";
import { colors, contributionColors } from "../../theme/colors";
import { describeDay, type GridWeek } from "../../utils/contributionHelpers";

const WEEKDAY_HEADERS = ["M", "T", "W", "T", "F", "S", "S"];

interface MonthCalendarProps {
  weeks: GridWeek[];
  selectedKey: string | null;
  onSelect: (dateKey: string) => void;
}

export function MonthCalendar({ weeks, selectedKey, onSelect }: MonthCalendarProps) {
  const { colorScheme } = useColorScheme();
  const scheme = colorScheme === "dark" ? "dark" : "light";
  const shades = contributionColors[scheme];
  const outline = colors[scheme].textPrimary;

  return (
    <View className="gap-1" testID="month-calendar">
      <View className="flex-row gap-1">
        {WEEKDAY_HEADERS.map((label, index) => (
          <Text key={index} className="flex-1 text-center text-xs text-text-secondary dark:text-text-secondary-dark">
            {label}
          </Text>
        ))}
      </View>
      {weeks.map((week, weekIndex) => (
        <View key={weekIndex} className="flex-row gap-1">
          {week.map((cell, dayIndex) => {
            if (!cell) return <View key={`empty-${dayIndex}`} className="min-h-11 flex-1" />;
            const day = Number(cell.dateKey.slice(8));
            const style = { backgroundColor: shades.cells[cell.level] };
            const number = (
              <Text className={`text-sm ${cell.isToday ? "font-semibold" : ""}`} style={{ color: shades.text[cell.level] }}>
                {day}
              </Text>
            );
            if (cell.isFuture) {
              return (
                <View
                  key={cell.dateKey}
                  className="min-h-11 flex-1 items-center justify-center rounded-sm opacity-50"
                  style={style}
                  testID={`month-day-${cell.dateKey}`}
                >
                  {number}
                </View>
              );
            }
            const selected = cell.dateKey === selectedKey;
            return (
              <Pressable
                key={cell.dateKey}
                accessibilityRole="button"
                accessibilityLabel={describeDay(cell.dateKey, cell.count, ", ")}
                accessibilityState={{ selected }}
                onPress={() => onSelect(cell.dateKey)}
                className="min-h-11 flex-1 items-center justify-center rounded-sm"
                style={selected ? [style, { borderWidth: 2, borderColor: outline }] : style}
                testID={`month-day-${cell.dateKey}`}
              >
                {number}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
```

Create `src/components/stats/SummaryGrid.tsx`:
```tsx
import { Text, View } from "react-native";

export interface SummaryItem {
  label: string;
  value: string;
  detail?: string;
  testID: string;
}

export function SummaryGrid({ items, columns = 2 }: { items: SummaryItem[]; columns?: 2 | 3 }) {
  return (
    <View className="flex-row flex-wrap">
      {items.map((item) => (
        <View
          key={item.label}
          accessible
          accessibilityLabel={[item.label, item.value, item.detail].filter(Boolean).join(", ")}
          className={`${columns === 3 ? "w-1/3" : "w-1/2"} py-2 pr-2`}
          testID={item.testID}
        >
          <Text className="text-xl font-semibold text-text-primary dark:text-text-primary-dark">{item.value}</Text>
          <Text className="text-xs text-text-secondary dark:text-text-secondary-dark">{item.label}</Text>
          {item.detail ? (
            <Text className="text-xs text-text-secondary dark:text-text-secondary-dark">{item.detail}</Text>
          ) : null}
        </View>
      ))}
    </View>
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest src/components/stats/WeekBars src/components/stats/MonthCalendar`
Expected: PASS — WeekBars file 3, MonthCalendar 2.

- [ ] **Step 5: Commit**

```bash
git add src/components/stats/WeekBars.tsx src/components/stats/HourBars.tsx src/components/stats/MonthCalendar.tsx src/components/stats/SummaryGrid.tsx src/components/stats/WeekBars.test.tsx src/components/stats/MonthCalendar.test.tsx
git commit -m "feat: add week bars, hour bars, month calendar and summary grid"
```

---

### Task 11: Streaks Panel

**Files:**
- Create: `src/components/stats/StatsCard.tsx` (the shared card frame)
- Create: `src/components/stats/StreakStrip.tsx`, `src/components/stats/StreaksPanel.tsx`
- Test: `src/components/stats/StreaksPanel.test.tsx`

**Interfaces:**
- Consumes: `computeStreaks`, `recentDays`, `StripDay` (Task 6); `formatMonthDay` (Task 1); `contributionColors` (Task 8); `DailyCounts` (Task 2).
- Produces: `StatsCard({ title?: string; trailing?: string; children; testID? })`; `StreakStrip({ days: StripDay[] })` — container `streak-strip`, squares `streak-day-${dateKey}`; `StreaksPanel({ counts: DailyCounts; now: Date })` — blocks `current-streak`, `longest-streak`. Tasks 12–14 consume these.

- [ ] **Step 1: Write the failing test**

Create `src/components/stats/StreaksPanel.test.tsx`:
```tsx
import { StyleSheet } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { StreaksPanel } from "./StreaksPanel";

const now = new Date(2026, 8, 30, 14, 0);

function days(...keys: string[]): Map<string, number> {
  return new Map(keys.map((key) => [key, 1]));
}

describe("StreaksPanel", () => {
  it("shows the current streak and the longest one with its dates", async () => {
    await render(
      <StreaksPanel
        counts={days("2026-09-03", "2026-09-04", "2026-09-05", "2026-09-06", "2026-09-07", "2026-09-29", "2026-09-30")}
        now={now}
      />
    );
    expect(screen.getByTestId("current-streak").props.accessibilityLabel).toBe("Current streak, 2 days");
    expect(screen.getByTestId("longest-streak").props.accessibilityLabel).toBe("Longest streak, 5 days, Sep 3 – Sep 7");
    expect(screen.getByText("You've completed a task today. Keep it going!")).toBeTruthy();
  });

  it("nudges to keep a streak alive when nothing is done yet today", async () => {
    await render(<StreaksPanel counts={days("2026-09-28", "2026-09-29")} now={now} />);
    expect(screen.getByText("Complete a task today to keep your 2-day streak.")).toBeTruthy();
  });

  it("invites starting a streak when there is none, using 'day' for one", async () => {
    await render(<StreaksPanel counts={days("2026-09-20")} now={now} />);
    expect(screen.getByText("Complete a task to start a streak.")).toBeTruthy();
    expect(screen.getByTestId("current-streak").props.accessibilityLabel).toBe("Current streak, 0 days");
    expect(screen.getByTestId("longest-streak").props.accessibilityLabel).toBe("Longest streak, 1 day, Sep 20");
  });

  it("shows the last 14 days, lighting active ones and outlining today", async () => {
    await render(<StreaksPanel counts={days("2026-09-17", "2026-09-30")} now={now} />);
    expect(screen.getByTestId("streak-strip").props.accessibilityLabel).toBe("Last 14 days: active on 2 days");
    expect(StyleSheet.flatten(screen.getByTestId("streak-day-2026-09-30").props.style)).toMatchObject({ borderWidth: 2 });
    expect(StyleSheet.flatten(screen.getByTestId("streak-day-2026-09-29").props.style).borderWidth).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/components/stats/StreaksPanel`
Expected: FAIL with "Cannot find module './StreaksPanel'"

- [ ] **Step 3: Write the implementations**

Create `src/components/stats/StatsCard.tsx`:
```tsx
import type { ReactNode } from "react";
import { Text, View } from "react-native";

interface StatsCardProps {
  title?: string;
  trailing?: string;
  children: ReactNode;
  testID?: string;
}

export function StatsCard({ title, trailing, children, testID }: StatsCardProps) {
  return (
    <View
      className="rounded-lg border border-border bg-surface p-4 dark:border-border-dark dark:bg-surface-dark"
      testID={testID}
    >
      {title ? (
        <View className="mb-3 flex-row items-center justify-between">
          <Text accessibilityRole="header" className="text-base font-semibold text-text-primary dark:text-text-primary-dark">
            {title}
          </Text>
          {trailing ? (
            <Text className="text-xs text-text-secondary dark:text-text-secondary-dark">{trailing}</Text>
          ) : null}
        </View>
      ) : null}
      {children}
    </View>
  );
}
```

Create `src/components/stats/StreakStrip.tsx`:
```tsx
import { View } from "react-native";
import { useColorScheme } from "nativewind";
import { colors, contributionColors } from "../../theme/colors";
import type { StripDay } from "../../utils/streakHelpers";

export function StreakStrip({ days }: { days: StripDay[] }) {
  const { colorScheme } = useColorScheme();
  const scheme = colorScheme === "dark" ? "dark" : "light";
  const activeDays = days.filter((day) => day.active).length;
  return (
    <View
      accessible
      accessibilityLabel={`Last ${days.length} days: active on ${activeDays} ${activeDays === 1 ? "day" : "days"}`}
      className="flex-row gap-1"
      testID="streak-strip"
    >
      {days.map((day) => (
        <View
          key={day.dateKey}
          className="h-6 flex-1 rounded-sm"
          style={{
            backgroundColor: day.active ? colors[scheme].accent : contributionColors[scheme].cells[0],
            ...(day.isToday ? { borderWidth: 2, borderColor: colors[scheme].textPrimary } : {}),
          }}
          testID={`streak-day-${day.dateKey}`}
        />
      ))}
    </View>
  );
}
```

Create `src/components/stats/StreaksPanel.tsx`:
```tsx
import { Text, View } from "react-native";
import type { DailyCounts } from "../../utils/contributionHelpers";
import { formatMonthDay } from "../../utils/dateHelpers";
import { computeStreaks, recentDays, type StreakRun } from "../../utils/streakHelpers";
import { StatsCard } from "./StatsCard";
import { StreakStrip } from "./StreakStrip";

function dayWord(count: number): string {
  return count === 1 ? "day" : "days";
}

function formatRun(run: StreakRun): string {
  return run.start === run.end ? formatMonthDay(run.start) : `${formatMonthDay(run.start)} – ${formatMonthDay(run.end)}`;
}

export function StreaksPanel({ counts, now }: { counts: DailyCounts; now: Date }) {
  const { current, completedToday, longest } = computeStreaks(counts, now);
  const longestLength = longest?.length ?? 0;
  const range = longest ? formatRun(longest) : null;
  const message = completedToday
    ? "You've completed a task today. Keep it going!"
    : current > 0
      ? `Complete a task today to keep your ${current}-day streak.`
      : "Complete a task to start a streak.";

  return (
    <StatsCard>
      <View className="flex-row gap-4">
        <View
          accessible
          accessibilityLabel={`Current streak, ${current} ${dayWord(current)}`}
          className="flex-1"
          testID="current-streak"
        >
          <Text className="text-xs text-text-secondary dark:text-text-secondary-dark">Current streak</Text>
          <Text className="text-4xl font-semibold text-text-primary dark:text-text-primary-dark">{current}</Text>
          <Text className="text-sm text-text-secondary dark:text-text-secondary-dark">{dayWord(current)}</Text>
        </View>
        <View
          accessible
          accessibilityLabel={[`Longest streak, ${longestLength} ${dayWord(longestLength)}`, range].filter(Boolean).join(", ")}
          className="flex-1"
          testID="longest-streak"
        >
          <Text className="text-xs text-text-secondary dark:text-text-secondary-dark">Longest streak</Text>
          <Text className="text-2xl font-semibold text-text-primary dark:text-text-primary-dark">{longestLength}</Text>
          <Text className="text-sm text-text-secondary dark:text-text-secondary-dark">
            {range ? `${dayWord(longestLength)} · ${range}` : dayWord(longestLength)}
          </Text>
        </View>
      </View>
      <View className="mt-4">
        <StreakStrip days={recentDays(counts, now)} />
      </View>
      <Text className="mt-3 text-sm text-text-primary dark:text-text-primary-dark">{message}</Text>
    </StatsCard>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/components/stats/StreaksPanel`
Expected: PASS, 4 tests.

- [ ] **Step 5: Commit**

```bash
git add src/components/stats/StatsCard.tsx src/components/stats/StreakStrip.tsx src/components/stats/StreaksPanel.tsx src/components/stats/StreaksPanel.test.tsx
git commit -m "feat: add the streaks panel"
```

---

### Task 12: Overview Panel

**Files:**
- Create: `src/components/stats/OverviewPanel.tsx`
- Test: `src/components/stats/OverviewPanel.test.tsx`

**Interfaces:**
- Consumes: `buildRecentWeeks`, `summarizeCells`, `DailyCounts` (Tasks 2–3); `periodStat`, `projectBreakdown` (Tasks 4–5); `ContributionGrid`, `ContributionLegend`, `CellCaption` (Task 8); `StatCard`, `ProjectBars` (Task 9); `StatsCard` (Task 11).
- Produces: `OverviewPanel({ tasks: Task[]; projects: Project[]; counts: DailyCounts; now: Date })` — grid `activity-grid`, cards `stat-today`, `stat-week`, `stat-month`. Task 14 consumes it.

- [ ] **Step 1: Write the failing test**

Create `src/components/stats/OverviewPanel.test.tsx`:
```tsx
import { fireEvent, render, screen } from "@testing-library/react-native";
import { defaultProjects } from "../../data/seedData";
import type { Task } from "../../types/task";
import { buildDailyCounts } from "../../utils/contributionHelpers";
import { OverviewPanel } from "./OverviewPanel";

const now = new Date(2026, 8, 30, 14, 0);

function doneOn(id: string, projectId: string, date: Date): Task {
  return {
    id,
    title: id,
    completed: true,
    priority: "medium",
    projectId,
    createdAt: "2026-09-01T00:00:00.000Z",
    completedAt: date.toISOString(),
  };
}

const tasks = [
  doneOn("a", "coding", new Date(2026, 8, 30, 9, 0)),
  doneOn("b", "coding", new Date(2026, 8, 29, 9, 0)),
  doneOn("c", "kuliah", new Date(2026, 8, 28, 9, 0)),
  doneOn("d", "personal", new Date(2026, 8, 21, 9, 0)),
];

async function renderPanel(list: Task[] = tasks) {
  await render(<OverviewPanel tasks={list} projects={defaultProjects} counts={buildDailyCounts(list)} now={now} />);
}

describe("OverviewPanel", () => {
  it("shows today, this week and this month, each against the same point in the previous period", async () => {
    await renderPanel();
    expect(screen.getByTestId("stat-today").props.accessibilityLabel).toBe("Today, 1 completed, same as yesterday");
    expect(screen.getByTestId("stat-week").props.accessibilityLabel).toBe(
      "This Week, 3 completed, up 200% from last week"
    );
    expect(screen.getByTestId("stat-month").props.accessibilityLabel).toBe("This Month, 4 completed, none last month");
  });

  it("lists projects by this month's completions, ties in project order", async () => {
    await renderPanel();
    expect(screen.getAllByTestId(/^project-bars-[a-z]+$/).map((row) => row.props.testID)).toEqual([
      "project-bars-coding",
      "project-bars-personal",
      "project-bars-kuliah",
      "project-bars-kerja",
    ]);
  });

  it("totals the 16 weeks and describes a tapped day under the grid", async () => {
    await renderPanel();
    expect(screen.getByText("4 completed in the last 16 weeks")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("activity-grid-2026-09-28"));

    expect(screen.getByText("September 28, 2026 · 1 task completed")).toBeTruthy();
  });

  it("invites finishing a first task when there is no activity yet", async () => {
    await renderPanel([]);
    expect(screen.getByText("Complete a task to see your activity here.")).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/components/stats/OverviewPanel`
Expected: FAIL with "Cannot find module './OverviewPanel'"

- [ ] **Step 3: Write the implementation**

Create `src/components/stats/OverviewPanel.tsx`:
```tsx
import { useMemo, useState } from "react";
import { Text, View } from "react-native";
import type { Project } from "../../types/project";
import type { Task } from "../../types/task";
import { buildRecentWeeks, summarizeCells, type DailyCounts } from "../../utils/contributionHelpers";
import { periodStat, projectBreakdown } from "../../utils/statsHelpers";
import { CellCaption } from "./CellCaption";
import { ContributionGrid, ContributionLegend } from "./ContributionGrid";
import { ProjectBars } from "./ProjectBars";
import { StatCard } from "./StatCard";
import { StatsCard } from "./StatsCard";

interface OverviewPanelProps {
  tasks: Task[];
  projects: Project[];
  counts: DailyCounts;
  now: Date;
}

export function OverviewPanel({ tasks, projects, counts, now }: OverviewPanelProps) {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const weeks = useMemo(() => buildRecentWeeks(counts, now), [counts, now]);
  const { total } = summarizeCells(weeks);

  return (
    <View className="gap-4">
      <StatsCard title="Task Activity">
        <ContributionGrid weeks={weeks} selectedKey={selectedKey} onSelect={setSelectedKey} testID="activity-grid" />
        <CellCaption dateKey={selectedKey} count={selectedKey ? counts.get(selectedKey) ?? 0 : 0} />
        <View className="mt-3 flex-row items-center justify-between">
          <Text className="flex-1 text-sm text-text-primary dark:text-text-primary-dark">
            {counts.size > 0 ? `${total} completed in the last 16 weeks` : "Complete a task to see your activity here."}
          </Text>
          <ContributionLegend />
        </View>
      </StatsCard>

      <View className="flex-row gap-2">
        <StatCard label="Today" period="day" stat={periodStat(tasks, counts, "day", now)} testID="stat-today" />
        <StatCard label="This Week" period="week" stat={periodStat(tasks, counts, "week", now)} testID="stat-week" />
        <StatCard label="This Month" period="month" stat={periodStat(tasks, counts, "month", now)} testID="stat-month" />
      </View>

      <StatsCard title="Tasks by Project" trailing="This month">
        <ProjectBars rows={projectBreakdown(tasks, projects, now)} />
      </StatsCard>
    </View>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/components/stats/OverviewPanel`
Expected: PASS, 4 tests.

- [ ] **Step 5: Commit**

```bash
git add src/components/stats/OverviewPanel.tsx src/components/stats/OverviewPanel.test.tsx
git commit -m "feat: add the Overview panel"
```

---

### Task 13: Insights Panel

**Files:**
- Create: `src/components/stats/InsightsPanel.tsx`
- Test: `src/components/stats/InsightsPanel.test.tsx`

**Interfaces:**
- Consumes: `buildWeekdayBars`, `buildMonthCalendar`, `buildYearWeeks`, `monthLabelsForWeeks`, `countByHour`, `summarizeCells`, `yearScrollOffset`, `DailyCounts` (Tasks 2–3); `countInCurrentPeriod`, `monthSummary`, `allTimeSummary` (Tasks 4–5); `formatMonthDay` (Task 1); `ContributionGrid`, `ContributionLegend`, `CellCaption`, `GRID_COLUMN_PITCH` (Task 8); `WeekBars`, `HourBars`, `MonthCalendar`, `SummaryGrid` (Task 10); `StatsCard` (Task 11); `SegmentedControl` (existing).
- Produces: `InsightPeriod = "day" | "week" | "month" | "year"`; `InsightsPanel({ tasks; counts; now; period: InsightPeriod; onPeriodChange(period) })` (controlled, so the screen can keep the period) — segments `insights-period-<period>`, `day-total`, `month-total|average|best`, `year-grid`, `summary-total|average|best|rate`. Task 14 consumes it.

- [ ] **Step 1: Write the failing test**

Create `src/components/stats/InsightsPanel.test.tsx`:
```tsx
import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import type { Task } from "../../types/task";
import { buildDailyCounts } from "../../utils/contributionHelpers";
import { InsightsPanel, type InsightPeriod } from "./InsightsPanel";

const now = new Date(2026, 8, 30, 14, 0); // Wednesday

function doneAt(id: string, date: Date): Task {
  return {
    id,
    title: id,
    completed: true,
    priority: "medium",
    projectId: "personal",
    createdAt: "2026-01-01T00:00:00.000Z",
    completedAt: date.toISOString(),
  };
}

const tasks: Task[] = [
  doneAt("today-1", new Date(2026, 8, 30, 9, 10)),
  doneAt("today-2", new Date(2026, 8, 30, 9, 40)),
  doneAt("mon-1", new Date(2026, 8, 28, 8, 0)),
  doneAt("mon-2", new Date(2026, 8, 28, 9, 0)),
  doneAt("mon-3", new Date(2026, 8, 28, 10, 0)),
  doneAt("mid-sep", new Date(2026, 8, 14, 9, 0)),
  doneAt("march", new Date(2026, 2, 3, 9, 0)),
  { ...doneAt("open", new Date(2026, 8, 1)), completed: false, completedAt: null },
];

function Harness() {
  const [period, setPeriod] = useState<InsightPeriod>("week");
  return <InsightsPanel tasks={tasks} counts={buildDailyCounts(tasks)} now={now} period={period} onPeriodChange={setPeriod} />;
}

describe("InsightsPanel", () => {
  it("opens on this week's bars", async () => {
    await render(<Harness />);
    expect(screen.getByTestId("insights-period-week").props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByTestId("week-bar-Mon").props.accessibilityLabel).toBe("Monday, 3 tasks completed");
    expect(screen.getByText("5 completed this week")).toBeTruthy();
  });

  it("shows today's total and hourly bars on Day", async () => {
    await render(<Harness />);
    await fireEvent.press(screen.getByTestId("insights-period-day"));
    expect(screen.getByTestId("day-total").props.children).toBe("2 tasks");
    expect(screen.getByTestId("hour-bar-9").props.accessibilityLabel).toBe("09:00, 2 tasks completed");
  });

  it("shows this month's total, average and best day with a tappable calendar on Month", async () => {
    await render(<Harness />);
    await fireEvent.press(screen.getByTestId("insights-period-month"));
    expect(screen.getByTestId("month-total").props.accessibilityLabel).toBe("Total Completed, 6");
    expect(screen.getByTestId("month-average").props.accessibilityLabel).toBe("Average / Day, 0.2");
    expect(screen.getByTestId("month-best").props.accessibilityLabel).toBe("Best Day, 3, Sep 28");

    await fireEvent.press(screen.getByTestId("month-day-2026-09-28"));

    expect(screen.getByText("September 28, 2026 · 3 tasks completed")).toBeTruthy();
  });

  it("shows the whole year with month labels and a one-line summary on Year", async () => {
    await render(<Harness />);
    await fireEvent.press(screen.getByTestId("insights-period-year"));
    expect(screen.getByText("Jan")).toBeTruthy();
    expect(screen.getByText("2026: 7 tasks completed on 4 days")).toBeTruthy();
    expect(screen.getByTestId("year-grid-2026-03-03")).toBeTruthy();
  });

  it("always ends with the all-time Productivity Summary", async () => {
    await render(<Harness />);
    expect(screen.getByTestId("summary-total").props.accessibilityLabel).toBe("Total Completed, 7");
    expect(screen.getByTestId("summary-average").props.accessibilityLabel).toBe("Average / Day, 0.0");
    expect(screen.getByTestId("summary-best").props.accessibilityLabel).toBe("Best Day, 3, Sep 28");
    expect(screen.getByTestId("summary-rate").props.accessibilityLabel).toBe("Completion Rate, 88%, of all tasks");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/components/stats/InsightsPanel`
Expected: FAIL with "Cannot find module './InsightsPanel'"

- [ ] **Step 3: Write the implementation**

Create `src/components/stats/InsightsPanel.tsx`:
```tsx
import { useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import type { Task } from "../../types/task";
import {
  buildMonthCalendar,
  buildWeekdayBars,
  buildYearWeeks,
  countByHour,
  monthLabelsForWeeks,
  summarizeCells,
  yearScrollOffset,
  type DailyCounts,
} from "../../utils/contributionHelpers";
import { formatMonthDay } from "../../utils/dateHelpers";
import { allTimeSummary, countInCurrentPeriod, monthSummary, type BestDay } from "../../utils/statsHelpers";
import { SegmentedControl } from "../ui/SegmentedControl";
import { CellCaption } from "./CellCaption";
import { ContributionGrid, ContributionLegend, GRID_COLUMN_PITCH } from "./ContributionGrid";
import { HourBars } from "./HourBars";
import { MonthCalendar } from "./MonthCalendar";
import { StatsCard } from "./StatsCard";
import { SummaryGrid, type SummaryItem } from "./SummaryGrid";
import { WeekBars } from "./WeekBars";

export type InsightPeriod = "day" | "week" | "month" | "year";

const PERIOD_OPTIONS: { value: InsightPeriod; label: string }[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year" },
];

function plural(count: number, word: string): string {
  return `${count} ${count === 1 ? word : `${word}s`}`;
}

function bestDayItem(bestDay: BestDay | null, testID: string): SummaryItem {
  return bestDay
    ? { label: "Best Day", value: String(bestDay.count), detail: formatMonthDay(bestDay.dateKey), testID }
    : { label: "Best Day", value: "—", testID };
}

interface InsightsPanelProps {
  tasks: Task[];
  counts: DailyCounts;
  now: Date;
  period: InsightPeriod;
  onPeriodChange: (period: InsightPeriod) => void;
}

export function InsightsPanel({ tasks, counts, now, period, onPeriodChange }: InsightsPanelProps) {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const summary = allTimeSummary(tasks, counts, now);
  const selectedCount = selectedKey ? counts.get(selectedKey) ?? 0 : 0;

  return (
    <View className="gap-4">
      <SegmentedControl
        options={PERIOD_OPTIONS}
        value={period}
        onChange={(next) => {
          setSelectedKey(null);
          onPeriodChange(next);
        }}
        accessibilityLabel="Insights period"
        testID="insights-period"
      />

      {period === "day" ? (
        <StatsCard title="Today">
          <Text className="text-3xl font-semibold text-text-primary dark:text-text-primary-dark" testID="day-total">
            {plural(countInCurrentPeriod(counts, "day", now), "task")}
          </Text>
          <Text className="mb-3 text-sm text-text-secondary dark:text-text-secondary-dark">Completed today</Text>
          <HourBars hours={countByHour(tasks, now)} currentHour={now.getHours()} />
        </StatsCard>
      ) : null}

      {period === "week" ? (
        <StatsCard title="This Week">
          <WeekBars days={buildWeekdayBars(counts, now)} />
          <Text className="mt-3 text-sm text-text-primary dark:text-text-primary-dark">
            {`${countInCurrentPeriod(counts, "week", now)} completed this week`}
          </Text>
        </StatsCard>
      ) : null}

      {period === "month" ? (
        <MonthSection counts={counts} now={now} selectedKey={selectedKey} selectedCount={selectedCount} onSelect={setSelectedKey} />
      ) : null}

      {period === "year" ? (
        <YearSection counts={counts} now={now} selectedKey={selectedKey} selectedCount={selectedCount} onSelect={setSelectedKey} />
      ) : null}

      <StatsCard title="Productivity Summary">
        <SummaryGrid
          items={[
            { label: "Total Completed", value: String(summary.total), testID: "summary-total" },
            {
              label: "Average / Day",
              value: summary.averagePerDay === null ? "—" : summary.averagePerDay.toFixed(1),
              testID: "summary-average",
            },
            bestDayItem(summary.bestDay, "summary-best"),
            summary.completionRate === null
              ? { label: "Completion Rate", value: "—", testID: "summary-rate" }
              : { label: "Completion Rate", value: `${summary.completionRate}%`, detail: "of all tasks", testID: "summary-rate" },
          ]}
        />
      </StatsCard>
    </View>
  );
}

interface SectionProps {
  counts: DailyCounts;
  now: Date;
  selectedKey: string | null;
  selectedCount: number;
  onSelect: (dateKey: string) => void;
}

function MonthSection({ counts, now, selectedKey, selectedCount, onSelect }: SectionProps) {
  const { total, averagePerDay, bestDay } = monthSummary(counts, now);
  return (
    <StatsCard title="This Month">
      <SummaryGrid
        columns={3}
        items={[
          { label: "Total Completed", value: String(total), testID: "month-total" },
          { label: "Average / Day", value: averagePerDay.toFixed(1), testID: "month-average" },
          bestDayItem(bestDay, "month-best"),
        ]}
      />
      <View className="mt-3">
        <MonthCalendar weeks={buildMonthCalendar(counts, now)} selectedKey={selectedKey} onSelect={onSelect} />
      </View>
      <CellCaption dateKey={selectedKey} count={selectedCount} />
    </StatsCard>
  );
}

function YearSection({ counts, now, selectedKey, selectedCount, onSelect }: SectionProps) {
  const year = now.getFullYear();
  const weeks = useMemo(() => buildYearWeeks(counts, year, now), [counts, year, now]);
  const { total, activeDays } = summarizeCells(weeks);
  const scrollRef = useRef<ScrollView>(null);
  const [viewportWidth, setViewportWidth] = useState(0);

  useEffect(() => {
    // Open at the current week — only on first layout, so the grid doesn't jump
    // back every minute while the user is scrolling through the year.
    if (viewportWidth > 0) {
      scrollRef.current?.scrollTo({ x: yearScrollOffset(weeks, GRID_COLUMN_PITCH, viewportWidth), animated: false });
    }
  }, [viewportWidth]);

  return (
    <StatsCard title={String(year)}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        onLayout={(event) => setViewportWidth(event.nativeEvent.layout.width)}
      >
        <ContributionGrid
          weeks={weeks}
          selectedKey={selectedKey}
          onSelect={onSelect}
          monthLabels={monthLabelsForWeeks(weeks)}
          testID="year-grid"
        />
      </ScrollView>
      <CellCaption dateKey={selectedKey} count={selectedCount} />
      <View className="mt-3 flex-row items-center justify-between">
        <Text className="flex-1 text-sm text-text-primary dark:text-text-primary-dark">
          {`${year}: ${plural(total, "task")} completed on ${plural(activeDays, "day")}`}
        </Text>
        <ContributionLegend />
      </View>
    </StatsCard>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/components/stats/InsightsPanel`
Expected: PASS, 5 tests.

- [ ] **Step 5: Commit**

```bash
git add src/components/stats/InsightsPanel.tsx src/components/stats/InsightsPanel.test.tsx
git commit -m "feat: add the Insights panel with Day, Week, Month and Year"
```

---

### Task 14: Stats Screen

**Files:**
- Modify: `app/(tabs)/stats.tsx` (replace)
- Test: `src/__tests__/routes/stats-tab.test.tsx`

**Interfaces:**
- Consumes: `useContributionData` (Task 7), `OverviewPanel` (Task 12), `InsightsPanel`, `InsightPeriod` (Task 13), `StreaksPanel` (Task 11), `SegmentedControl`, `LoadErrorMessage`, `useTasks`, `useProjects` (existing).
- Produces: the Stats tab — sections `stats-section-overview|insights|streaks`.

- [ ] **Step 1: Write the failing test**

Create `src/__tests__/routes/stats-tab.test.tsx`:
```tsx
import { fireEvent, screen } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import StatsScreen from "../../../app/(tabs)/stats";
import type { Task } from "../../types/task";
import { renderWithProviders } from "../../test-utils/renderWithProviders";

jest.mock("../../hooks/useNow", () => ({ useNow: jest.fn(() => new Date(2026, 8, 30, 14, 0)) }));

function doneAt(id: string, date: Date): Task {
  return {
    id,
    title: id,
    completed: true,
    priority: "medium",
    projectId: "coding",
    createdAt: "2026-09-01T00:00:00.000Z",
    completedAt: date.toISOString(),
  };
}

describe("Stats tab", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("opens on Overview with numbers from the stored tasks", async () => {
    await AsyncStorage.setItem(
      "tasks",
      JSON.stringify([doneAt("today", new Date(2026, 8, 30, 9, 0)), doneAt("yesterday", new Date(2026, 8, 29, 9, 0))])
    );
    await renderWithProviders(<StatsScreen />);

    expect((await screen.findByTestId("stat-today")).props.accessibilityLabel).toBe("Today, 1 completed, same as yesterday");
    expect(screen.getByTestId("stats-section-overview").props.accessibilityState).toMatchObject({ selected: true });
  });

  it("switches between Overview, Insights and Streaks, keeping the Insights period", async () => {
    await AsyncStorage.setItem(
      "tasks",
      JSON.stringify([doneAt("today", new Date(2026, 8, 30, 9, 0)), doneAt("yesterday", new Date(2026, 8, 29, 9, 0))])
    );
    await renderWithProviders(<StatsScreen />);
    await screen.findByTestId("stat-today");

    await fireEvent.press(screen.getByTestId("stats-section-insights"));
    expect(screen.getByTestId("insights-period-week").props.accessibilityState).toMatchObject({ selected: true });
    await fireEvent.press(screen.getByTestId("insights-period-month"));

    await fireEvent.press(screen.getByTestId("stats-section-streaks"));
    expect(screen.getByTestId("current-streak").props.accessibilityLabel).toBe("Current streak, 2 days");

    await fireEvent.press(screen.getByTestId("stats-section-insights"));
    expect(screen.getByTestId("insights-period-month").props.accessibilityState).toMatchObject({ selected: true });
  });

  it("shows the empty activity message when nothing is finished yet", async () => {
    await renderWithProviders(<StatsScreen />);
    expect(await screen.findByText("Complete a task to see your activity here.")).toBeTruthy();
  });

  it("shows the load error instead of stats when tasks can't be read", async () => {
    const getItem = AsyncStorage.getItem as jest.Mock;
    const original = getItem.getMockImplementation()!;
    getItem.mockImplementation(async (key: string) => {
      if (key === "tasks") throw new Error("storage unavailable");
      return original(key);
    });
    try {
      await renderWithProviders(<StatsScreen />);
      expect(await screen.findByText("Couldn't load your tasks. Close the app and open it again.")).toBeTruthy();
      expect(screen.queryByTestId("stat-today")).toBeNull();
    } finally {
      getItem.mockImplementation(original);
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/__tests__/routes/stats-tab`
Expected: FAIL — "Unable to find an element with testID: stat-today" (and the other sub-tab testIDs).

- [ ] **Step 3: Write the screen**

Replace `app/(tabs)/stats.tsx`:
```tsx
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { InsightsPanel, type InsightPeriod } from "../../src/components/stats/InsightsPanel";
import { OverviewPanel } from "../../src/components/stats/OverviewPanel";
import { StreaksPanel } from "../../src/components/stats/StreaksPanel";
import { LoadErrorMessage } from "../../src/components/ui/LoadErrorMessage";
import { SegmentedControl } from "../../src/components/ui/SegmentedControl";
import { useContributionData } from "../../src/hooks/useContributionData";
import { useProjects } from "../../src/hooks/useProjects";
import { useTasks } from "../../src/hooks/useTasks";

type StatsSection = "overview" | "insights" | "streaks";

const SECTION_OPTIONS: { value: StatsSection; label: string }[] = [
  { value: "overview", label: "Overview" },
  { value: "insights", label: "Insights" },
  { value: "streaks", label: "Streaks" },
];

export default function StatsScreen() {
  const { tasks, isLoaded, loadError } = useTasks();
  const { projects } = useProjects();
  const { counts, now } = useContributionData();
  // Kept while switching tabs (tab screens stay mounted); reset on restart (§7, §7.2).
  const [section, setSection] = useState<StatsSection>("overview");
  const [period, setPeriod] = useState<InsightPeriod>("week");

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-bg dark:bg-bg-dark">
      <ScrollView contentContainerClassName="px-4 pb-8 pt-4">
        <View className="w-full max-w-2xl self-center">
          <Text className="text-2xl font-semibold text-text-primary dark:text-text-primary-dark">Productivity</Text>
          <Text className="mt-1 text-base text-text-secondary dark:text-text-secondary-dark">
            Track your progress and stay consistent.
          </Text>
          <View className="my-4">
            <SegmentedControl
              options={SECTION_OPTIONS}
              value={section}
              onChange={setSection}
              accessibilityLabel="Productivity view"
              testID="stats-section"
            />
          </View>
          {loadError ? (
            <LoadErrorMessage />
          ) : isLoaded ? (
            section === "overview" ? (
              <OverviewPanel tasks={tasks} projects={projects} counts={counts} now={now} />
            ) : section === "insights" ? (
              <InsightsPanel tasks={tasks} counts={counts} now={now} period={period} onPeriodChange={setPeriod} />
            ) : (
              <StreaksPanel counts={counts} now={now} />
            )
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/__tests__/routes/stats-tab`
Expected: PASS, 4 tests.

- [ ] **Step 5: Whole-project verification**

Run: `npx tsc --noEmit`
Expected: no errors.

Run: `npm test -- --watchAll=false`
Expected: PASS — every suite green.

Run: `npx expo export --platform android` (then delete `dist/`)
Expected: bundle exports with no resolution/syntax errors.

- [ ] **Step 6: Manual device check (needs a person with a phone, tablet or simulator)**

`npx expo start`, light and dark mode:
- Finish a task and open Stats: Today, This Week, This Month and the grid update right away; untick it and they drop back.
- Finish a task between 00:00 and 07:00 local time: it counts on today, not yesterday.
- Overview: the 16-week grid fits the phone width; tapping squares updates the caption; the legend is readable in both themes.
- Insights: Day's hourly bars, Week's bars, Month's calendar (day numbers readable on every shade) and Year's grid — it opens scrolled to the current week and scrolls sideways smoothly.
- Streaks: numbers and the 14-day strip match your recent days; the message changes after finishing the day's first task.
- Leave the app open past midnight: "Today" resets to 0 without restarting.
- Tablet: content stays in a centered column.

- [ ] **Step 7: Commit**

```bash
git add "app/(tabs)/stats.tsx" src/__tests__/routes/stats-tab.test.tsx
git commit -m "feat: the Stats tab with Overview, Insights and Streaks"
```

---

## Out of Scope for This Plan

- Browsing earlier days, weeks, months or years (spec: current period only).
- A separate completion history that survives deleting tasks (spec: count current tasks only).
- Tablet two-column Stats layout, animations — Phase 5.
