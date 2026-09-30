# Todo App — Phase 3a: Search, Filter, Sort and Upcoming Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the user find and order their tasks — a search bar, status tabs, a chip row for priority/project/deadline/sort on the Tasks tab — and add a sorted Today list with an "Upcoming" block.

**Architecture:** All matching and ordering rules live in one pure module, `src/utils/taskQuery.ts` (a `TaskQuery` value plus `matchesQuery`, `sortTasks`, `applyTaskQuery` and small query helpers), so they are unit-tested exhaustively without rendering anything. The Tasks screen keeps a `TaskQuery` in `useState` (kept while switching tabs, reset on restart, per the spec) and renders presentational pieces — `SearchBar`, `SegmentedControl`, and `TaskFilterBar` (chips that open a shared `Sheet`). Today reuses the same sort through `selectTodayTasks`, and adds `selectUpcomingTasks` + an `UpcomingList` rendered as the task list's footer.

**Tech Stack:** Expo Router, NativeWind, lucide-react-native, react-native-safe-area-context, Jest + `@testing-library/react-native` 14 (async `render`/`renderHook`; `fireEvent` returns a promise — await it).

**Spec:** [prd.md](../../../prd.md) — the "Keputusan Phase 3a" parts of §4 (Search), §5 (Filter), §6 (Sorting) and §11 (Today), plus §27 (filter in ≤2 taps), §28 (empty state), §32 (accessibility). They are binding; where this plan and the spec disagree, the spec wins.

**Builds on (current code — use these exact names):**
- `src/utils/dateHelpers.ts`: `getDueLabel(dueDate?, dueTime?, referenceDate?)`, `isOverdue(dueDate?, dueTime?, referenceDate?)`, `toDateKey`, `toTimeKey`, `dateFromKeys(dateKey, timeKey?)`, `formatDateKey`, `formatTodayHeading`; private helpers `parseDateOnly`, `daysBetween`.
- `src/utils/priorityHelpers.ts`: `PRIORITY_ORDER` (`["urgent","high","medium","low"]`), `getPriorityLabel`.
- `src/utils/taskSelectors.ts`: `selectTodayTasks(tasks, now)`, `summarizeToday`, `getGreeting`.
- `src/components/tasks/TaskList.tsx`: `TaskList({ tasks, projects, onToggle, onPressTask, emptyState, now? })`.
- `src/components/ui/Dropdown.tsx`: trigger `testID`, options `${testID}-option-${value}`; used by `TaskForm` with `testID="task-project"`.
- `src/components/ui/EmptyState.tsx`: action button `testID="empty-state-action"`.
- `src/hooks/useNow.ts`: `useNow(): Date`. Route tests mock it (`jest.mock("../../hooks/useNow", ...)`).
- `jest.setup.js` mocks `react-native-safe-area-context` with its official mock, whose `useSafeAreaInsets` is a `jest.fn`.

## Global Constraints

- Search: case-insensitive, trimmed; matches title, description or project name; blank search matches everything (§4).
- Status: All / Active (not done) / Completed (done) / Overdue (not done and past due, same rule as `isOverdue`) (§5).
- Priority and Project: multiple choices, OR within the kind; none chosen = any (§5).
- Deadline: one choice — Today, Tomorrow, This Week (today through Sunday; weeks start Monday), Upcoming (any date after today), No Deadline, Overdue (same as status Overdue). Except Overdue, deadline filters look only at the date (§5).
- All kinds combine with AND (§5).
- Sort directions and defaults exactly per the §6 table: Due Date asc = nearest first (default asc); Priority desc = Urgent first (default desc); Created Date desc = newest first (default desc); Alphabetical asc = A→Z (default asc).
- Undated tasks always last for Due Date sort, either direction; untimed tasks count as due at the end of their day; Due Date ties → priority (Urgent first) → created date (oldest first); Priority ties → nearest deadline; alphabetical ignores case (§6).
- Completed tasks always sit below open tasks, in every list (§6).
- Filters stay while switching tabs and reset when the app restarts — never persisted (§5).
- "No tasks match." + Clear filters (clears search, status and chips, keeps sort) is distinct from "No tasks yet." (§5, §28).
- Chip row "Clear" clears only priority/project/deadline (§5).
- Upcoming block: up to 5 open tasks due after today, nearest first, grouped per day labelled "Tomorrow" or "Thu, 2 Oct", each row time · project dot · title, tap opens the task; hidden when empty (§11).
- Carried over: NativeWind classes with `dark:` counterparts; JS colors from `colors[scheme]` via `useColorScheme()` from `nativewind`; every pressable has `accessibilityRole` + `accessibilityLabel`; touch targets ≥44×44pt; radius 8–12px (`rounded-full` only for dots); small text meets 4.5:1 in both themes; no console errors or unused imports.

## Review Focus

- **Undated tasks sort last in both directions, and completed tasks always sit below open ones** — on the Tasks tab and on Today.
- **The This Week boundary** — Sunday is included, the next Monday is not, and on a Sunday "This Week" is just that day.
- **Search matches a project's name**, ignores case and surrounding spaces, and still narrows together with the other filters (AND).
- **"No tasks match." vs "No tasks yet."** — filters that hide everything show the first, and its Clear filters brings every task back without resetting the chosen sort.
- **A task never shows in both Today's list and the Upcoming block** — due today or overdue goes to Today; open and due later goes to Upcoming; done tasks never go to Upcoming.

---

### Task 1: Day-Range Date Helpers

**Files:**
- Modify: `src/utils/dateHelpers.ts` (append exports; existing functions unchanged)
- Modify: `src/utils/dateHelpers.test.ts` (append tests; add the new names to the existing multi-line import)

**Interfaces:**
- Produces: `daysFromToday(dateKey: string, now?: Date): number` (calendar days, negative for the past), `daysLeftInWeek(now?: Date): number` (days until Sunday, Monday-start weeks), `formatDayHeading(dateKey: string, now?: Date): string` ("Tomorrow" or "Fri, 2 Oct"). Tasks 2, 4 and 10 consume these.

- [ ] **Step 1: Write the failing tests**

Add `daysFromToday`, `daysLeftInWeek` and `formatDayHeading` to the import list at the top of `src/utils/dateHelpers.test.ts`, then append:
```ts
describe("daysFromToday", () => {
  it("counts calendar days from the reference day, ignoring the time of day", () => {
    const lateMonday = new Date(2026, 8, 28, 23, 0);
    expect(daysFromToday("2026-09-28", lateMonday)).toBe(0);
    expect(daysFromToday("2026-09-30", lateMonday)).toBe(2);
    expect(daysFromToday("2026-09-27", lateMonday)).toBe(-1);
  });
});

describe("daysLeftInWeek", () => {
  it("counts the days left until Sunday, with weeks starting on Monday", () => {
    expect(daysLeftInWeek(new Date(2026, 8, 28))).toBe(6); // Monday
    expect(daysLeftInWeek(new Date(2026, 8, 30))).toBe(4); // Wednesday
    expect(daysLeftInWeek(new Date(2026, 9, 4))).toBe(0); // Sunday
  });
});

describe("formatDayHeading", () => {
  it("calls the next day 'Tomorrow'", () => {
    expect(formatDayHeading("2026-09-29", new Date(2026, 8, 28, 9, 0))).toBe("Tomorrow");
  });

  it("formats later days as 'Weekday, D Mon'", () => {
    expect(formatDayHeading("2026-10-02", new Date(2026, 8, 28, 9, 0))).toBe("Fri, 2 Oct");
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/utils/dateHelpers`
Expected: FAIL — "daysFromToday is not a function" (and likewise for the other two).

- [ ] **Step 3: Write the implementation**

Append to `src/utils/dateHelpers.ts`:
```ts
export function daysFromToday(dateKey: string, now: Date = new Date()): number {
  return daysBetween(now, parseDateOnly(dateKey));
}

export function daysLeftInWeek(now: Date = new Date()): number {
  // Weeks start on Monday, so Sunday (getDay() === 0) is the last day.
  return (7 - now.getDay()) % 7;
}

export function formatDayHeading(dateKey: string, now: Date = new Date()): string {
  if (daysFromToday(dateKey, now) === 1) return "Tomorrow";
  const date = parseDateOnly(dateKey);
  const weekday = date.toLocaleDateString("en-US", { weekday: "short" });
  const month = date.toLocaleDateString("en-US", { month: "short" });
  return `${weekday}, ${date.getDate()} ${month}`;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest src/utils/dateHelpers`
Expected: PASS, 24 tests (20 existing + 4 new).

- [ ] **Step 5: Commit**

```bash
git add src/utils/dateHelpers.ts src/utils/dateHelpers.test.ts
git commit -m "feat: add day-range date helpers for deadline filters"
```

---

### Task 2: Task Query — Filtering

**Files:**
- Create: `src/utils/taskQuery.ts`
- Test: `src/utils/taskQuery.filter.test.ts`

**Interfaces:**
- Consumes: `daysFromToday`, `daysLeftInWeek`, `isOverdue` (Task 1 / existing).
- Produces: types `StatusFilter` (`"all" | "active" | "completed" | "overdue"`), `DeadlineFilter` (`"today" | "tomorrow" | "thisWeek" | "upcoming" | "noDeadline" | "overdue"`), `SortField` (`"dueDate" | "priority" | "createdAt" | "title"`), `SortDirection` (`"asc" | "desc"`), `TaskSort { field; direction }`, `TaskQuery { search: string; status: StatusFilter; priorities: Priority[]; projectIds: string[]; deadline: DeadlineFilter | null; sort: TaskSort }`; `DEFAULT_TASK_QUERY`; `matchesQuery(task, query, projectsById: Map<string, Project>, now?): boolean`; `toggleValue<T>(list: T[], value: T): T[]`; `countChipFilters(query): number`; `clearChipFilters(query): TaskQuery`; `clearAllFilters(query): TaskQuery`; `isFiltering(query): boolean`. Tasks 3, 8 and 9 consume these.

- [ ] **Step 1: Write the failing test**

Create `src/utils/taskQuery.filter.test.ts`:
```ts
import { defaultProjects } from "../data/seedData";
import type { Task } from "../types/task";
import {
  DEFAULT_TASK_QUERY,
  clearAllFilters,
  clearChipFilters,
  countChipFilters,
  isFiltering,
  matchesQuery,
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/utils/taskQuery.filter`
Expected: FAIL with "Cannot find module './taskQuery'"

- [ ] **Step 3: Write the implementation**

Create `src/utils/taskQuery.ts`:
```ts
import type { Project } from "../types/project";
import type { Priority, Task } from "../types/task";
import { daysFromToday, daysLeftInWeek, isOverdue } from "./dateHelpers";

export type StatusFilter = "all" | "active" | "completed" | "overdue";
export type DeadlineFilter = "today" | "tomorrow" | "thisWeek" | "upcoming" | "noDeadline" | "overdue";
export type SortField = "dueDate" | "priority" | "createdAt" | "title";
export type SortDirection = "asc" | "desc";

export interface TaskSort {
  field: SortField;
  direction: SortDirection;
}

export interface TaskQuery {
  search: string;
  status: StatusFilter;
  priorities: Priority[];
  projectIds: string[];
  deadline: DeadlineFilter | null;
  sort: TaskSort;
}

export const DEFAULT_TASK_QUERY: TaskQuery = {
  search: "",
  status: "all",
  priorities: [],
  projectIds: [],
  deadline: null,
  sort: { field: "dueDate", direction: "asc" },
};

function matchesSearch(task: Task, search: string, projectName: string | undefined): boolean {
  const needle = search.trim().toLowerCase();
  if (!needle) return true;
  return [task.title, task.description, projectName].some((text) => text?.toLowerCase().includes(needle));
}

function isOpenAndOverdue(task: Task, now: Date): boolean {
  return !task.completed && isOverdue(task.dueDate, task.dueTime, now);
}

function matchesStatus(task: Task, status: StatusFilter, now: Date): boolean {
  switch (status) {
    case "all":
      return true;
    case "active":
      return !task.completed;
    case "completed":
      return task.completed;
    case "overdue":
      return isOpenAndOverdue(task, now);
  }
}

function matchesDeadline(task: Task, deadline: DeadlineFilter | null, now: Date): boolean {
  if (!deadline) return true;
  if (deadline === "noDeadline") return !task.dueDate;
  if (deadline === "overdue") return isOpenAndOverdue(task, now);
  if (!task.dueDate) return false;
  const days = daysFromToday(task.dueDate, now);
  switch (deadline) {
    case "today":
      return days === 0;
    case "tomorrow":
      return days === 1;
    case "thisWeek":
      return days >= 0 && days <= daysLeftInWeek(now);
    case "upcoming":
      return days > 0;
  }
}

export function matchesQuery(
  task: Task,
  query: TaskQuery,
  projectsById: Map<string, Project>,
  now: Date = new Date()
): boolean {
  return (
    matchesSearch(task, query.search, projectsById.get(task.projectId)?.name) &&
    matchesStatus(task, query.status, now) &&
    (query.priorities.length === 0 || query.priorities.includes(task.priority)) &&
    (query.projectIds.length === 0 || query.projectIds.includes(task.projectId)) &&
    matchesDeadline(task, query.deadline, now)
  );
}

export function toggleValue<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

export function countChipFilters(query: TaskQuery): number {
  return (query.priorities.length > 0 ? 1 : 0) + (query.projectIds.length > 0 ? 1 : 0) + (query.deadline ? 1 : 0);
}

export function clearChipFilters(query: TaskQuery): TaskQuery {
  return { ...query, priorities: [], projectIds: [], deadline: null };
}

export function clearAllFilters(query: TaskQuery): TaskQuery {
  return { ...DEFAULT_TASK_QUERY, sort: query.sort };
}

export function isFiltering(query: TaskQuery): boolean {
  return query.search.trim() !== "" || query.status !== "all" || countChipFilters(query) > 0;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/utils/taskQuery.filter`
Expected: PASS, 22 tests.

- [ ] **Step 5: Commit**

```bash
git add src/utils/taskQuery.ts src/utils/taskQuery.filter.test.ts
git commit -m "feat: add task query filtering rules"
```

---

### Task 3: Task Query — Sorting

**Files:**
- Modify: `src/utils/taskQuery.ts` (append)
- Test: `src/utils/taskQuery.sort.test.ts`

**Interfaces:**
- Consumes: `TaskQuery`, `TaskSort`, `SortField`, `SortDirection`, `DEFAULT_TASK_QUERY`, `matchesQuery` (Task 2); `dateFromKeys` (existing).
- Produces: `DEFAULT_SORT_DIRECTION: Record<SortField, SortDirection>`, `sortTasks(tasks: Task[], sort: TaskSort): Task[]` (new array, completed after open), `applyTaskQuery(tasks: Task[], projects: Project[], query: TaskQuery, now?: Date): Task[]`. Tasks 4, 8 and 9 consume these.

- [ ] **Step 1: Write the failing test**

Create `src/utils/taskQuery.sort.test.ts`:
```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/utils/taskQuery.sort`
Expected: FAIL — "sortTasks is not a function" (and `DEFAULT_SORT_DIRECTION` undefined).

- [ ] **Step 3: Write the implementation**

Change the first import line of `src/utils/taskQuery.ts` to also bring in `dateFromKeys`:
```ts
import { dateFromKeys, daysFromToday, daysLeftInWeek, isOverdue } from "./dateHelpers";
```
Then append:
```ts
export const DEFAULT_SORT_DIRECTION: Record<SortField, SortDirection> = {
  dueDate: "asc",
  priority: "desc",
  createdAt: "desc",
  title: "asc",
};

const PRIORITY_RANK: Record<Priority, number> = { low: 0, medium: 1, high: 2, urgent: 3 };

function applyDirection(diff: number, direction: SortDirection): number {
  return direction === "asc" ? diff : -diff;
}

function dueTimestamp(task: Task): number | null {
  if (!task.dueDate) return null;
  const due = dateFromKeys(task.dueDate, task.dueTime);
  // Untimed tasks are due at the end of their day, as in isOverdue.
  if (!task.dueTime) due.setHours(23, 59, 59, 999);
  return due.getTime();
}

function compareDue(a: Task, b: Task, direction: SortDirection): number {
  const aDue = dueTimestamp(a);
  const bDue = dueTimestamp(b);
  if (aDue === null && bDue === null) return 0;
  // Undated tasks go last whichever way the list is sorted.
  if (aDue === null) return 1;
  if (bDue === null) return -1;
  return applyDirection(aDue - bDue, direction);
}

function comparePriorityRank(a: Task, b: Task, direction: SortDirection): number {
  return applyDirection(PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority], direction);
}

function compareCreated(a: Task, b: Task, direction: SortDirection): number {
  return applyDirection(a.createdAt.localeCompare(b.createdAt), direction);
}

function compareTitle(a: Task, b: Task, direction: SortDirection): number {
  return applyDirection(a.title.toLowerCase().localeCompare(b.title.toLowerCase()), direction);
}

function compareBySort(a: Task, b: Task, sort: TaskSort): number {
  switch (sort.field) {
    case "dueDate":
      return compareDue(a, b, sort.direction) || comparePriorityRank(a, b, "desc") || compareCreated(a, b, "asc");
    case "priority":
      return comparePriorityRank(a, b, sort.direction) || compareDue(a, b, "asc") || compareCreated(a, b, "asc");
    case "createdAt":
      return compareCreated(a, b, sort.direction);
    case "title":
      return compareTitle(a, b, sort.direction) || compareCreated(a, b, "asc");
  }
}

export function sortTasks(tasks: Task[], sort: TaskSort): Task[] {
  return [...tasks].sort((a, b) => Number(a.completed) - Number(b.completed) || compareBySort(a, b, sort));
}

export function applyTaskQuery(
  tasks: Task[],
  projects: Project[],
  query: TaskQuery,
  now: Date = new Date()
): Task[] {
  const projectsById = new Map(projects.map((project) => [project.id, project]));
  return sortTasks(
    tasks.filter((task) => matchesQuery(task, query, projectsById, now)),
    query.sort
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest src/utils/taskQuery`
Expected: PASS — `taskQuery.sort.test.ts` 12 tests, `taskQuery.filter.test.ts` 22 tests.

- [ ] **Step 5: Commit**

```bash
git add src/utils/taskQuery.ts src/utils/taskQuery.sort.test.ts
git commit -m "feat: add task sorting rules"
```

---

### Task 4: Today Selectors — Sorted Today List, Upcoming, Day Groups

**Files:**
- Modify: `src/utils/taskSelectors.ts`
- Modify: `src/utils/taskSelectors.test.ts` (append; the existing tests stay unchanged)

**Interfaces:**
- Consumes: `sortTasks`, `DEFAULT_TASK_QUERY` (Task 3); `daysFromToday` (Task 1).
- Produces: `selectTodayTasks(tasks, now?)` now returns its tasks in the default order; `selectUpcomingTasks(tasks: Task[], now?: Date, limit?: number): Task[]` (limit defaults to 5); `DayGroup { dateKey: string; tasks: Task[] }`; `groupByDueDate(tasks: Task[]): DayGroup[]` (groups consecutive same-date tasks, keeps order, skips undated). Tasks 10 and 11 consume these.

- [ ] **Step 1: Write the failing tests**

Change the import line of `src/utils/taskSelectors.test.ts` to:
```ts
import { getGreeting, groupByDueDate, selectTodayTasks, selectUpcomingTasks, summarizeToday } from "./taskSelectors";
```
and append (the file already defines `task`, `now` = Mon Sep 28 2026 14:00 and `doneAt`):
```ts
const ids = (tasks: Task[]) => tasks.map((t) => t.id);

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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/utils/taskSelectors`
Expected: FAIL — the order test gets stored order (`["done","evening","late"]`), and `selectUpcomingTasks`/`groupByDueDate` are not functions.

- [ ] **Step 3: Write the implementation**

Replace `src/utils/taskSelectors.ts`:
```ts
import type { Task } from "../types/task";
import { daysFromToday, isOverdue, toDateKey } from "./dateHelpers";
import { DEFAULT_TASK_QUERY, sortTasks } from "./taskQuery";

export function selectTodayTasks(tasks: Task[], now: Date = new Date()): Task[] {
  const todayKey = toDateKey(now);
  return sortTasks(
    tasks.filter(
      (task) => task.dueDate === todayKey || (!task.completed && isOverdue(task.dueDate, task.dueTime, now))
    ),
    DEFAULT_TASK_QUERY.sort
  );
}

export function selectUpcomingTasks(tasks: Task[], now: Date = new Date(), limit = 5): Task[] {
  return sortTasks(
    tasks.filter((task) => !task.completed && task.dueDate !== undefined && daysFromToday(task.dueDate, now) > 0),
    DEFAULT_TASK_QUERY.sort
  ).slice(0, limit);
}

export interface DayGroup {
  dateKey: string;
  tasks: Task[];
}

export function groupByDueDate(tasks: Task[]): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const task of tasks) {
    if (!task.dueDate) continue;
    const last = groups[groups.length - 1];
    if (last && last.dateKey === task.dueDate) {
      last.tasks.push(task);
    } else {
      groups.push({ dateKey: task.dueDate, tasks: [task] });
    }
  }
  return groups;
}

export function summarizeToday(
  tasks: Task[],
  now: Date = new Date()
): { dueToday: number; completedToday: number } {
  const todayKey = toDateKey(now);
  const dueToday = tasks.filter((task) => task.dueDate === todayKey);
  return { dueToday: dueToday.length, completedToday: dueToday.filter((task) => task.completed).length };
}

export function getGreeting(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return "Good morning.";
  if (hour < 18) return "Good afternoon.";
  return "Good evening.";
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest src/utils`
Expected: PASS — `taskSelectors.test.ts` 9 tests (5 existing + 4 new) and every other utils suite.

- [ ] **Step 5: Commit**

```bash
git add src/utils/taskSelectors.ts src/utils/taskSelectors.test.ts
git commit -m "feat: sort the Today list and add upcoming selectors"
```

---

### Task 5: Shared `Sheet`, and `Dropdown` on Top of It

**Files:**
- Create: `src/components/ui/Sheet.tsx`
- Test: `src/components/ui/Sheet.test.tsx`
- Modify: `src/components/ui/Dropdown.tsx` (use `Sheet` instead of its own `Modal`)
- Modify: `src/components/ui/Dropdown.test.tsx` (append one test)

**Interfaces:**
- Produces: `Sheet({ visible: boolean; title: string; onClose(): void; children: ReactNode; footer?: ReactNode; testID?: string })` — testIDs: container `testID` (default `"sheet"`), `${testID}-backdrop`, `${testID}-scroll`. Bottom padding is the device's bottom inset + 16. `Dropdown` keeps its props and testIDs and passes `testID={`${testID}-sheet`}` to its sheet. Task 8 consumes `Sheet`.

- [ ] **Step 1: Write the failing tests**

Create `src/components/ui/Sheet.test.tsx`:
```tsx
import { StyleSheet, Text } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Sheet } from "./Sheet";

describe("Sheet", () => {
  it("renders nothing while hidden", async () => {
    await render(
      <Sheet visible={false} title="Priority" onClose={jest.fn()}>
        <Text>Body</Text>
      </Sheet>
    );
    expect(screen.queryByText("Body")).toBeNull();
  });

  it("shows its title and scrollable content while visible", async () => {
    await render(
      <Sheet visible title="Priority" onClose={jest.fn()}>
        <Text>Body</Text>
      </Sheet>
    );
    expect(screen.getByText("Priority")).toBeTruthy();
    expect(screen.getByText("Body")).toBeTruthy();
    expect(screen.getByTestId("sheet-scroll")).toBeTruthy();
  });

  it("closes when the backdrop is pressed", async () => {
    const onClose = jest.fn();
    await render(
      <Sheet visible title="Priority" onClose={onClose}>
        <Text>Body</Text>
      </Sheet>
    );
    await fireEvent.press(screen.getByTestId("sheet-backdrop"));
    expect(onClose).toHaveBeenCalled();
  });

  it("pads its bottom for the device's safe area", async () => {
    const insetsMock = useSafeAreaInsets as jest.Mock;
    const original = insetsMock.getMockImplementation()!;
    insetsMock.mockImplementation(() => ({ top: 0, right: 0, bottom: 34, left: 0 }));
    try {
      await render(
        <Sheet visible title="Priority" onClose={jest.fn()}>
          <Text>Body</Text>
        </Sheet>
      );
      expect(StyleSheet.flatten(screen.getByTestId("sheet").props.style).paddingBottom).toBe(50);
    } finally {
      insetsMock.mockImplementation(original);
    }
  });

  it("renders a footer under the content", async () => {
    await render(
      <Sheet visible title="Priority" onClose={jest.fn()} footer={<Text>Done</Text>}>
        <Text>Body</Text>
      </Sheet>
    );
    expect(screen.getByText("Done")).toBeTruthy();
  });
});
```

Append to `src/components/ui/Dropdown.test.tsx` (inside its `describe`):
```tsx
  it("lists its options in a scrollable sheet, so long project lists still fit", async () => {
    await render(<Dropdown label="Project" value="personal" options={options} onChange={jest.fn()} testID="project" />);
    await fireEvent.press(screen.getByTestId("project"));
    expect(screen.getByTestId("project-sheet-scroll")).toBeTruthy();
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/components/ui/Sheet src/components/ui/Dropdown`
Expected: FAIL — "Cannot find module './Sheet'"; Dropdown's new test cannot find `project-sheet-scroll`.

- [ ] **Step 3: Write `Sheet`**

Create `src/components/ui/Sheet.tsx`:
```tsx
import type { ReactNode } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface SheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  testID?: string;
}

export function Sheet({ visible, title, onClose, children, footer, testID = "sheet" }: SheetProps) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 justify-end">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={onClose}
          className="absolute inset-0 bg-black/40"
          testID={`${testID}-backdrop`}
        />
        <View
          className="max-h-[70%] rounded-t-lg bg-surface pt-2 dark:bg-surface-dark"
          style={{ paddingBottom: insets.bottom + 16 }}
          testID={testID}
        >
          <Text
            accessibilityRole="header"
            className="px-4 py-3 text-xs font-medium uppercase text-text-secondary dark:text-text-secondary-dark"
          >
            {title}
          </Text>
          <ScrollView testID={`${testID}-scroll`}>{children}</ScrollView>
          {footer}
        </View>
      </View>
    </Modal>
  );
}
```

- [ ] **Step 4: Move `Dropdown` onto `Sheet`**

In `src/components/ui/Dropdown.tsx`:
- change the react-native import to `import { Keyboard, Pressable, Text, View } from "react-native";` and add `import { Sheet } from "./Sheet";`
- replace the whole `<Modal …>…</Modal>` element with:
```tsx
      <Sheet visible={open} title={label} onClose={() => setOpen(false)} testID={`${testID}-sheet`}>
        {options.map((option) => {
          const isSelected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityLabel={option.label}
              accessibilityState={{ selected: isSelected }}
              onPress={() => {
                onChange(option.value);
                setOpen(false);
              }}
              className="min-h-11 flex-row items-center gap-3 px-4"
              testID={`${testID}-option-${option.value}`}
            >
              {option.color ? (
                <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: option.color }} />
              ) : null}
              <Text className="flex-1 text-base text-text-primary dark:text-text-primary-dark">{option.label}</Text>
              {isSelected ? <Check size={18} color={palette.accent} /> : null}
            </Pressable>
          );
        })}
      </Sheet>
```
The trigger `Pressable` above it is unchanged.

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx jest src/components/ui/Sheet src/components/ui/Dropdown src/components/tasks/TaskForm`
Expected: PASS — Sheet 5, Dropdown 5, TaskForm 12 (TaskForm uses the Dropdown and must still pass unchanged).

- [ ] **Step 6: Commit**

```bash
git add src/components/ui/Sheet.tsx src/components/ui/Sheet.test.tsx src/components/ui/Dropdown.tsx src/components/ui/Dropdown.test.tsx
git commit -m "feat: add a shared bottom Sheet and move Dropdown onto it"
```

---

### Task 6: `SearchBar` and `SegmentedControl`

**Files:**
- Create: `src/components/ui/SearchBar.tsx`
- Create: `src/components/ui/SegmentedControl.tsx`
- Test: `src/components/ui/SearchBar.test.tsx`
- Test: `src/components/ui/SegmentedControl.test.tsx`

**Interfaces:**
- Produces: `SearchBar({ value: string; onChangeText(text: string); placeholder?: string; testID?: string })` — input `testID` (default `"search"`), clear button `${testID}-clear` shown only when there is text. `SegmentedControl<T extends string>({ options: { value: T; label: string }[]; value: T; onChange(value: T); accessibilityLabel: string; testID?: string })` — segments `${testID}-${value}` (default testID `"segmented"`), role `tab` with `selected` state. Task 9 consumes both.

- [ ] **Step 1: Write the failing tests**

Create `src/components/ui/SearchBar.test.tsx`:
```tsx
import { fireEvent, render, screen } from "@testing-library/react-native";
import { SearchBar } from "./SearchBar";

describe("SearchBar", () => {
  it("reports what the user types", async () => {
    const onChangeText = jest.fn();
    await render(<SearchBar value="" onChangeText={onChangeText} />);
    await fireEvent.changeText(screen.getByTestId("search"), "milk");
    expect(onChangeText).toHaveBeenCalledWith("milk");
  });

  it("hides the clear button while empty", async () => {
    await render(<SearchBar value="" onChangeText={jest.fn()} />);
    expect(screen.queryByTestId("search-clear")).toBeNull();
  });

  it("clears the text with the clear button", async () => {
    const onChangeText = jest.fn();
    await render(<SearchBar value="milk" onChangeText={onChangeText} />);
    await fireEvent.press(screen.getByTestId("search-clear"));
    expect(onChangeText).toHaveBeenCalledWith("");
  });
});
```

Create `src/components/ui/SegmentedControl.test.tsx`:
```tsx
import { fireEvent, render, screen } from "@testing-library/react-native";
import { SegmentedControl } from "./SegmentedControl";

const options = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
];

describe("SegmentedControl", () => {
  it("marks only the chosen segment as selected", async () => {
    await render(
      <SegmentedControl options={options} value="active" onChange={jest.fn()} accessibilityLabel="Status" testID="status" />
    );
    expect(screen.getByTestId("status-active").props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByTestId("status-all").props.accessibilityState).toMatchObject({ selected: false });
  });

  it("reports the pressed segment's value", async () => {
    const onChange = jest.fn();
    await render(
      <SegmentedControl options={options} value="all" onChange={onChange} accessibilityLabel="Status" testID="status" />
    );
    await fireEvent.press(screen.getByTestId("status-active"));
    expect(onChange).toHaveBeenCalledWith("active");
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/components/ui/SearchBar src/components/ui/SegmentedControl`
Expected: FAIL with "Cannot find module './SearchBar'" and "Cannot find module './SegmentedControl'"

- [ ] **Step 3: Write the implementations**

Create `src/components/ui/SearchBar.tsx`:
```tsx
import { Pressable, TextInput, View } from "react-native";
import { useColorScheme } from "nativewind";
import { Search, X } from "lucide-react-native";
import { colors } from "../../theme/colors";

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  testID?: string;
}

export function SearchBar({ value, onChangeText, placeholder = "Search tasks...", testID = "search" }: SearchBarProps) {
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  return (
    <View className="min-h-11 flex-row items-center gap-2 rounded-sm border border-border bg-surface pl-3 dark:border-border-dark dark:bg-surface-dark">
      <Search size={16} color={palette.textSecondary} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.textSecondary}
        accessibilityLabel="Search tasks"
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        className="flex-1 py-2 text-base text-text-primary dark:text-text-primary-dark"
        testID={testID}
      />
      {value ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          onPress={() => onChangeText("")}
          className="h-11 w-11 items-center justify-center"
          testID={`${testID}-clear`}
        >
          <X size={16} color={palette.textSecondary} />
        </Pressable>
      ) : null}
    </View>
  );
}
```

Create `src/components/ui/SegmentedControl.tsx`:
```tsx
import { Pressable, Text, View } from "react-native";

interface SegmentedControlProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
  testID?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
  testID = "segmented",
}: SegmentedControlProps<T>) {
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      className="flex-row rounded-sm border border-border p-0.5 dark:border-border-dark"
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            className={`min-h-11 flex-1 items-center justify-center rounded-sm ${selected ? "bg-accent" : ""}`}
            testID={`${testID}-${option.value}`}
          >
            <Text
              className={
                selected ? "text-sm font-medium text-white" : "text-sm text-text-secondary dark:text-text-secondary-dark"
              }
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
```
(The selected segment uses the light accent in both themes with white text — about 5.2:1, the same AA-safe pairing as the quick-add button.)

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest src/components/ui/SearchBar src/components/ui/SegmentedControl`
Expected: PASS, 5 tests (SearchBar 3, SegmentedControl 2).

- [ ] **Step 5: Commit**

```bash
git add src/components/ui/SearchBar.tsx src/components/ui/SearchBar.test.tsx src/components/ui/SegmentedControl.tsx src/components/ui/SegmentedControl.test.tsx
git commit -m "feat: add SearchBar and SegmentedControl"
```

---

### Task 7: `Chip` and `OptionList`

**Files:**
- Create: `src/components/ui/Chip.tsx`
- Create: `src/components/ui/OptionList.tsx`
- Test: `src/components/ui/Chip.test.tsx`
- Test: `src/components/ui/OptionList.test.tsx`

**Interfaces:**
- Produces: `Chip({ label: string; active: boolean; onPress(); onClear?(); accessibilityLabel: string; clearAccessibilityLabel?: string; testID: string })` — chip `testID`, clear button `${testID}-clear` (only when `active` and `onClear` given). `ListOption { value: string; label: string; color?: string }`; `OptionList({ options: ListOption[]; selected: string[]; onSelect(value: string); mode: "multiple" | "single"; testID: string })` — rows `${testID}-${value}`, role `checkbox` (multiple) or `radio` (single) with `checked` state. Task 8 consumes both.

- [ ] **Step 1: Write the failing tests**

Create `src/components/ui/Chip.test.tsx`:
```tsx
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Chip } from "./Chip";

describe("Chip", () => {
  it("shows its label and reports presses", async () => {
    const onPress = jest.fn();
    await render(<Chip label="Priority" active={false} onPress={onPress} accessibilityLabel="Priority filter" testID="chip" />);
    expect(screen.getByText("Priority")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("chip"));
    expect(onPress).toHaveBeenCalled();
  });

  it("exposes whether it is active", async () => {
    await render(<Chip label="High" active onPress={jest.fn()} accessibilityLabel="Priority filter" testID="chip" />);
    expect(screen.getByTestId("chip").props.accessibilityState).toMatchObject({ selected: true });
  });

  it("shows a clear button when active that clears without opening the chip", async () => {
    const onPress = jest.fn();
    const onClear = jest.fn();
    await render(
      <Chip label="High" active onPress={onPress} onClear={onClear} accessibilityLabel="Priority filter" testID="chip" />
    );
    await fireEvent.press(screen.getByTestId("chip-clear"));
    expect(onClear).toHaveBeenCalled();
    expect(onPress).not.toHaveBeenCalled();
  });

  it("never shows a clear button while inactive", async () => {
    await render(
      <Chip label="Priority" active={false} onPress={jest.fn()} onClear={jest.fn()} accessibilityLabel="Priority filter" testID="chip" />
    );
    expect(screen.queryByTestId("chip-clear")).toBeNull();
  });
});
```

Create `src/components/ui/OptionList.test.tsx`:
```tsx
import { fireEvent, render, screen } from "@testing-library/react-native";
import { OptionList } from "./OptionList";

const options = [
  { value: "low", label: "Low" },
  { value: "high", label: "High" },
];

describe("OptionList", () => {
  it("uses checkboxes in multiple mode and marks the selected ones", async () => {
    await render(<OptionList options={options} selected={["high"]} onSelect={jest.fn()} mode="multiple" testID="opt" />);
    const high = screen.getByTestId("opt-high");
    expect(high.props.accessibilityRole).toBe("checkbox");
    expect(high.props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByTestId("opt-low").props.accessibilityState).toMatchObject({ checked: false });
  });

  it("uses radio buttons in single mode", async () => {
    await render(<OptionList options={options} selected={["low"]} onSelect={jest.fn()} mode="single" testID="opt" />);
    expect(screen.getByTestId("opt-low").props.accessibilityRole).toBe("radio");
  });

  it("reports the pressed option", async () => {
    const onSelect = jest.fn();
    await render(<OptionList options={options} selected={[]} onSelect={onSelect} mode="multiple" testID="opt" />);
    await fireEvent.press(screen.getByTestId("opt-low"));
    expect(onSelect).toHaveBeenCalledWith("low");
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/components/ui/Chip src/components/ui/OptionList`
Expected: FAIL with "Cannot find module './Chip'" and "Cannot find module './OptionList'"

- [ ] **Step 3: Write the implementations**

Create `src/components/ui/Chip.tsx`:
```tsx
import { Pressable, Text, View } from "react-native";
import { useColorScheme } from "nativewind";
import { ChevronDown, X } from "lucide-react-native";
import { colors } from "../../theme/colors";

interface ChipProps {
  label: string;
  active: boolean;
  onPress: () => void;
  onClear?: () => void;
  accessibilityLabel: string;
  clearAccessibilityLabel?: string;
  testID: string;
}

export function Chip({
  label,
  active,
  onPress,
  onClear,
  accessibilityLabel,
  clearAccessibilityLabel,
  testID,
}: ChipProps) {
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  const showClear = active && onClear !== undefined;

  return (
    <View
      className={`min-h-11 flex-row items-center rounded-lg border ${
        active ? "border-accent bg-accent/10 dark:border-accent-dark" : "border-border dark:border-border-dark"
      }`}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ selected: active }}
        onPress={onPress}
        className={`min-h-11 flex-row items-center gap-1 pl-3 ${showClear ? "pr-1" : "pr-3"}`}
        testID={testID}
      >
        <Text
          className={
            active
              ? "text-sm font-medium text-text-primary dark:text-text-primary-dark"
              : "text-sm text-text-secondary dark:text-text-secondary-dark"
          }
        >
          {label}
        </Text>
        {showClear ? null : <ChevronDown size={14} color={palette.textSecondary} />}
      </Pressable>
      {showClear ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={clearAccessibilityLabel ?? `Clear ${label}`}
          onPress={onClear}
          className="h-11 w-11 items-center justify-center"
          testID={`${testID}-clear`}
        >
          <X size={14} color={palette.textPrimary} />
        </Pressable>
      ) : null}
    </View>
  );
}
```

Create `src/components/ui/OptionList.tsx`:
```tsx
import { Pressable, Text, View } from "react-native";
import { useColorScheme } from "nativewind";
import { Check } from "lucide-react-native";
import { colors } from "../../theme/colors";

export interface ListOption {
  value: string;
  label: string;
  color?: string;
}

interface OptionListProps {
  options: ListOption[];
  selected: string[];
  onSelect: (value: string) => void;
  mode: "multiple" | "single";
  testID: string;
}

export function OptionList({ options, selected, onSelect, mode, testID }: OptionListProps) {
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  return (
    <View accessibilityRole={mode === "single" ? "radiogroup" : undefined}>
      {options.map((option) => {
        const isSelected = selected.includes(option.value);
        return (
          <Pressable
            key={option.value}
            accessibilityRole={mode === "single" ? "radio" : "checkbox"}
            accessibilityLabel={option.label}
            accessibilityState={{ checked: isSelected }}
            onPress={() => onSelect(option.value)}
            className="min-h-11 flex-row items-center gap-3 px-4"
            testID={`${testID}-${option.value}`}
          >
            {option.color ? (
              <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: option.color }} />
            ) : null}
            <Text className="flex-1 text-base text-text-primary dark:text-text-primary-dark">{option.label}</Text>
            {isSelected ? <Check size={18} color={palette.accent} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest src/components/ui/Chip src/components/ui/OptionList`
Expected: PASS, 7 tests (Chip 4, OptionList 3).

- [ ] **Step 5: Commit**

```bash
git add src/components/ui/Chip.tsx src/components/ui/Chip.test.tsx src/components/ui/OptionList.tsx src/components/ui/OptionList.test.tsx
git commit -m "feat: add Chip and OptionList"
```

---

### Task 8: `TaskFilterBar` (Chip Row + Sheets)

**Files:**
- Create: `src/components/tasks/TaskFilterBar.tsx`
- Test: `src/components/tasks/TaskFilterBar.test.tsx`

**Interfaces:**
- Consumes: `Chip`, `OptionList` (Task 7), `Sheet` (Task 5), `TaskQuery`, `DeadlineFilter`, `SortField`, `SortDirection`, `DEFAULT_SORT_DIRECTION`, `toggleValue`, `countChipFilters`, `clearChipFilters` (Tasks 2–3), `PRIORITY_ORDER`, `getPriorityLabel`, `priorityColors`.
- Produces: `TaskFilterBar({ query: TaskQuery; projects: Project[]; onChange(query: TaskQuery) })`. testIDs: chips `filter-priority`, `filter-project`, `filter-deadline`, `filter-sort` (each chip's clear `…-clear`), row Clear `filter-clear`; sheets `priority-sheet`, `project-sheet`, `deadline-sheet`, `sort-sheet`; options `priority-option-<priority>`, `project-option-<id>`, `deadline-option-<filter|any>`, `sort-field-<field>`, `sort-direction-<asc|desc>`; Done button `filter-sheet-done`. Task 9 consumes it.

- [ ] **Step 1: Write the failing test**

Create `src/components/tasks/TaskFilterBar.test.tsx`:
```tsx
import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { defaultProjects } from "../../data/seedData";
import { DEFAULT_TASK_QUERY, type TaskQuery } from "../../utils/taskQuery";
import { TaskFilterBar } from "./TaskFilterBar";

function Harness({ initial, onChange }: { initial: TaskQuery; onChange: (query: TaskQuery) => void }) {
  const [query, setQuery] = useState(initial);
  return (
    <TaskFilterBar
      query={query}
      projects={defaultProjects}
      onChange={(next) => {
        setQuery(next);
        onChange(next);
      }}
    />
  );
}

async function renderBar(initial: Partial<TaskQuery> = {}) {
  const onChange = jest.fn();
  await render(<Harness initial={{ ...DEFAULT_TASK_QUERY, ...initial }} onChange={onChange} />);
  return onChange;
}

const lastQuery = (onChange: jest.Mock): TaskQuery => onChange.mock.calls[onChange.mock.calls.length - 1][0];

describe("TaskFilterBar", () => {
  it("shows neutral chips and the default sort when nothing is filtered", async () => {
    await renderBar();
    expect(screen.getByText("Priority")).toBeTruthy();
    expect(screen.getByText("Project")).toBeTruthy();
    expect(screen.getByText("Deadline")).toBeTruthy();
    expect(screen.getByText("Sort: Nearest deadline")).toBeTruthy();
    expect(screen.queryByTestId("filter-clear")).toBeNull();
  });

  it("summarizes chosen priorities on the chip and keeps the sheet open while toggling", async () => {
    const onChange = await renderBar({ priorities: ["high"] });
    expect(screen.getByText("High")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("filter-priority"));
    await fireEvent.press(screen.getByTestId("priority-option-urgent"));

    expect(lastQuery(onChange).priorities).toEqual(["high", "urgent"]);
    expect(screen.getByText("Urgent +1")).toBeTruthy();
    expect(screen.getByTestId("priority-sheet")).toBeTruthy();
  });

  it("summarizes chosen projects on the chip", async () => {
    const onChange = await renderBar({ projectIds: ["coding"] });
    expect(screen.getByText("Coding")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("filter-project"));
    await fireEvent.press(screen.getByTestId("project-option-kuliah"));

    expect(lastQuery(onChange).projectIds).toEqual(["coding", "kuliah"]);
    expect(screen.getByText("2 projects")).toBeTruthy();
  });

  it("picks one deadline and closes its sheet", async () => {
    const onChange = await renderBar();
    await fireEvent.press(screen.getByTestId("filter-deadline"));
    await fireEvent.press(screen.getByTestId("deadline-option-thisWeek"));

    expect(lastQuery(onChange).deadline).toBe("thisWeek");
    expect(screen.getByText("This week")).toBeTruthy();
    expect(screen.queryByTestId("deadline-sheet")).toBeNull();
  });

  it("'Any deadline' clears the deadline", async () => {
    const onChange = await renderBar({ deadline: "today" });
    await fireEvent.press(screen.getByTestId("filter-deadline"));
    await fireEvent.press(screen.getByTestId("deadline-option-any"));

    expect(lastQuery(onChange).deadline).toBeNull();
    expect(screen.getByText("Deadline")).toBeTruthy();
  });

  it("clears just one filter with that chip's ×", async () => {
    const onChange = await renderBar({ priorities: ["high"], projectIds: ["coding"] });
    await fireEvent.press(screen.getByTestId("filter-priority-clear"));

    expect(lastQuery(onChange)).toMatchObject({ priorities: [], projectIds: ["coding"] });
  });

  it("Clear removes priority, project and deadline but keeps search, status and sort", async () => {
    const onChange = await renderBar({
      search: "x",
      status: "active",
      priorities: ["high"],
      projectIds: ["coding"],
      deadline: "today",
      sort: { field: "title", direction: "asc" },
    });
    await fireEvent.press(screen.getByTestId("filter-clear"));

    expect(lastQuery(onChange)).toEqual({
      search: "x",
      status: "active",
      priorities: [],
      projectIds: [],
      deadline: null,
      sort: { field: "title", direction: "asc" },
    });
  });

  it("choosing a sort field applies that field's default direction", async () => {
    const onChange = await renderBar();
    await fireEvent.press(screen.getByTestId("filter-sort"));
    await fireEvent.press(screen.getByTestId("sort-field-priority"));

    expect(lastQuery(onChange).sort).toEqual({ field: "priority", direction: "desc" });
    expect(screen.getByText("Sort: Highest priority")).toBeTruthy();
    expect(screen.getByTestId("sort-direction-desc").props.accessibilityState).toMatchObject({ checked: true });
  });

  it("choosing the other order flips the direction", async () => {
    const onChange = await renderBar({ sort: { field: "priority", direction: "desc" } });
    await fireEvent.press(screen.getByTestId("filter-sort"));
    await fireEvent.press(screen.getByTestId("sort-direction-asc"));

    expect(lastQuery(onChange).sort).toEqual({ field: "priority", direction: "asc" });
    expect(screen.getByText("Sort: Lowest priority")).toBeTruthy();
  });

  it("Done closes a multi-select sheet", async () => {
    await renderBar();
    await fireEvent.press(screen.getByTestId("filter-priority"));
    await fireEvent.press(screen.getByTestId("filter-sheet-done"));

    expect(screen.queryByTestId("priority-sheet")).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/components/tasks/TaskFilterBar`
Expected: FAIL with "Cannot find module './TaskFilterBar'"

- [ ] **Step 3: Write the implementation**

Create `src/components/tasks/TaskFilterBar.tsx`:
```tsx
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import type { Project } from "../../types/project";
import type { Priority } from "../../types/task";
import { priorityColors } from "../../theme/colors";
import { PRIORITY_ORDER, getPriorityLabel } from "../../utils/priorityHelpers";
import {
  DEFAULT_SORT_DIRECTION,
  clearChipFilters,
  countChipFilters,
  toggleValue,
  type DeadlineFilter,
  type SortDirection,
  type SortField,
  type TaskQuery,
} from "../../utils/taskQuery";
import { Chip } from "../ui/Chip";
import { OptionList } from "../ui/OptionList";
import { Sheet } from "../ui/Sheet";

type OpenSheet = "priority" | "project" | "deadline" | "sort" | null;

const DEADLINE_ORDER: DeadlineFilter[] = ["today", "tomorrow", "thisWeek", "upcoming", "noDeadline", "overdue"];
const DEADLINE_LABELS: Record<DeadlineFilter, string> = {
  today: "Today",
  tomorrow: "Tomorrow",
  thisWeek: "This week",
  upcoming: "Upcoming",
  noDeadline: "No deadline",
  overdue: "Overdue",
};

const SORT_FIELDS: SortField[] = ["dueDate", "priority", "createdAt", "title"];
const SORT_FIELD_LABELS: Record<SortField, string> = {
  dueDate: "Due date",
  priority: "Priority",
  createdAt: "Created date",
  title: "Alphabetical",
};
const DIRECTION_LABELS: Record<SortField, Record<SortDirection, string>> = {
  dueDate: { asc: "Nearest first", desc: "Latest first" },
  priority: { desc: "Highest first", asc: "Lowest first" },
  createdAt: { desc: "Newest first", asc: "Oldest first" },
  title: { asc: "A–Z", desc: "Z–A" },
};
const SORT_CHIP_LABELS: Record<SortField, Record<SortDirection, string>> = {
  dueDate: { asc: "Nearest deadline", desc: "Latest deadline" },
  priority: { desc: "Highest priority", asc: "Lowest priority" },
  createdAt: { desc: "Newest", asc: "Oldest" },
  title: { asc: "A–Z", desc: "Z–A" },
};

// Low → Urgent, matching the task form's priority row.
const PRIORITY_CHOICES: Priority[] = [...PRIORITY_ORDER].reverse();

function chosenPriorities(priorities: Priority[]): Priority[] {
  return PRIORITY_ORDER.filter((priority) => priorities.includes(priority));
}

function priorityChipLabel(priorities: Priority[]): string {
  const chosen = chosenPriorities(priorities);
  if (chosen.length === 0) return "Priority";
  const first = getPriorityLabel(chosen[0]);
  return chosen.length === 1 ? first : `${first} +${chosen.length - 1}`;
}

function projectChipLabel(projectIds: string[], projects: Project[]): string {
  if (projectIds.length === 0) return "Project";
  if (projectIds.length === 1) return projects.find((project) => project.id === projectIds[0])?.name ?? "1 project";
  return `${projectIds.length} projects`;
}

interface TaskFilterBarProps {
  query: TaskQuery;
  projects: Project[];
  onChange: (query: TaskQuery) => void;
}

export function TaskFilterBar({ query, projects, onChange }: TaskFilterBarProps) {
  const [openSheet, setOpenSheet] = useState<OpenSheet>(null);
  const close = () => setOpenSheet(null);

  const priorityNames = chosenPriorities(query.priorities).map(getPriorityLabel).join(", ");
  const projectNames = projects
    .filter((project) => query.projectIds.includes(project.id))
    .map((project) => project.name)
    .join(", ");
  const sortLabel = SORT_CHIP_LABELS[query.sort.field][query.sort.direction];
  const directions: SortDirection[] = DEFAULT_SORT_DIRECTION[query.sort.field] === "asc" ? ["asc", "desc"] : ["desc", "asc"];

  const doneButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Done"
      onPress={close}
      className="mx-4 mt-2 min-h-11 items-center justify-center rounded-lg bg-accent"
      testID="filter-sheet-done"
    >
      <Text className="text-base font-medium text-white">Done</Text>
    </Pressable>
  );

  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="items-center gap-2 py-2"
      >
        <Chip
          label={priorityChipLabel(query.priorities)}
          active={query.priorities.length > 0}
          onPress={() => setOpenSheet("priority")}
          onClear={() => onChange({ ...query, priorities: [] })}
          accessibilityLabel={`Priority filter: ${priorityNames || "any"}`}
          clearAccessibilityLabel="Clear priority filter"
          testID="filter-priority"
        />
        <Chip
          label={projectChipLabel(query.projectIds, projects)}
          active={query.projectIds.length > 0}
          onPress={() => setOpenSheet("project")}
          onClear={() => onChange({ ...query, projectIds: [] })}
          accessibilityLabel={`Project filter: ${projectNames || "any"}`}
          clearAccessibilityLabel="Clear project filter"
          testID="filter-project"
        />
        <Chip
          label={query.deadline ? DEADLINE_LABELS[query.deadline] : "Deadline"}
          active={query.deadline !== null}
          onPress={() => setOpenSheet("deadline")}
          onClear={() => onChange({ ...query, deadline: null })}
          accessibilityLabel={`Deadline filter: ${query.deadline ? DEADLINE_LABELS[query.deadline] : "any"}`}
          clearAccessibilityLabel="Clear deadline filter"
          testID="filter-deadline"
        />
        <Chip
          label={`Sort: ${sortLabel}`}
          active={false}
          onPress={() => setOpenSheet("sort")}
          accessibilityLabel={`Sort: ${sortLabel}`}
          testID="filter-sort"
        />
        {countChipFilters(query) > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear filters"
            onPress={() => onChange(clearChipFilters(query))}
            className="min-h-11 justify-center px-2"
            testID="filter-clear"
          >
            <Text className="text-sm font-medium text-accent dark:text-accent-dark">Clear</Text>
          </Pressable>
        ) : null}
      </ScrollView>

      <Sheet visible={openSheet === "priority"} title="Priority" onClose={close} footer={doneButton} testID="priority-sheet">
        <OptionList
          mode="multiple"
          options={PRIORITY_CHOICES.map((priority) => ({
            value: priority,
            label: getPriorityLabel(priority),
            color: priorityColors[priority],
          }))}
          selected={query.priorities}
          onSelect={(value) => onChange({ ...query, priorities: toggleValue(query.priorities, value as Priority) })}
          testID="priority-option"
        />
      </Sheet>

      <Sheet visible={openSheet === "project"} title="Project" onClose={close} footer={doneButton} testID="project-sheet">
        <OptionList
          mode="multiple"
          options={projects.map((project) => ({ value: project.id, label: project.name, color: project.color }))}
          selected={query.projectIds}
          onSelect={(value) => onChange({ ...query, projectIds: toggleValue(query.projectIds, value) })}
          testID="project-option"
        />
      </Sheet>

      <Sheet visible={openSheet === "deadline"} title="Deadline" onClose={close} testID="deadline-sheet">
        <OptionList
          mode="single"
          options={[
            { value: "any", label: "Any deadline" },
            ...DEADLINE_ORDER.map((deadline) => ({ value: deadline, label: DEADLINE_LABELS[deadline] })),
          ]}
          selected={[query.deadline ?? "any"]}
          onSelect={(value) => {
            onChange({ ...query, deadline: value === "any" ? null : (value as DeadlineFilter) });
            close();
          }}
          testID="deadline-option"
        />
      </Sheet>

      <Sheet visible={openSheet === "sort"} title="Sort by" onClose={close} footer={doneButton} testID="sort-sheet">
        <OptionList
          mode="single"
          options={SORT_FIELDS.map((field) => ({ value: field, label: SORT_FIELD_LABELS[field] }))}
          selected={[query.sort.field]}
          onSelect={(value) => {
            const field = value as SortField;
            onChange({ ...query, sort: { field, direction: DEFAULT_SORT_DIRECTION[field] } });
          }}
          testID="sort-field"
        />
        <Text className="px-4 pb-1 pt-4 text-xs font-medium uppercase text-text-secondary dark:text-text-secondary-dark">
          Order
        </Text>
        <OptionList
          mode="single"
          options={directions.map((direction) => ({
            value: direction,
            label: DIRECTION_LABELS[query.sort.field][direction],
          }))}
          selected={[query.sort.direction]}
          onSelect={(value) => onChange({ ...query, sort: { ...query.sort, direction: value as SortDirection } })}
          testID="sort-direction"
        />
      </Sheet>
    </View>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/components/tasks/TaskFilterBar`
Expected: PASS, 10 tests.

- [ ] **Step 5: Commit**

```bash
git add src/components/tasks/TaskFilterBar.tsx src/components/tasks/TaskFilterBar.test.tsx
git commit -m "feat: add the filter and sort chip row"
```

---

### Task 9: Tasks Tab — Search, Status, Chips, Filtered List

**Files:**
- Modify: `app/(tabs)/tasks.tsx`
- Modify: `src/__tests__/routes/tasks-tab.test.tsx` (append tests; add one import)

**Interfaces:**
- Consumes: `SearchBar`, `SegmentedControl` (Task 6), `TaskFilterBar` (Task 8), `DEFAULT_TASK_QUERY`, `applyTaskQuery`, `clearAllFilters`, `StatusFilter`, `TaskQuery` (Tasks 2–3), existing `TaskList`, `EmptyState`, `LoadErrorMessage`, `useNow`.
- Produces: the finished Tasks tab. Status segments are `status-all|active|completed|overdue`.

- [ ] **Step 1: Write the failing tests**

In `src/__tests__/routes/tasks-tab.test.tsx`, add this import next to the others:
```tsx
import { toDateKey } from "../../utils/dateHelpers";
```
then add these helpers below `buildTask` and these tests inside the `describe("Tasks tab", …)` block:
```tsx
function dayOffsetKey(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

function seededTasks(): Task[] {
  return [
    buildTask({ id: "t1", title: "Design dashboard", projectId: "coding", priority: "high", dueDate: dayOffsetKey(2) }),
    buildTask({ id: "t2", title: "Buy milk", projectId: "personal", priority: "low", dueDate: dayOffsetKey(1) }),
    buildTask({ id: "t3", title: "Essay draft", projectId: "kuliah", priority: "urgent" }),
    buildTask({
      id: "t4",
      title: "Old report",
      projectId: "kerja",
      dueDate: dayOffsetKey(0),
      completed: true,
      completedAt: "2026-09-20T01:00:00.000Z",
    }),
  ];
}

function rowIds(): string[] {
  return screen.queryAllByTestId(/^task-item-/).map((row) => row.props.testID);
}
```
```tsx
  it("lists tasks nearest deadline first, undated after them, and completed last", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify(seededTasks()));
    await renderWithProviders(<TasksScreen />);
    await screen.findByText("Buy milk");

    expect(rowIds()).toEqual(["task-item-t2", "task-item-t1", "task-item-t3", "task-item-t4"]);
  });

  it("narrows the list as you type, including by project name", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify(seededTasks()));
    await renderWithProviders(<TasksScreen />);
    await screen.findByText("Buy milk");

    await fireEvent.changeText(screen.getByTestId("search"), "Kuliah");

    expect(rowIds()).toEqual(["task-item-t3"]);
  });

  it("shows only the chosen status", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify(seededTasks()));
    await renderWithProviders(<TasksScreen />);
    await screen.findByText("Buy milk");

    await fireEvent.press(screen.getByTestId("status-completed"));

    expect(rowIds()).toEqual(["task-item-t4"]);
  });

  it("filters by priority from the chip row", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify(seededTasks()));
    await renderWithProviders(<TasksScreen />);
    await screen.findByText("Buy milk");

    await fireEvent.press(screen.getByTestId("filter-priority"));
    await fireEvent.press(screen.getByTestId("priority-option-urgent"));
    await fireEvent.press(screen.getByTestId("filter-sheet-done"));

    expect(rowIds()).toEqual(["task-item-t3"]);
  });

  it("says nothing matches, and Clear filters brings every task back", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify(seededTasks()));
    await renderWithProviders(<TasksScreen />);
    await screen.findByText("Buy milk");

    await fireEvent.changeText(screen.getByTestId("search"), "zzz");
    expect(screen.getByText("No tasks match.")).toBeTruthy();
    expect(screen.queryByText("No tasks yet.")).toBeNull();

    await fireEvent.press(screen.getByTestId("empty-state-action"));

    expect(rowIds()).toHaveLength(4);
    expect(screen.getByTestId("search").props.value).toBe("");
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/__tests__/routes/tasks-tab`
Expected: FAIL — the ordering test gets stored order, and the search/status/chip tests cannot find `search`, `status-completed` or `filter-priority`.

- [ ] **Step 3: Write the route**

Replace `app/(tabs)/tasks.tsx`:
```tsx
import { useState } from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { TaskFilterBar } from "../../src/components/tasks/TaskFilterBar";
import { TaskList } from "../../src/components/tasks/TaskList";
import { EmptyState } from "../../src/components/ui/EmptyState";
import { LoadErrorMessage } from "../../src/components/ui/LoadErrorMessage";
import { SearchBar } from "../../src/components/ui/SearchBar";
import { SegmentedControl } from "../../src/components/ui/SegmentedControl";
import { useNow } from "../../src/hooks/useNow";
import { useProjects } from "../../src/hooks/useProjects";
import { useTasks } from "../../src/hooks/useTasks";
import {
  DEFAULT_TASK_QUERY,
  applyTaskQuery,
  clearAllFilters,
  type StatusFilter,
  type TaskQuery,
} from "../../src/utils/taskQuery";

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "overdue", label: "Overdue" },
];

export default function TasksScreen() {
  const router = useRouter();
  const { tasks, isLoaded, loadError, toggleComplete } = useTasks();
  const { projects } = useProjects();
  const now = useNow();
  // Kept while switching tabs (tab screens stay mounted); reset on restart (§5).
  const [query, setQuery] = useState<TaskQuery>(DEFAULT_TASK_QUERY);
  const visibleTasks = applyTaskQuery(tasks, projects, query, now);

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-bg px-4 pt-4 dark:bg-bg-dark">
      <Text className="text-2xl font-semibold text-text-primary dark:text-text-primary-dark">Tasks</Text>
      <View className="mt-3 gap-3">
        <SearchBar value={query.search} onChangeText={(search) => setQuery((current) => ({ ...current, search }))} />
        <SegmentedControl
          options={STATUS_OPTIONS}
          value={query.status}
          onChange={(status) => setQuery((current) => ({ ...current, status }))}
          accessibilityLabel="Task status"
          testID="status"
        />
      </View>
      <TaskFilterBar query={query} projects={projects} onChange={setQuery} />
      <View className="flex-1">
        {loadError ? (
          <LoadErrorMessage />
        ) : isLoaded ? (
          <TaskList
            tasks={visibleTasks}
            projects={projects}
            now={now}
            onToggle={toggleComplete}
            onPressTask={(id) => router.push(`/task/${id}`)}
            emptyState={
              tasks.length === 0 ? (
                <EmptyState
                  title="No tasks yet."
                  message="Create your first task to get started."
                  actionLabel="Add Task"
                  onAction={() => router.push("/quick-add")}
                />
              ) : (
                <EmptyState
                  title="No tasks match."
                  message="Try a different search or filter."
                  actionLabel="Clear filters"
                  onAction={() => setQuery((current) => clearAllFilters(current))}
                />
              )
            }
          />
        ) : null}
      </View>
    </SafeAreaView>
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest src/__tests__/routes/tasks-tab`
Expected: PASS, 9 tests (4 existing + 5 new).

- [ ] **Step 5: Commit**

```bash
git add "app/(tabs)/tasks.tsx" src/__tests__/routes/tasks-tab.test.tsx
git commit -m "feat: search, filter and sort on the Tasks tab"
```

---

### Task 10: `UpcomingList`, and a Footer Slot on `TaskList`

**Files:**
- Create: `src/components/tasks/UpcomingList.tsx`
- Test: `src/components/tasks/UpcomingList.test.tsx`
- Modify: `src/components/tasks/TaskList.tsx` (add `footer`)
- Modify: `src/components/tasks/TaskList.test.tsx` (append two tests)

**Interfaces:**
- Consumes: `groupByDueDate` (Task 4), `formatDayHeading` (Task 1).
- Produces: `UpcomingList({ tasks: Task[]; projects: Project[]; now: Date; onPressTask(id: string) })` — renders nothing for an empty list; rows `upcoming-${id}`; container `testID="upcoming"`. `TaskList` gains `footer?: ReactElement`, rendered after the rows (as the `FlatList` footer) and also after the empty state. Task 11 consumes both.

- [ ] **Step 1: Write the failing tests**

Create `src/components/tasks/UpcomingList.test.tsx`:
```tsx
import { fireEvent, render, screen } from "@testing-library/react-native";
import { defaultProjects } from "../../data/seedData";
import type { Task } from "../../types/task";
import { UpcomingList } from "./UpcomingList";

const now = new Date(2026, 8, 28, 9, 0); // Monday

function task(overrides: Partial<Task>): Task {
  return {
    id: "t",
    title: "Task",
    completed: false,
    priority: "medium",
    projectId: "coding",
    createdAt: "2026-09-01T00:00:00.000Z",
    completedAt: null,
    ...overrides,
  };
}

const upcoming = [
  task({ id: "a", title: "Revise schema", dueDate: "2026-09-29", dueTime: "09:00" }),
  task({ id: "b", title: "Bimbingan skripsi", dueDate: "2026-09-29", dueTime: "11:00", projectId: "kuliah" }),
  task({ id: "c", title: "Design mobile app", dueDate: "2026-10-02" }),
];

describe("UpcomingList", () => {
  it("renders nothing when there is nothing upcoming", async () => {
    const result = await render(
      <UpcomingList tasks={[]} projects={defaultProjects} now={now} onPressTask={jest.fn()} />
    );
    expect(result.toJSON()).toBeNull();
  });

  it("groups tasks under day headings, in order", async () => {
    await render(<UpcomingList tasks={upcoming} projects={defaultProjects} now={now} onPressTask={jest.fn()} />);
    expect(screen.getByText("Upcoming")).toBeTruthy();
    expect(screen.getByText("Tomorrow")).toBeTruthy();
    expect(screen.getByText("Fri, 2 Oct")).toBeTruthy();
    expect(screen.getAllByTestId(/^upcoming-/).map((row) => row.props.testID)).toEqual([
      "upcoming-a",
      "upcoming-b",
      "upcoming-c",
    ]);
  });

  it("shows the time, describes the row for screen readers, and opens the task", async () => {
    const onPressTask = jest.fn();
    await render(<UpcomingList tasks={upcoming} projects={defaultProjects} now={now} onPressTask={onPressTask} />);
    expect(screen.getByText("09:00")).toBeTruthy();
    expect(screen.getByTestId("upcoming-a").props.accessibilityLabel).toBe("Revise schema, Tomorrow at 09:00, Coding");

    await fireEvent.press(screen.getByTestId("upcoming-a"));

    expect(onPressTask).toHaveBeenCalledWith("a");
  });
});
```

Append to `src/components/tasks/TaskList.test.tsx` (inside its `describe`):
```tsx
  it("renders a footer after the rows", async () => {
    await render(
      <TaskList
        tasks={[buildTask({ id: "a", title: "Buy milk" })]}
        projects={defaultProjects}
        onToggle={jest.fn()}
        onPressTask={jest.fn()}
        emptyState={<Text>Nothing here</Text>}
        footer={<Text>Footer block</Text>}
      />
    );
    expect(screen.getByText("Footer block")).toBeTruthy();
  });

  it("still renders the footer when the list is empty", async () => {
    await render(
      <TaskList
        tasks={[]}
        projects={defaultProjects}
        onToggle={jest.fn()}
        onPressTask={jest.fn()}
        emptyState={<Text>Nothing here</Text>}
        footer={<Text>Footer block</Text>}
      />
    );
    expect(screen.getByText("Nothing here")).toBeTruthy();
    expect(screen.getByText("Footer block")).toBeTruthy();
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/components/tasks/UpcomingList src/components/tasks/TaskList`
Expected: FAIL — "Cannot find module './UpcomingList'"; the two footer tests cannot find "Footer block".

- [ ] **Step 3: Write the implementations**

In `src/components/tasks/TaskList.tsx`:
- change the first import to `import type { ReactElement, ReactNode } from "react";`
- add `footer?: ReactElement;` to `TaskListProps` and `footer` to the destructured props
- replace the empty-list line with:
```tsx
  if (tasks.length === 0) {
    return (
      <>
        {emptyState}
        {footer}
      </>
    );
  }
```
- add `ListFooterComponent={footer}` to the `FlatList`.

Create `src/components/tasks/UpcomingList.tsx`:
```tsx
import { Pressable, Text, View } from "react-native";
import { useColorScheme } from "nativewind";
import type { Project } from "../../types/project";
import type { Task } from "../../types/task";
import { colors } from "../../theme/colors";
import { formatDayHeading } from "../../utils/dateHelpers";
import { groupByDueDate } from "../../utils/taskSelectors";

interface UpcomingListProps {
  tasks: Task[];
  projects: Project[];
  now: Date;
  onPressTask: (id: string) => void;
}

export function UpcomingList({ tasks, projects, now, onPressTask }: UpcomingListProps) {
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  if (tasks.length === 0) return null;
  const projectsById = new Map(projects.map((project) => [project.id, project]));

  return (
    <View className="mt-6 pb-6" testID="upcoming">
      <Text
        accessibilityRole="header"
        className="text-xs font-medium uppercase tracking-wide text-text-secondary dark:text-text-secondary-dark"
      >
        Upcoming
      </Text>
      {groupByDueDate(tasks).map((group) => {
        const heading = formatDayHeading(group.dateKey, now);
        return (
          <View key={group.dateKey} className="mt-3">
            <Text className="text-sm font-medium text-text-primary dark:text-text-primary-dark">{heading}</Text>
            {group.tasks.map((task) => {
              const project = projectsById.get(task.projectId);
              const when = task.dueTime ? `${heading} at ${task.dueTime}` : heading;
              return (
                <Pressable
                  key={task.id}
                  accessibilityRole="button"
                  accessibilityLabel={[task.title, when, project?.name].filter(Boolean).join(", ")}
                  accessibilityHint="Opens the editor"
                  onPress={() => onPressTask(task.id)}
                  className="min-h-11 flex-row items-center gap-3"
                  testID={`upcoming-${task.id}`}
                >
                  <Text className="w-12 text-xs text-text-secondary dark:text-text-secondary-dark">
                    {task.dueTime ?? ""}
                  </Text>
                  <View
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: project?.color ?? palette.textSecondary }}
                  />
                  <Text numberOfLines={1} className="flex-1 text-sm text-text-primary dark:text-text-primary-dark">
                    {task.title}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest src/components/tasks/UpcomingList src/components/tasks/TaskList`
Expected: PASS — UpcomingList 3, TaskList 5 (3 existing + 2 new).

- [ ] **Step 5: Commit**

```bash
git add src/components/tasks/UpcomingList.tsx src/components/tasks/UpcomingList.test.tsx src/components/tasks/TaskList.tsx src/components/tasks/TaskList.test.tsx
git commit -m "feat: add the Upcoming list and a footer slot on TaskList"
```

---

### Task 11: Today Tab — Sorted List and Upcoming Block

**Files:**
- Modify: `app/(tabs)/index.tsx`
- Modify: `src/__tests__/routes/today-tab.test.tsx` (rewrite one existing test, append three)

**Interfaces:**
- Consumes: `selectTodayTasks` (now sorted), `selectUpcomingTasks` (Task 4), `UpcomingList`, `TaskList.footer` (Task 10).
- Produces: the finished Today tab.

- [ ] **Step 1: Write the failing tests**

In `src/__tests__/routes/today-tab.test.tsx`, add below `dayOffsetKey`:
```tsx
function rowIds(): string[] {
  return screen.queryAllByTestId(/^task-item-/).map((row) => row.props.testID);
}
```
Replace the whole existing test `it("lists today's tasks and open overdue ones only", …)` with this version — the Upcoming block will now also show "Tomorrow task", so the check must look at the Today rows themselves:
```tsx
  it("lists today's tasks and open overdue ones only", async () => {
    await renderWithProviders(<TodayScreen />);
    await screen.findByText("Study Python");

    expect(rowIds().sort()).toEqual(["task-item-a", "task-item-b", "task-item-c"]);
  });
```
and append inside the `describe`:
```tsx
  it("orders today's list nearest deadline first, with done tasks last", async () => {
    await renderWithProviders(<TodayScreen />);
    await screen.findByText("Study Python");

    expect(rowIds()).toEqual(["task-item-c", "task-item-a", "task-item-b"]);
  });

  it("shows open tasks due later in Upcoming, never in the Today list", async () => {
    await renderWithProviders(<TodayScreen />);
    await screen.findByText("Study Python");

    expect(screen.getByTestId("upcoming-e")).toBeTruthy();
    expect(screen.getByText("Tomorrow")).toBeTruthy();
    expect(screen.queryByTestId("task-item-e")).toBeNull();
    for (const id of ["a", "b", "c", "d", "f"]) {
      expect(screen.queryByTestId(`upcoming-${id}`)).toBeNull();
    }
  });

  it("shows the Upcoming block even when nothing is due today", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify([buildTask({ id: "e", title: "Tomorrow task", dueDate: dayOffsetKey(1) })]));

    await renderWithProviders(<TodayScreen />);

    expect(await screen.findByText("Nothing due today.")).toBeTruthy();
    expect(screen.getByTestId("upcoming-e")).toBeTruthy();
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/__tests__/routes/today-tab`
Expected: FAIL — the two Upcoming tests cannot find `upcoming-e`. (The rewritten list test and the ordering test pass already: `selectTodayTasks` was sorted in Task 4, so they pin behavior rather than drive it.)

- [ ] **Step 3: Write the route**

In `app/(tabs)/index.tsx`:
- add `import { UpcomingList } from "../../src/components/tasks/UpcomingList";`
- change the selector import to `import { getGreeting, selectTodayTasks, selectUpcomingTasks, summarizeToday } from "../../src/utils/taskSelectors";`
- replace the `<TaskList … />` element with:
```tsx
            <TaskList
              tasks={selectTodayTasks(tasks, now)}
              projects={projects}
              now={now}
              onToggle={toggleComplete}
              onPressTask={(id) => router.push(`/task/${id}`)}
              emptyState={
                <EmptyState
                  title="Nothing due today."
                  message="Tasks due today, and any that are overdue, show up here."
                  actionLabel="Add Task"
                  onAction={() => router.push("/quick-add")}
                />
              }
              footer={
                <UpcomingList
                  tasks={selectUpcomingTasks(tasks, now)}
                  projects={projects}
                  now={now}
                  onPressTask={(id) => router.push(`/task/${id}`)}
                />
              }
            />
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest src/__tests__/routes/today-tab`
Expected: PASS, 7 tests.

- [ ] **Step 5: Whole-project verification**

Run: `npx tsc --noEmit`
Expected: no errors.

Run: `npm test -- --watchAll=false`
Expected: PASS — every suite from Phases 1–3a green.

Run: `npx expo export --platform android` (then delete `dist/`)
Expected: bundle exports with no resolution/syntax errors.

- [ ] **Step 6: Manual device check (needs a person with a phone, tablet or simulator)**

`npx expo start`. On a phone, and a tablet if available, in light and dark mode:
- type in the search bar, including a project name
- switch status tabs
- open each chip's sheet (Priority, Project, Deadline, Sort) and check it sits above the home indicator or navigation bar and scrolls
- confirm the chip row scrolls sideways and the active chips show × and Clear
- reach "No tasks match." and use Clear filters
- check the Upcoming block on Today groups tasks under "Tomorrow" and later days
- switch tabs and back: filters are still set; restart the app: filters are back to default

- [ ] **Step 7: Commit**

```bash
git add "app/(tabs)/index.tsx" src/__tests__/routes/today-tab.test.tsx
git commit -m "feat: sorted Today list with an Upcoming block"
```

---

## Out of Scope for This Plan

- Creating/editing your own projects, project icons, the Settings screen, and the tablet sidebar's project list — **Phase 3b**.
- Opening the Tasks tab pre-filtered to one project from elsewhere (the tablet sidebar) — Phase 3b, via a route parameter the Tasks screen will read.
- Tablet two-pane layout, animations, toasts, loading skeletons — Phase 5.
