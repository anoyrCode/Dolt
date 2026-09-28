# Todo App — Phase 2a: Task & Project Data Layer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the persisted data layer for tasks and projects — types, AsyncStorage-backed storage, and Context+useReducer state — with no UI yet. Phase 2b builds the CRUD screens on top of this.

**Architecture:** `types/` defines the `Task`/`Project` shapes from the spec. `storage/*Storage.ts` wraps AsyncStorage behind a `getAll`/`saveAll` pair per entity — the single seam Phase 4+ would replace with a REST API without touching state or UI. `TasksContext`/`ProjectsContext` each own one `useReducer`/`useState`-backed provider, load from storage on mount, and write back through a serialized write queue so out-of-order AsyncStorage resolution can never silently drop a write.

**Tech Stack:** TypeScript, React Context + `useReducer`, `@react-native-async-storage/async-storage` (already installed in Phase 1), Jest + `@testing-library/react-native` (already configured in Phase 1, including the leaf-module mock pattern and async `render`/`renderHook` APIs).

**Spec:** [prd.md](../../../prd.md) §3.1–§3.4 (Create/Edit/Delete/Complete Task), §3.7 (Project), §24 (Component Architecture: `types/`, `storage/`, `context/`, `hooks/`, `data/seedData.ts`), §25 (Task Data Structure), §26 (Contribution Data — why `completedAt` semantics matter now even though Phase 4 doesn't exist yet).

## Global Constraints

- `Task` shape matches §25 exactly: `id, title, description?, completed, priority, dueDate?, dueTime?, projectId, createdAt, completedAt`.
- `Project` shape matches §25 exactly: `id, name, icon, color`.
- Default projects match §3.7/§24: Personal, Coding, Kuliah, Kerja (`data/seedData.ts`).
- Priority levels: `"low" | "medium" | "high" | "urgent"` (§3.6).
- Persistence: AsyncStorage from the start, isolated behind `storage/taskStorage.ts` / `storage/projectStorage.ts` (§2, §25) so a future REST API swap never touches Context or UI code.
- State: Context API + `useReducer`, no external state management library (§2).
- TypeScript strict mode throughout (carried over from Phase 1's tsconfig).
- `completedAt` must be set to an ISO timestamp exactly when `completed` flips to `true`, and cleared to `null` when it flips back to `false` — this is load-bearing for Phase 4's contribution graph (§26); getting it wrong now means silently wrong charts later with no test to catch it.
- No console errors, no unused imports (§34).

## Review Focus

- **`completedAt` set/cleared on both toggle directions**, not just once on creation — a task toggled complete→incomplete→complete must end up with a fresh timestamp, not a stale or null one.
- **Cold-start reload** — tasks and projects persisted in a previous session must load correctly when a fresh `TasksProvider`/`ProjectsProvider` mounts, not just survive within one already-running session.
- **Project seeding runs exactly once** — a second `getAllProjects()` call (simulating a second app launch) must return the already-seeded data unchanged, never re-seed or duplicate the four defaults.
- **State updates don't mutate arrays/objects in place** — an accidental `state.push(...)` would still "work" visually in some cases but break React's change detection on `TasksContext.Provider`'s consumers; every action must produce a new array reference.
- **Rapid sequential writes never race** — two updates dispatched back-to-back must both end up persisted, even if the AsyncStorage write triggered by the first update happens to resolve *after* the write triggered by the second one.

---

### Task 1: Task & Project Types + Seed Data

**Files:**
- Create: `src/types/task.ts`
- Create: `src/types/project.ts`
- Create: `src/data/seedData.ts`
- Test: `src/data/seedData.test.ts`
- Modify: `src/theme/colors.ts` (import `Priority` from the new `types/task.ts` instead of re-declaring an equivalent local `PriorityKey` alias — one source of truth for the priority union)

**Interfaces:**
- Produces: `Priority = "low" | "medium" | "high" | "urgent"`, `Task` interface, `Project` interface, `defaultProjects: Project[]`. Every later task in this plan imports `Task`/`Project`/`Priority` from these two files by these exact names.

- [ ] **Step 1: Write the failing test**

Create `src/data/seedData.test.ts`:
```ts
import { defaultProjects } from "./seedData";

describe("defaultProjects", () => {
  it("defines exactly the four default projects from the spec", () => {
    expect(defaultProjects.map((p) => p.id).sort()).toEqual(
      ["coding", "kerja", "kuliah", "personal"].sort()
    );
  });

  it("gives every project a unique id", () => {
    const ids = defaultProjects.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every project a name, icon, and color", () => {
    for (const project of defaultProjects) {
      expect(project.name.length).toBeGreaterThan(0);
      expect(project.icon.length).toBeGreaterThan(0);
      expect(project.color).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/data/seedData.test.ts`
Expected: FAIL with "Cannot find module './seedData'"

- [ ] **Step 3: Write the types**

Create `src/types/task.ts`:
```ts
export type Priority = "low" | "medium" | "high" | "urgent";

export interface Task {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  priority: Priority;
  dueDate?: string; // "YYYY-MM-DD"
  dueTime?: string; // "HH:MM"
  projectId: string;
  createdAt: string; // ISO datetime
  completedAt: string | null;
}
```

Create `src/types/project.ts`:
```ts
export interface Project {
  id: string;
  name: string;
  icon: string; // lucide-react-native icon name
  color: string; // hex
}
```

- [ ] **Step 4: Write the seed data**

Create `src/data/seedData.ts`:
```ts
import { projectColors } from "../theme/colors";
import type { Project } from "../types/project";

export const defaultProjects: Project[] = [
  { id: "personal", name: "Personal", icon: "User", color: projectColors.personal },
  { id: "coding", name: "Coding", icon: "Code2", color: projectColors.coding },
  { id: "kuliah", name: "Kuliah", icon: "GraduationCap", color: projectColors.kuliah },
  { id: "kerja", name: "Kerja", icon: "Briefcase", color: projectColors.kerja },
];
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npm test -- src/data/seedData.test.ts`
Expected: PASS, 3 tests.

- [ ] **Step 6: Consolidate the Priority type in theme/colors.ts**

In `src/theme/colors.ts`, replace the locally-declared `PriorityKey` with the real domain type:
```ts
import type { Priority } from "../types/task";
```
and change:
```ts
export const priorityColors = {
  low: "#22C55E",
  medium: "#EAB308",
  high: "#F43F5E",
  urgent: "#DC2626",
} as const;
```
to be explicitly typed against it:
```ts
export const priorityColors: Record<Priority, string> = {
  low: "#22C55E",
  medium: "#EAB308",
  high: "#F43F5E",
  urgent: "#DC2626",
};
```
Remove the now-redundant `export type PriorityKey = keyof typeof priorityColors;` line. Leave `ProjectKey` as-is — it describes the four seed *color* entries specifically, not the open-ended `Project.id` string that Phase 3+ custom projects will use.

Run: `npm test -- src/theme/colors.test.ts`
Expected: PASS, 4 tests (unchanged — this step only changes the type annotation, not any values).

- [ ] **Step 7: Full-suite and type-check sanity run**

Run: `npm test -- --watchAll=false`
Expected: PASS — all suites from Phase 1 plus the new `seedData.test.ts` are green.

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 8: Commit**

```bash
git add src/types/task.ts src/types/project.ts src/data/seedData.ts src/data/seedData.test.ts src/theme/colors.ts
git commit -m "feat: add Task/Project types and default project seed data"
```

---

### Task 2: Date & Priority Utility Helpers

**Files:**
- Create: `src/utils/dateHelpers.ts`
- Create: `src/utils/priorityHelpers.ts`
- Test: `src/utils/dateHelpers.test.ts`
- Test: `src/utils/priorityHelpers.test.ts`

**Interfaces:**
- Consumes: `Priority` from `types/task.ts` (Task 1).
- Produces: `getDueLabel(dueDate?: string, referenceDate?: Date): string | null`, `isOverdue(dueDate?: string, dueTime?: string, referenceDate?: Date): boolean` (`dateHelpers.ts`); `getPriorityLabel(priority: Priority): string`, `comparePriority(a: Priority, b: Priority): number`, `PRIORITY_ORDER: Priority[]` (`priorityHelpers.ts`). Phase 2b's `TaskItem` consumes all five by these exact names.

- [ ] **Step 1: Write the failing tests**

Create `src/utils/dateHelpers.test.ts`:
```ts
import { getDueLabel, isOverdue } from "./dateHelpers";

describe("getDueLabel", () => {
  const reference = new Date(2026, 8, 28); // Sep 28, 2026 (month is 0-indexed)

  it("returns null when there is no due date", () => {
    expect(getDueLabel(undefined, reference)).toBeNull();
  });

  it("returns 'Today' when the due date is the reference date", () => {
    expect(getDueLabel("2026-09-28", reference)).toBe("Today");
  });

  it("returns 'Tomorrow' when the due date is one day ahead", () => {
    expect(getDueLabel("2026-09-29", reference)).toBe("Tomorrow");
  });

  it("returns 'Overdue' when the due date is in the past", () => {
    expect(getDueLabel("2026-09-27", reference)).toBe("Overdue");
  });

  it("returns a short formatted date further in the future", () => {
    expect(getDueLabel("2026-10-05", reference)).toBe("Oct 5");
  });
});

describe("isOverdue", () => {
  const reference = new Date(2026, 8, 28, 14, 0); // Sep 28, 2026, 14:00

  it("is false when there is no due date", () => {
    expect(isOverdue(undefined, undefined, reference)).toBe(false);
  });

  it("is false for a due date later today with no due time (defaults to end of day)", () => {
    expect(isOverdue("2026-09-28", undefined, reference)).toBe(false);
  });

  it("is true once the due date+time has passed today", () => {
    expect(isOverdue("2026-09-28", "10:00", reference)).toBe(true);
  });

  it("is false for a due time later today", () => {
    expect(isOverdue("2026-09-28", "18:00", reference)).toBe(false);
  });

  it("is true for a due date in the past", () => {
    expect(isOverdue("2026-09-01", undefined, reference)).toBe(true);
  });

  it("is false for a due date in the future", () => {
    expect(isOverdue("2026-10-01", undefined, reference)).toBe(false);
  });
});
```

Create `src/utils/priorityHelpers.test.ts`:
```ts
import { getPriorityLabel, comparePriority, PRIORITY_ORDER } from "./priorityHelpers";

describe("getPriorityLabel", () => {
  it("labels every priority level", () => {
    expect(getPriorityLabel("low")).toBe("Low");
    expect(getPriorityLabel("medium")).toBe("Medium");
    expect(getPriorityLabel("high")).toBe("High");
    expect(getPriorityLabel("urgent")).toBe("Urgent");
  });
});

describe("comparePriority", () => {
  it("orders urgent before high before medium before low", () => {
    const shuffled = [PRIORITY_ORDER[2], PRIORITY_ORDER[0], PRIORITY_ORDER[3], PRIORITY_ORDER[1]];
    expect(shuffled.sort(comparePriority)).toEqual(["urgent", "high", "medium", "low"]);
  });

  it("treats equal priorities as equal", () => {
    expect(comparePriority("medium", "medium")).toBe(0);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- src/utils/dateHelpers.test.ts src/utils/priorityHelpers.test.ts`
Expected: FAIL with "Cannot find module './dateHelpers'" and "Cannot find module './priorityHelpers'"

- [ ] **Step 3: Write the implementations**

Create `src/utils/dateHelpers.ts`:
```ts
function parseDateOnly(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function toDateOnly(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function daysBetween(from: Date, to: Date): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((toDateOnly(to).getTime() - toDateOnly(from).getTime()) / msPerDay);
}

function formatShortDate(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function getDueLabel(dueDate?: string, referenceDate: Date = new Date()): string | null {
  if (!dueDate) return null;
  const diffDays = daysBetween(referenceDate, parseDateOnly(dueDate));
  if (diffDays < 0) return "Overdue";
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  return formatShortDate(parseDateOnly(dueDate));
}

export function isOverdue(
  dueDate?: string,
  dueTime?: string,
  referenceDate: Date = new Date()
): boolean {
  if (!dueDate) return false;
  const due = parseDateOnly(dueDate);
  if (dueTime) {
    const [hours, minutes] = dueTime.split(":").map(Number);
    due.setHours(hours, minutes, 0, 0);
  } else {
    due.setHours(23, 59, 59, 999);
  }
  return due.getTime() < referenceDate.getTime();
}
```

Create `src/utils/priorityHelpers.ts`:
```ts
import type { Priority } from "../types/task";

export const PRIORITY_ORDER: Priority[] = ["urgent", "high", "medium", "low"];

const PRIORITY_LABELS: Record<Priority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

export function getPriorityLabel(priority: Priority): string {
  return PRIORITY_LABELS[priority];
}

export function comparePriority(a: Priority, b: Priority): number {
  return PRIORITY_ORDER.indexOf(a) - PRIORITY_ORDER.indexOf(b);
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- src/utils/dateHelpers.test.ts src/utils/priorityHelpers.test.ts`
Expected: PASS, 14 tests (`getDueLabel` 5 + `isOverdue` 6 in `dateHelpers.test.ts`, `getPriorityLabel` 1 + `comparePriority` 2 in `priorityHelpers.test.ts`).

- [ ] **Step 5: Commit**

```bash
git add src/utils/dateHelpers.ts src/utils/dateHelpers.test.ts src/utils/priorityHelpers.ts src/utils/priorityHelpers.test.ts
git commit -m "feat: add date and priority utility helpers"
```

---

### Task 3: `storage/taskStorage.ts`

**Files:**
- Create: `src/storage/taskStorage.ts`
- Test: `src/storage/taskStorage.test.ts`

**Interfaces:**
- Consumes: `Task` from `types/task.ts` (Task 1), `AsyncStorage` (auto-mocked per Phase 1's `jest.setup.js`).
- Produces: `getAllTasks(): Promise<Task[]>`, `saveAllTasks(tasks: Task[]): Promise<void>`. Task 6's `TasksContext` consumes both by these exact names.

- [ ] **Step 1: Write the failing test**

Create `src/storage/taskStorage.test.ts`:
```ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getAllTasks, saveAllTasks } from "./taskStorage";
import type { Task } from "../types/task";

const sampleTask: Task = {
  id: "task-1",
  title: "Sample task",
  completed: false,
  priority: "medium",
  projectId: "personal",
  createdAt: "2026-09-28T10:00:00.000Z",
  completedAt: null,
};

describe("taskStorage", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("returns an empty array when nothing has been saved yet", async () => {
    expect(await getAllTasks()).toEqual([]);
  });

  it("round-trips a saved list of tasks", async () => {
    await saveAllTasks([sampleTask]);
    expect(await getAllTasks()).toEqual([sampleTask]);
  });

  it("overwrites the previous list on each save", async () => {
    await saveAllTasks([sampleTask]);
    await saveAllTasks([]);
    expect(await getAllTasks()).toEqual([]);
  });

  it("returns an empty array instead of throwing if the stored value is corrupted", async () => {
    await AsyncStorage.setItem("tasks", "not valid json{{{");
    expect(await getAllTasks()).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/storage/taskStorage.test.ts`
Expected: FAIL with "Cannot find module './taskStorage'"

- [ ] **Step 3: Write the implementation**

Create `src/storage/taskStorage.ts`:
```ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Task } from "../types/task";

const STORAGE_KEY = "tasks";

export async function getAllTasks(): Promise<Task[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as Task[];
  } catch {
    return [];
  }
}

export async function saveAllTasks(tasks: Task[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/storage/taskStorage.test.ts`
Expected: PASS, 4 tests.

- [ ] **Step 5: Commit**

```bash
git add src/storage/taskStorage.ts src/storage/taskStorage.test.ts
git commit -m "feat: add AsyncStorage-backed task storage"
```

---

### Task 4: `storage/projectStorage.ts`

**Files:**
- Create: `src/storage/projectStorage.ts`
- Test: `src/storage/projectStorage.test.ts`

**Interfaces:**
- Consumes: `Project` from `types/project.ts`, `defaultProjects` from `data/seedData.ts` (Task 1).
- Produces: `getAllProjects(): Promise<Project[]>`, `saveAllProjects(projects: Project[]): Promise<void>`. Task 5's `ProjectsContext` consumes both by these exact names.

- [ ] **Step 1: Write the failing test**

Create `src/storage/projectStorage.test.ts`:
```ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getAllProjects, saveAllProjects } from "./projectStorage";
import { defaultProjects } from "../data/seedData";
import type { Project } from "../types/project";

describe("projectStorage", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("seeds the default projects on first read", async () => {
    expect(await getAllProjects()).toEqual(defaultProjects);
  });

  it("persists the seed so a second read doesn't re-seed or duplicate it", async () => {
    await getAllProjects();
    const stored = await AsyncStorage.getItem("projects");

    await getAllProjects();
    const storedAgain = await AsyncStorage.getItem("projects");

    expect(storedAgain).toBe(stored);
    expect(JSON.parse(storedAgain as string)).toHaveLength(defaultProjects.length);
  });

  it("returns a custom saved list instead of the seed once one has been saved", async () => {
    const custom: Project[] = [{ id: "custom", name: "Custom", icon: "Star", color: "#000000" }];
    await saveAllProjects(custom);
    expect(await getAllProjects()).toEqual(custom);
  });

  it("falls back to the seed instead of throwing if the stored value is corrupted", async () => {
    await AsyncStorage.setItem("projects", "not valid json{{{");
    expect(await getAllProjects()).toEqual(defaultProjects);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/storage/projectStorage.test.ts`
Expected: FAIL with "Cannot find module './projectStorage'"

- [ ] **Step 3: Write the implementation**

Create `src/storage/projectStorage.ts`:
```ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Project } from "../types/project";
import { defaultProjects } from "../data/seedData";

const STORAGE_KEY = "projects";

export async function getAllProjects(): Promise<Project[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(defaultProjects));
    return defaultProjects;
  }
  try {
    return JSON.parse(raw) as Project[];
  } catch {
    return defaultProjects;
  }
}

export async function saveAllProjects(projects: Project[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/storage/projectStorage.test.ts`
Expected: PASS, 4 tests.

- [ ] **Step 5: Commit**

```bash
git add src/storage/projectStorage.ts src/storage/projectStorage.test.ts
git commit -m "feat: add AsyncStorage-backed project storage with default seeding"
```

---

### Task 5: `ProjectsContext` + `useProjects`

**Files:**
- Create: `src/context/ProjectsContext.tsx`
- Create: `src/hooks/useProjects.ts`
- Test: `src/context/ProjectsContext.test.tsx`

**Interfaces:**
- Consumes: `getAllProjects` from `storage/projectStorage.ts` (Task 4), `Project` from `types/project.ts` (Task 1).
- Produces: `ProjectsProvider`, `ProjectsContextValue { projects: Project[]; isLoaded: boolean }`, `useProjects(): ProjectsContextValue`. Phase 2b's `TaskForm` (project picker) and Task 7 (root layout wiring) consume `ProjectsProvider`/`useProjects` by these exact names.

- [ ] **Step 1: Write the failing test**

Create `src/context/ProjectsContext.test.tsx`:
```tsx
import { renderHook, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ProjectsProvider } from "./ProjectsContext";
import { useProjects } from "../hooks/useProjects";
import { defaultProjects } from "../data/seedData";

describe("ProjectsProvider", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("loads the seeded default projects on mount", async () => {
    const { result } = await renderHook(() => useProjects(), { wrapper: ProjectsProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    expect(result.current.projects).toEqual(defaultProjects);
  });

  it("throws when used outside a ProjectsProvider", async () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    await expect(renderHook(() => useProjects())).rejects.toThrow(
      "useProjects must be used within a ProjectsProvider"
    );
    spy.mockRestore();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/context/ProjectsContext.test.tsx`
Expected: FAIL with "Cannot find module './ProjectsContext'"

- [ ] **Step 3: Write the implementation**

Create `src/context/ProjectsContext.tsx`:
```tsx
import { createContext, useEffect, useState, type ReactNode } from "react";
import type { Project } from "../types/project";
import { getAllProjects } from "../storage/projectStorage";

export interface ProjectsContextValue {
  projects: Project[];
  isLoaded: boolean;
}

export const ProjectsContext = createContext<ProjectsContextValue | null>(null);

export function ProjectsProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getAllProjects().then((loaded) => {
      if (cancelled) return;
      setProjects(loaded);
      setIsLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <ProjectsContext.Provider value={{ projects, isLoaded }}>{children}</ProjectsContext.Provider>
  );
}
```

Create `src/hooks/useProjects.ts`:
```ts
import { useContext } from "react";
import { ProjectsContext, type ProjectsContextValue } from "../context/ProjectsContext";

export function useProjects(): ProjectsContextValue {
  const ctx = useContext(ProjectsContext);
  if (!ctx) {
    throw new Error("useProjects must be used within a ProjectsProvider");
  }
  return ctx;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/context/ProjectsContext.test.tsx`
Expected: PASS, 2 tests.

- [ ] **Step 5: Commit**

```bash
git add src/context/ProjectsContext.tsx src/hooks/useProjects.ts src/context/ProjectsContext.test.tsx
git commit -m "feat: add ProjectsProvider and useProjects"
```

---

### Task 6: `TasksContext` + `useTasks`

**Files:**
- Create: `src/context/TasksContext.tsx`
- Create: `src/hooks/useTasks.ts`
- Test: `src/context/TasksContext.test.tsx`

**Interfaces:**
- Consumes: `getAllTasks`/`saveAllTasks` from `storage/taskStorage.ts` (Task 3), `Task` from `types/task.ts` (Task 1).
- Produces: `TasksProvider`, `TasksContextValue { tasks: Task[]; isLoaded: boolean; addTask(task: Task): void; updateTask(id: string, changes: Partial<Omit<Task, "id">>): void; deleteTask(id: string): void; toggleComplete(id: string): void }`, `useTasks(): TasksContextValue`. Phase 2b's `TaskList`/`TaskItem`/`TaskForm` and Task 7 (root layout wiring) consume `TasksProvider`/`useTasks` by these exact names and signatures.

- [ ] **Step 1: Write the failing test**

Create `src/context/TasksContext.test.tsx`:
```tsx
import { act, renderHook, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { TasksProvider } from "./TasksContext";
import { useTasks } from "../hooks/useTasks";
import type { Task } from "../types/task";

function buildTask(overrides: Partial<Task> = {}): Task {
  return {
    id: "task-1",
    title: "Sample task",
    completed: false,
    priority: "medium",
    projectId: "personal",
    createdAt: "2026-09-28T10:00:00.000Z",
    completedAt: null,
    ...overrides,
  };
}

describe("TasksProvider", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.restoreAllMocks();
  });

  it("starts empty and finishes loading when nothing is stored", async () => {
    const { result } = await renderHook(() => useTasks(), { wrapper: TasksProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    expect(result.current.tasks).toEqual([]);
  });

  it("loads previously persisted tasks on mount (cold start)", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify([buildTask()]));
    const { result } = await renderHook(() => useTasks(), { wrapper: TasksProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    expect(result.current.tasks).toEqual([buildTask()]);
  });

  it("adds a task and persists it", async () => {
    const { result } = await renderHook(() => useTasks(), { wrapper: TasksProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));

    await act(async () => {
      result.current.addTask(buildTask());
    });

    expect(result.current.tasks).toEqual([buildTask()]);
    await waitFor(async () => {
      const stored = JSON.parse((await AsyncStorage.getItem("tasks")) as string);
      expect(stored).toEqual([buildTask()]);
    });
  });

  it("updates a task's fields without touching its id", async () => {
    const { result } = await renderHook(() => useTasks(), { wrapper: TasksProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    await act(async () => {
      result.current.addTask(buildTask());
    });

    await act(async () => {
      result.current.updateTask("task-1", { title: "Updated title" });
    });

    expect(result.current.tasks[0].title).toBe("Updated title");
    expect(result.current.tasks[0].id).toBe("task-1");
  });

  it("deletes a task and persists the removal", async () => {
    const { result } = await renderHook(() => useTasks(), { wrapper: TasksProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    await act(async () => {
      result.current.addTask(buildTask());
    });

    await act(async () => {
      result.current.deleteTask("task-1");
    });

    expect(result.current.tasks).toEqual([]);
    await waitFor(async () => {
      const stored = JSON.parse((await AsyncStorage.getItem("tasks")) as string);
      expect(stored).toEqual([]);
    });
  });

  it("sets completedAt to a timestamp when a task is completed", async () => {
    const { result } = await renderHook(() => useTasks(), { wrapper: TasksProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    await act(async () => {
      result.current.addTask(buildTask());
    });

    await act(async () => {
      result.current.toggleComplete("task-1");
    });

    expect(result.current.tasks[0].completed).toBe(true);
    expect(result.current.tasks[0].completedAt).not.toBeNull();
  });

  it("clears completedAt when a completed task is reverted to incomplete", async () => {
    const { result } = await renderHook(() => useTasks(), { wrapper: TasksProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    await act(async () => {
      result.current.addTask(buildTask());
    });
    await act(async () => {
      result.current.toggleComplete("task-1");
    });

    await act(async () => {
      result.current.toggleComplete("task-1");
    });

    expect(result.current.tasks[0].completed).toBe(false);
    expect(result.current.tasks[0].completedAt).toBeNull();
  });

  it("stamps a fresh completedAt when a reverted task is completed again", async () => {
    const { result } = await renderHook(() => useTasks(), { wrapper: TasksProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    await act(async () => {
      result.current.addTask(buildTask());
    });
    await act(async () => {
      result.current.toggleComplete("task-1");
    });
    const firstCompletedAt = result.current.tasks[0].completedAt;
    await act(async () => {
      result.current.toggleComplete("task-1");
    });

    await new Promise((resolve) => setTimeout(resolve, 5));
    await act(async () => {
      result.current.toggleComplete("task-1");
    });

    expect(result.current.tasks[0].completed).toBe(true);
    expect(result.current.tasks[0].completedAt).not.toBeNull();
    expect(result.current.tasks[0].completedAt).not.toBe(firstCompletedAt);
  });

  it("does not mutate the previous tasks array in place when adding", async () => {
    const { result } = await renderHook(() => useTasks(), { wrapper: TasksProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    const before = result.current.tasks;

    await act(async () => {
      result.current.addTask(buildTask());
    });

    expect(result.current.tasks).not.toBe(before);
  });

  it("keeps storage consistent with rapid, overlapping updates (no write race)", async () => {
    const realSetItem = AsyncStorage.setItem.bind(AsyncStorage);
    let callIndex = 0;
    jest.spyOn(AsyncStorage, "setItem").mockImplementation(async (key: string, value: string) => {
      const thisCall = callIndex++;
      if (thisCall === 0) {
        // Make the FIRST write artificially slower than the one after it, so it
        // would resolve last (and clobber the newer data) if writes weren't
        // serialized in dispatch order.
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
      return realSetItem(key, value);
    });

    const { result } = await renderHook(() => useTasks(), { wrapper: TasksProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));

    await act(async () => {
      result.current.addTask(buildTask({ id: "task-1" }));
    });
    await act(async () => {
      result.current.addTask(buildTask({ id: "task-2" }));
    });

    await waitFor(async () => {
      const stored = JSON.parse((await AsyncStorage.getItem("tasks")) as string);
      expect(stored).toHaveLength(2);
    });
  });

  it("throws when used outside a TasksProvider", async () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    await expect(renderHook(() => useTasks())).rejects.toThrow(
      "useTasks must be used within a TasksProvider"
    );
    spy.mockRestore();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/context/TasksContext.test.tsx`
Expected: FAIL with "Cannot find module './TasksContext'"

- [ ] **Step 3: Write the implementation**

Create `src/context/TasksContext.tsx`:
```tsx
import {
  createContext,
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Task } from "../types/task";
import { getAllTasks, saveAllTasks } from "../storage/taskStorage";

type Action =
  | { type: "LOAD"; tasks: Task[] }
  | { type: "ADD"; task: Task }
  | { type: "UPDATE"; id: string; changes: Partial<Omit<Task, "id">> }
  | { type: "DELETE"; id: string }
  | { type: "TOGGLE_COMPLETE"; id: string; now: string };

function reducer(state: Task[], action: Action): Task[] {
  switch (action.type) {
    case "LOAD":
      return action.tasks;
    case "ADD":
      return [...state, action.task];
    case "UPDATE":
      return state.map((task) => (task.id === action.id ? { ...task, ...action.changes } : task));
    case "DELETE":
      return state.filter((task) => task.id !== action.id);
    case "TOGGLE_COMPLETE":
      return state.map((task) =>
        task.id === action.id
          ? { ...task, completed: !task.completed, completedAt: !task.completed ? action.now : null }
          : task
      );
    default:
      return state;
  }
}

export interface TasksContextValue {
  tasks: Task[];
  isLoaded: boolean;
  addTask: (task: Task) => void;
  updateTask: (id: string, changes: Partial<Omit<Task, "id">>) => void;
  deleteTask: (id: string) => void;
  toggleComplete: (id: string) => void;
}

export const TasksContext = createContext<TasksContextValue | null>(null);

export function TasksProvider({ children }: { children: ReactNode }) {
  const [tasks, dispatch] = useReducer(reducer, []);
  const [isLoaded, setIsLoaded] = useState(false);
  const writeQueueRef = useRef(Promise.resolve());

  useEffect(() => {
    let cancelled = false;
    getAllTasks().then((loaded) => {
      if (cancelled) return;
      dispatch({ type: "LOAD", tasks: loaded });
      setIsLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    writeQueueRef.current = writeQueueRef.current.then(() => saveAllTasks(tasks));
  }, [tasks, isLoaded]);

  const addTask = useCallback((task: Task) => dispatch({ type: "ADD", task }), []);
  const updateTask = useCallback(
    (id: string, changes: Partial<Omit<Task, "id">>) => dispatch({ type: "UPDATE", id, changes }),
    []
  );
  const deleteTask = useCallback((id: string) => dispatch({ type: "DELETE", id }), []);
  const toggleComplete = useCallback(
    (id: string) => dispatch({ type: "TOGGLE_COMPLETE", id, now: new Date().toISOString() }),
    []
  );

  return (
    <TasksContext.Provider value={{ tasks, isLoaded, addTask, updateTask, deleteTask, toggleComplete }}>
      {children}
    </TasksContext.Provider>
  );
}
```

Create `src/hooks/useTasks.ts`:
```ts
import { useContext } from "react";
import { TasksContext, type TasksContextValue } from "../context/TasksContext";

export function useTasks(): TasksContextValue {
  const ctx = useContext(TasksContext);
  if (!ctx) {
    throw new Error("useTasks must be used within a TasksProvider");
  }
  return ctx;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/context/TasksContext.test.tsx`
Expected: PASS, 11 tests.

- [ ] **Step 5: Commit**

```bash
git add src/context/TasksContext.tsx src/hooks/useTasks.ts src/context/TasksContext.test.tsx
git commit -m "feat: add TasksProvider with serialized persistence"
```

---

### Task 7: Wire Providers Into the Root Layout

**Files:**
- Modify: `app/_layout.tsx`

**Interfaces:**
- Consumes: `ThemeProvider`/`ThemeSync` (Phase 1), `ProjectsProvider` (Task 5), `TasksProvider` (Task 6).
- Produces: the full provider tree Phase 2b's screens render under. No new exported interface — this task only changes composition.

- [ ] **Step 1: Update the root layout**

Replace `app/_layout.tsx`:
```tsx
import "../global.css";
import { Stack } from "expo-router";
import { ThemeProvider } from "../src/hooks/useAppTheme";
import { ThemeSync } from "../src/components/ThemeSync";
import { ProjectsProvider } from "../src/context/ProjectsContext";
import { TasksProvider } from "../src/context/TasksContext";

export default function RootLayout() {
  return (
    <ThemeProvider>
      <ThemeSync />
      <ProjectsProvider>
        <TasksProvider>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="task/[id]" options={{ presentation: "modal" }} />
            <Stack.Screen name="quick-add" options={{ presentation: "modal" }} />
          </Stack>
        </TasksProvider>
      </ProjectsProvider>
    </ThemeProvider>
  );
}
```

- [ ] **Step 2: Verify the whole project type-checks and all tests pass**

Run: `npx tsc --noEmit`
Expected: no errors.

Run: `npm test -- --watchAll=false`
Expected: PASS — every suite from Phase 1 and this plan is green.

- [ ] **Step 3: Verify the Metro bundle still compiles**

Run: `npx expo export --platform android`
Expected: bundle exports with no resolution/syntax errors (matches the Phase 1 verification approach — this environment has no simulator/device available). Delete the `dist/` output afterward (already gitignored).

- [ ] **Step 4: Commit**

```bash
git add app/_layout.tsx
git commit -m "feat: wire ProjectsProvider and TasksProvider into the root layout"
```

---

## Out of Scope for This Plan

All UI (screens, forms, list/item components, the native date/time picker, the delete confirmation dialog) is **Phase 2b**, planned separately once this data layer is reviewed. Search/filter/sort (§5, §6), the Productivity tabs (§7), and polish (§15, §28–§31) remain Phase 3–5 per prd.md §33.
