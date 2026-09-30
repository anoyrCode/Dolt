# Todo App — Phase 3b: Custom Projects Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the user create, edit and delete their own projects (name, icon, color) from Settings, show project icons across the app, list projects in the tablet sidebar, and add a Light/Dark/System theme switch.

**Architecture:** One fixed catalog (`src/theme/projectCatalog.ts`) holds the 20 icons and 10 colors; pure rules (`src/utils/projectRules.ts`) validate names and pick defaults. `ProjectsContext` becomes a reducer with serialized writes (mirroring `TasksContext`), and `TasksContext` gains `moveTasksToProject`. Deleting a project always moves its tasks first, then deletes the project, both in one handler. The editor is a pair of modal routes (`app/project/new.tsx`, `app/project/[id].tsx`) sharing a `ProjectForm`. The tablet sidebar opens the Tasks tab with route params (`project`, `at`), which the Tasks screen turns into a project filter.

**Tech Stack:** Expo Router, NativeWind, lucide-react-native 1.48, AsyncStorage, Jest + `@testing-library/react-native` 14 (async `render`/`renderHook`; `fireEvent` returns a promise — await it).

**Spec:** [prd.md](../../../prd.md) — the "Keputusan Phase 3b" parts of §3.7 (Project), §12 (Tablet Sidebar), §21 (Dark Mode) and §23 (Pages), plus §32 (accessibility). They are binding; where this plan and the spec disagree, the spec wins.

**Builds on (current code — use these exact names):**
- `src/types/project.ts`: `Project { id; name; icon: string; color: string }`.
- `src/data/seedData.ts`: `defaultProjects` — ids `personal`, `coding`, `kuliah`, `kerja`; icons `User`, `Code2`, `GraduationCap`, `Briefcase`; colors from `projectColors` in `src/theme/colors.ts`.
- `src/storage/projectStorage.ts`: `getAllProjects()` (seeds on first read), `saveAllProjects(projects)`.
- `src/context/TasksContext.tsx`: reducer + `writeQueueRef` + `loadedTasksRef` pattern; value `{ tasks, isLoaded, loadError, addTask, updateTask, deleteTask, toggleComplete }`.
- `src/hooks/useAppTheme.tsx`: `ThemeProvider`, `useAppTheme(): { colorScheme, override, isLoaded, setOverride(value): Promise<void> }`, `ThemeOverride = "light" | "dark" | "system"`, stored under `"theme-override"`.
- `src/components/ui/OptionList.tsx` (`ListOption { value; label; color? }`, rows `${testID}-${value}`), `Dropdown.tsx` (options `${testID}-option-${value}`, sheet `${testID}-sheet`), `Badge.tsx` (dot `${testID}-dot`), `ConfirmDialog.tsx` (`confirm-dialog-cancel` / `confirm-dialog-confirm`), `SegmentedControl.tsx` (segments `${testID}-${value}`), `Sheet.tsx`, `LoadErrorMessage.tsx`, `ModalHeader.tsx` (`modal-close`).
- `src/components/tasks/TaskFilterBar.tsx` (project sheet options `project-option-<id>`, chip `filter-project`, chip clear `filter-project-clear`), `TaskForm.tsx` (project dropdown `task-project`), `TaskItem.tsx`.
- `src/utils/taskQuery.ts`: `TaskQuery`, `applyTaskQuery`, `clearAllFilters`, `DEFAULT_TASK_QUERY`.
- `src/components/layout/`: `AppTabBar.tsx` (builds `NavItem`s, `navigation.navigate(key)`), `AppShell.tsx`, `TabletSidebar.tsx`, `PhoneTabBar.tsx`, `types.ts` (`NavItem`, `AppShellProps`).
- In jest a lucide icon renders as a host `RNSVGSvgView` whose props include `stroke` (= the `color` prop), `className` (e.g. `"lucide lucide-code-xml lucide-code-2"`) and `testID`.

## Global Constraints

- Name: required; trimmed; at most 30 characters; unique among projects ignoring case, where the project being edited doesn't clash with itself (§3.7). Messages exactly: `Name is required`, `Name can be at most 30 characters`, `A project with that name already exists`.
- Icons: the catalog's 20 — User, Code, GraduationCap, Briefcase, Folder, Home, Heart, Book, ShoppingCart, Dumbbell, Plane, Music, Wallet, Utensils, Palette, Camera, Leaf, Gamepad, Wrench, Star. An unknown stored name shows **Folder**; the stored name `Code2` shows the Code icon (§3.7).
- Colors exactly: Green `#22C55E`, Blue `#3B82F6`, Purple `#A855F7`, Orange `#F97316`, Teal `#14B8A6`, Cyan `#06B6D4`, Indigo `#6366F1`, Pink `#EC4899`, Amber `#F59E0B`, Slate `#64748B` (§3.7).
- New project: icon Folder; color = first catalog color no other project uses, else the first color. New projects go last (§3.7).
- Delete: every task of the project (open and completed) moves to the chosen project — default the first remaining — **before** the project is removed; the last project can't be deleted. Dialog copy: title `Delete "<name>"?`; message `This can't be undone.` (no tasks) or `Its N task(s) will move to:`; confirm `Delete` / `Delete & move`; blocked note `You need at least one project.` (§3.7).
- A project filter that includes a deleted project ignores that project (§3.7).
- Project icons, in the project's color, appear on task rows (instead of the project dot), in the task form's project picker, the Project filter sheet, the Settings list and the tablet sidebar; the Upcoming block and priority keep their dots (§3.7).
- Settings: Appearance `Light / Dark / System` first, then Projects rows (icon, name, `N task(s)` open) and a `New project` button (§21, §23).
- Editor: name focused on open; Save disabled while an existing project is unchanged; a double tap saves once; closing without Save discards; a deleted id shows `Project not found`; icon and color choices are radio buttons with labels; targets ≥44pt (§23).
- Tablet sidebar: `PROJECTS` header; rows with icon, name and open-task count; tapping opens Tasks with only that project — search, status and other chips cleared, sort kept; tapping again re-applies; project rows are never shown as selected (§12).
- Carried over: NativeWind classes with `dark:` counterparts; JS colors from `colors[scheme]` via `useColorScheme()` from `nativewind`; every pressable has `accessibilityRole` + `accessibilityLabel`; touch targets ≥44×44pt; radius 8–12px (`rounded-full` only for dots and color swatches); no console errors or unused imports.

## Review Focus

- **Deleting a project that has tasks** — every one of them, open and completed, ends up in the chosen project, and after a restart (stored data) nothing points at the deleted project.
- **The last project** — it can't be deleted from the editor, and the store refuses it too.
- **Duplicate names** — `" coding "` is rejected as a clash with "Coding", while renaming Coding to "CODING" is allowed.
- **A Project filter left on a deleted project** — the Tasks list and chip behave as if that project was never chosen, instead of hiding everything.
- **Opening a project from the tablet sidebar** — shows only that project's tasks with search/status cleared and the sort kept, and a second tap re-applies it after the filters were changed.

---

### Task 1: Project Icon and Color Catalog

**Files:**
- Create: `src/theme/projectCatalog.ts`
- Test: `src/theme/projectCatalog.test.ts`

**Interfaces:**
- Produces: `IconComponent` (`ComponentType<LucideProps>`), `ProjectIconOption { name: string; label: string; Icon: IconComponent }`, `PROJECT_ICONS: ProjectIconOption[]` (20), `DEFAULT_PROJECT_ICON = "Folder"`, `getProjectIcon(name: string): IconComponent`, `ProjectColorOption { name: string; hex: string }`, `PROJECT_COLORS: ProjectColorOption[]` (10). Tasks 2, 5–8, 10, 11 and 13 consume these.

- [ ] **Step 1: Write the failing test**

Create `src/theme/projectCatalog.test.ts`:
```ts
import { CodeXml, Folder, House } from "lucide-react-native";
import { defaultProjects } from "../data/seedData";
import { DEFAULT_PROJECT_ICON, PROJECT_COLORS, PROJECT_ICONS, getProjectIcon } from "./projectCatalog";

describe("project catalog", () => {
  it("offers 20 icons with unique stored names, including every seeded project's icon", () => {
    const names = PROJECT_ICONS.map((option) => option.name);
    expect(names).toHaveLength(20);
    expect(new Set(names).size).toBe(20);
    for (const project of defaultProjects) {
      expect(names).toContain(project.icon);
    }
    expect(names).toContain(DEFAULT_PROJECT_ICON);
  });

  it("resolves stored names to icons, including the seeded Code2 and the Home icon", () => {
    expect(getProjectIcon("Code2")).toBe(CodeXml);
    expect(getProjectIcon("House")).toBe(House);
  });

  it("falls back to the Folder icon for a name it doesn't know", () => {
    expect(getProjectIcon("NotAnIcon")).toBe(Folder);
  });

  it("offers the spec's 10 colors in order, starting with the seeded projects' colors", () => {
    expect(PROJECT_COLORS).toEqual([
      { name: "Green", hex: "#22C55E" },
      { name: "Blue", hex: "#3B82F6" },
      { name: "Purple", hex: "#A855F7" },
      { name: "Orange", hex: "#F97316" },
      { name: "Teal", hex: "#14B8A6" },
      { name: "Cyan", hex: "#06B6D4" },
      { name: "Indigo", hex: "#6366F1" },
      { name: "Pink", hex: "#EC4899" },
      { name: "Amber", hex: "#F59E0B" },
      { name: "Slate", hex: "#64748B" },
    ]);
    expect(defaultProjects.map((project) => project.color)).toEqual(PROJECT_COLORS.slice(0, 4).map((c) => c.hex));
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/theme/projectCatalog`
Expected: FAIL with "Cannot find module './projectCatalog'"

- [ ] **Step 3: Write the implementation**

Create `src/theme/projectCatalog.ts`:
```ts
import type { ComponentType } from "react";
import {
  Book,
  Briefcase,
  Camera,
  CodeXml,
  Dumbbell,
  Folder,
  Gamepad2,
  GraduationCap,
  Heart,
  House,
  Leaf,
  Music,
  Palette,
  Plane,
  ShoppingCart,
  Star,
  User,
  Utensils,
  Wallet,
  Wrench,
  type LucideProps,
} from "lucide-react-native";
import { projectColors } from "./colors";

export type IconComponent = ComponentType<LucideProps>;

export interface ProjectIconOption {
  name: string; // what a project stores in `icon`
  label: string; // what screen readers say
  Icon: IconComponent;
}

// "Code2" stays the stored name because the seeded Coding project already uses it (§3.7).
export const PROJECT_ICONS: ProjectIconOption[] = [
  { name: "User", label: "User", Icon: User },
  { name: "Code2", label: "Code", Icon: CodeXml },
  { name: "GraduationCap", label: "Graduation cap", Icon: GraduationCap },
  { name: "Briefcase", label: "Briefcase", Icon: Briefcase },
  { name: "Folder", label: "Folder", Icon: Folder },
  { name: "House", label: "Home", Icon: House },
  { name: "Heart", label: "Heart", Icon: Heart },
  { name: "Book", label: "Book", Icon: Book },
  { name: "ShoppingCart", label: "Shopping cart", Icon: ShoppingCart },
  { name: "Dumbbell", label: "Dumbbell", Icon: Dumbbell },
  { name: "Plane", label: "Plane", Icon: Plane },
  { name: "Music", label: "Music", Icon: Music },
  { name: "Wallet", label: "Wallet", Icon: Wallet },
  { name: "Utensils", label: "Utensils", Icon: Utensils },
  { name: "Palette", label: "Palette", Icon: Palette },
  { name: "Camera", label: "Camera", Icon: Camera },
  { name: "Leaf", label: "Leaf", Icon: Leaf },
  { name: "Gamepad2", label: "Gamepad", Icon: Gamepad2 },
  { name: "Wrench", label: "Wrench", Icon: Wrench },
  { name: "Star", label: "Star", Icon: Star },
];

export const DEFAULT_PROJECT_ICON = "Folder";

const ICONS_BY_NAME = new Map(PROJECT_ICONS.map((option) => [option.name, option.Icon]));

export function getProjectIcon(name: string): IconComponent {
  return ICONS_BY_NAME.get(name) ?? Folder;
}

export interface ProjectColorOption {
  name: string;
  hex: string;
}

export const PROJECT_COLORS: ProjectColorOption[] = [
  { name: "Green", hex: projectColors.personal },
  { name: "Blue", hex: projectColors.coding },
  { name: "Purple", hex: projectColors.kuliah },
  { name: "Orange", hex: projectColors.kerja },
  { name: "Teal", hex: "#14B8A6" },
  { name: "Cyan", hex: "#06B6D4" },
  { name: "Indigo", hex: "#6366F1" },
  { name: "Pink", hex: "#EC4899" },
  { name: "Amber", hex: "#F59E0B" },
  { name: "Slate", hex: "#64748B" },
];
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/theme/projectCatalog`
Expected: PASS, 4 tests.

- [ ] **Step 5: Commit**

```bash
git add src/theme/projectCatalog.ts src/theme/projectCatalog.test.ts
git commit -m "feat: add the project icon and color catalog"
```

---

### Task 2: Project Rules

**Files:**
- Create: `src/utils/projectRules.ts`
- Test: `src/utils/projectRules.test.ts`

**Interfaces:**
- Consumes: `PROJECT_COLORS` (Task 1).
- Produces: `PROJECT_NAME_MAX_LENGTH = 30`; `validateProjectName(name: string, projects: Project[], editingId?: string): string | null`; `pickDefaultColor(projects: Project[]): string`; `countOpenTasksByProject(tasks: Task[]): Map<string, number>`. Tasks 8, 9, 11 and 13 consume these.

- [ ] **Step 1: Write the failing test**

Create `src/utils/projectRules.test.ts`:
```ts
import { defaultProjects } from "../data/seedData";
import { PROJECT_COLORS } from "../theme/projectCatalog";
import type { Project } from "../types/project";
import type { Task } from "../types/task";
import { countOpenTasksByProject, pickDefaultColor, validateProjectName } from "./projectRules";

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

describe("validateProjectName", () => {
  it("requires a name that isn't just spaces", () => {
    expect(validateProjectName("   ", defaultProjects)).toBe("Name is required");
  });

  it("allows 30 characters, measured after trimming, but not 31", () => {
    expect(validateProjectName(`  ${"a".repeat(30)}  `, defaultProjects)).toBeNull();
    expect(validateProjectName("a".repeat(31), defaultProjects)).toBe("Name can be at most 30 characters");
  });

  it("rejects another project's name, ignoring case and surrounding spaces", () => {
    expect(validateProjectName("  coding ", defaultProjects)).toBe("A project with that name already exists");
  });

  it("lets a project keep its own name, even in a different case, while editing", () => {
    expect(validateProjectName("CODING", defaultProjects, "coding")).toBeNull();
  });

  it("still rejects a different project's name while editing", () => {
    expect(validateProjectName("Kuliah", defaultProjects, "coding")).toBe("A project with that name already exists");
  });
});

describe("pickDefaultColor", () => {
  it("picks the first catalog color no project uses", () => {
    expect(pickDefaultColor(defaultProjects)).toBe("#14B8A6");
  });

  it("falls back to the first color once every color is taken", () => {
    const everyColor: Project[] = PROJECT_COLORS.map((color, index) => ({
      id: `p${index}`,
      name: color.name,
      icon: "Folder",
      color: color.hex.toLowerCase(),
    }));
    expect(pickDefaultColor(everyColor)).toBe("#22C55E");
  });
});

describe("countOpenTasksByProject", () => {
  it("counts only unfinished tasks, per project", () => {
    const counts = countOpenTasksByProject([
      task({ id: "a", projectId: "coding" }),
      task({ id: "b", projectId: "coding" }),
      task({ id: "c", projectId: "coding", completed: true, completedAt: "2026-09-29T01:00:00.000Z" }),
      task({ id: "d", projectId: "kuliah" }),
    ]);
    expect(counts.get("coding")).toBe(2);
    expect(counts.get("kuliah")).toBe(1);
    expect(counts.get("personal")).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/utils/projectRules`
Expected: FAIL with "Cannot find module './projectRules'"

- [ ] **Step 3: Write the implementation**

Create `src/utils/projectRules.ts`:
```ts
import { PROJECT_COLORS } from "../theme/projectCatalog";
import type { Project } from "../types/project";
import type { Task } from "../types/task";

export const PROJECT_NAME_MAX_LENGTH = 30;

export function validateProjectName(name: string, projects: Project[], editingId?: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return "Name is required";
  if (trimmed.length > PROJECT_NAME_MAX_LENGTH) return `Name can be at most ${PROJECT_NAME_MAX_LENGTH} characters`;
  const wanted = trimmed.toLowerCase();
  const taken = projects.some(
    (project) => project.id !== editingId && project.name.trim().toLowerCase() === wanted
  );
  return taken ? "A project with that name already exists" : null;
}

export function pickDefaultColor(projects: Project[]): string {
  const used = new Set(projects.map((project) => project.color.toUpperCase()));
  return (PROJECT_COLORS.find((color) => !used.has(color.hex.toUpperCase())) ?? PROJECT_COLORS[0]).hex;
}

export function countOpenTasksByProject(tasks: Task[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const task of tasks) {
    if (task.completed) continue;
    counts.set(task.projectId, (counts.get(task.projectId) ?? 0) + 1);
  }
  return counts;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/utils/projectRules`
Expected: PASS, 8 tests.

- [ ] **Step 5: Commit**

```bash
git add src/utils/projectRules.ts src/utils/projectRules.test.ts
git commit -m "feat: add project name, default color and open-count rules"
```

---

### Task 3: Editable Project Store

**Files:**
- Modify: `src/storage/projectStorage.ts` (back up a corrupt value)
- Modify: `src/storage/projectStorage.test.ts` (append one test)
- Modify: `src/context/ProjectsContext.tsx` (replace)
- Modify: `src/context/ProjectsContext.test.tsx` (append tests)

**Interfaces:**
- Produces: `NewProjectInput = Pick<Project, "name" | "icon" | "color">`; `ProjectChanges = Partial<NewProjectInput>`; `ProjectsContextValue { projects; isLoaded; loadError; addProject(input): Project; updateProject(id, changes): void; deleteProject(id): void }`. New ids start with `project-`. Deleting the last project does nothing. Tasks 9, 10, 12 consume these.

- [ ] **Step 1: Write the failing tests**

Append to `src/storage/projectStorage.test.ts` (inside its `describe`):
```ts
  it("keeps a copy of a corrupted value before falling back to the seed", async () => {
    await AsyncStorage.setItem("projects", "not valid json{{{");
    await getAllProjects();
    expect(await AsyncStorage.getItem("projects.corrupt-backup")).toBe("not valid json{{{");
  });
```

In `src/context/ProjectsContext.test.tsx`, change the first import to `import { act, renderHook, waitFor } from "@testing-library/react-native";`, add `import type { Project } from "../types/project";`, add these helpers below the imports:
```tsx
async function renderLoaded() {
  const hook = await renderHook(() => useProjects(), { wrapper: ProjectsProvider });
  await waitFor(() => expect(hook.result.current.isLoaded).toBe(true));
  return hook;
}

async function readStored(): Promise<Project[]> {
  return JSON.parse((await AsyncStorage.getItem("projects")) as string);
}

function settle(ms = 20) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
```
and append inside `describe("ProjectsProvider", …)`:
```tsx
  describe("editing", () => {
    it("adds a project at the end with a fresh id and saves it", async () => {
      const { result } = await renderLoaded();
      let created!: Project;
      await act(async () => {
        created = result.current.addProject({ name: "Groceries", icon: "ShoppingCart", color: "#14B8A6" });
      });

      expect(created).toMatchObject({ name: "Groceries", icon: "ShoppingCart", color: "#14B8A6" });
      expect(created.id).toMatch(/^project-/);
      expect(result.current.projects).toEqual([...defaultProjects, created]);
      await settle();
      expect(await readStored()).toEqual([...defaultProjects, created]);
    });

    it("updates only a project's name, icon and color", async () => {
      const { result } = await renderLoaded();

      await act(async () => {
        result.current.updateProject("coding", { name: "Code", color: "#6366F1", id: "hacked" } as never);
      });

      expect(result.current.projects[1]).toEqual({ id: "coding", name: "Code", icon: "Code2", color: "#6366F1" });
      await settle();
      expect((await readStored())[1]).toEqual({ id: "coding", name: "Code", icon: "Code2", color: "#6366F1" });
    });

    it("deletes a project and saves the removal", async () => {
      const { result } = await renderLoaded();

      await act(async () => {
        result.current.deleteProject("kerja");
      });

      expect(result.current.projects.map((project) => project.id)).toEqual(["personal", "coding", "kuliah"]);
      await settle();
      expect((await readStored()).map((project) => project.id)).toEqual(["personal", "coding", "kuliah"]);
    });

    it("never deletes the last project", async () => {
      const only: Project = { id: "only", name: "Only", icon: "Folder", color: "#22C55E" };
      await AsyncStorage.setItem("projects", JSON.stringify([only]));
      const { result } = await renderLoaded();

      await act(async () => {
        result.current.deleteProject("only");
      });

      expect(result.current.projects).toEqual([only]);
    });

    it("doesn't write the list back just because it was loaded", async () => {
      await AsyncStorage.setItem("projects", JSON.stringify(defaultProjects));
      const setItem = AsyncStorage.setItem as jest.Mock;
      const callsBefore = setItem.mock.calls.length;

      await renderLoaded();
      await settle();

      const projectWrites = setItem.mock.calls.slice(callsBefore).filter(([key]) => key === "projects");
      expect(projectWrites).toHaveLength(0);
    });

    it("keeps edits across a restart", async () => {
      const first = await renderLoaded();
      await act(async () => {
        first.result.current.addProject({ name: "Groceries", icon: "ShoppingCart", color: "#14B8A6" });
      });
      await settle();
      await first.unmount();

      const second = await renderLoaded();

      expect(second.result.current.projects.map((project) => project.name)).toContain("Groceries");
    });
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/storage/projectStorage src/context/ProjectsContext`
Expected: FAIL — the backup test gets `null`; the editing tests fail with "result.current.addProject is not a function" (and likewise `updateProject`, `deleteProject`). The "doesn't write back" test passes already (the current provider never writes) and pins that behavior through the rewrite.

- [ ] **Step 3: Back up a corrupt value**

In `src/storage/projectStorage.ts`, add `const CORRUPT_BACKUP_KEY = "projects.corrupt-backup";` below `STORAGE_KEY`, and replace the `catch` block with:
```ts
  } catch {
    // Projects can be edited now, so the next save would overwrite the
    // unreadable value — keep a copy first, as taskStorage does.
    await AsyncStorage.setItem(CORRUPT_BACKUP_KEY, raw);
    return defaultProjects;
  }
```

- [ ] **Step 4: Make the store editable**

Replace `src/context/ProjectsContext.tsx`:
```tsx
import { createContext, useCallback, useEffect, useReducer, useRef, useState, type ReactNode } from "react";
import type { Project } from "../types/project";
import { getAllProjects, saveAllProjects } from "../storage/projectStorage";

export type NewProjectInput = Pick<Project, "name" | "icon" | "color">;
export type ProjectChanges = Partial<NewProjectInput>;

type Action =
  | { type: "LOAD"; projects: Project[] }
  | { type: "ADD"; project: Project }
  | { type: "UPDATE"; id: string; changes: ProjectChanges }
  | { type: "DELETE"; id: string };

// Enforced at runtime too, as in TasksContext: a whole draft object passed as
// `changes` must never be able to overwrite a project's id.
function pickEditable(changes: ProjectChanges): ProjectChanges {
  const picked: ProjectChanges = {};
  if (changes.name !== undefined) picked.name = changes.name;
  if (changes.icon !== undefined) picked.icon = changes.icon;
  if (changes.color !== undefined) picked.color = changes.color;
  return picked;
}

function reducer(state: Project[], action: Action): Project[] {
  switch (action.type) {
    case "LOAD":
      return action.projects;
    case "ADD":
      return [...state, action.project];
    case "UPDATE":
      return state.map((project) =>
        project.id === action.id ? { ...project, ...pickEditable(action.changes) } : project
      );
    case "DELETE":
      // Every task needs a project, so the last one always stays (§3.7).
      if (state.length <= 1) return state;
      return state.filter((project) => project.id !== action.id);
    default:
      return state;
  }
}

let idCounter = 0;

function createProjectId(): string {
  idCounter += 1;
  return `project-${Date.now().toString(36)}-${idCounter.toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

export interface ProjectsContextValue {
  projects: Project[];
  isLoaded: boolean;
  loadError: Error | null;
  addProject: (input: NewProjectInput) => Project;
  updateProject: (id: string, changes: ProjectChanges) => void;
  deleteProject: (id: string) => void;
}

export const ProjectsContext = createContext<ProjectsContextValue | null>(null);

export function ProjectsProvider({ children }: { children: ReactNode }) {
  const [projects, dispatch] = useReducer(reducer, []);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState<Error | null>(null);
  const loadedProjectsRef = useRef<Project[] | null>(null);
  const writeQueueRef = useRef(Promise.resolve());

  useEffect(() => {
    let cancelled = false;
    getAllProjects()
      .then((loaded) => {
        if (cancelled) return;
        loadedProjectsRef.current = loaded;
        dispatch({ type: "LOAD", projects: loaded });
        setIsLoaded(true);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setLoadError(error instanceof Error ? error : new Error(String(error)));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    // Same rules as TasksContext: never write back what was just loaded, and
    // keep writes in order without letting one failure block the rest.
    if (!isLoaded || projects === loadedProjectsRef.current) return;
    writeQueueRef.current = writeQueueRef.current
      .then(() => saveAllProjects(projects))
      .catch(() => {});
  }, [projects, isLoaded]);

  const addProject = useCallback((input: NewProjectInput): Project => {
    const project: Project = { id: createProjectId(), name: input.name, icon: input.icon, color: input.color };
    dispatch({ type: "ADD", project });
    return project;
  }, []);
  const updateProject = useCallback(
    (id: string, changes: ProjectChanges) => dispatch({ type: "UPDATE", id, changes }),
    []
  );
  const deleteProject = useCallback((id: string) => dispatch({ type: "DELETE", id }), []);

  return (
    <ProjectsContext.Provider value={{ projects, isLoaded, loadError, addProject, updateProject, deleteProject }}>
      {children}
    </ProjectsContext.Provider>
  );
}
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx jest src/storage/projectStorage src/context/ProjectsContext`
Expected: PASS — projectStorage 5 tests, ProjectsContext 10 tests.

- [ ] **Step 6: Commit**

```bash
git add src/storage/projectStorage.ts src/storage/projectStorage.test.ts src/context/ProjectsContext.tsx src/context/ProjectsContext.test.tsx
git commit -m "feat: add, edit and delete projects in the project store"
```

---

### Task 4: Move a Project's Tasks

**Files:**
- Modify: `src/context/TasksContext.tsx`
- Modify: `src/context/TasksContext.test.tsx` (append one `describe`)

**Interfaces:**
- Produces: `TasksContextValue.moveTasksToProject(fromId: string, toId: string): void` — every task (open or completed) with `projectId === fromId` gets `projectId = toId`; nothing else changes. Task 10 consumes it.

- [ ] **Step 1: Write the failing test**

In `src/context/TasksContext.test.tsx`, add this block inside `describe("TasksProvider", …)`, just before the final `it("throws when used outside a TasksProvider", …)`:
```tsx
  describe("moveTasksToProject", () => {
    it("moves every task of a project, open and completed, and saves it", async () => {
      const { result } = await renderLoaded();
      let open!: Task;
      let done!: Task;
      let other!: Task;
      await act(async () => {
        open = result.current.addTask({ title: "Essay", projectId: "kuliah" });
        done = result.current.addTask({ title: "Quiz", projectId: "kuliah" });
        other = result.current.addTask({ title: "Refactor", projectId: "coding" });
      });
      await act(async () => {
        result.current.toggleComplete(done.id);
      });

      await act(async () => {
        result.current.moveTasksToProject("kuliah", "personal");
      });

      const byId = new Map(result.current.tasks.map((task) => [task.id, task]));
      expect(byId.get(open.id)?.projectId).toBe("personal");
      expect(byId.get(done.id)).toMatchObject({ projectId: "personal", completed: true });
      expect(byId.get(other.id)?.projectId).toBe("coding");
      await settle();
      expect((await readStored())?.map((task) => task.projectId).sort()).toEqual(["coding", "personal", "personal"]);
    });
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/context/TasksContext`
Expected: FAIL — "result.current.moveTasksToProject is not a function".

- [ ] **Step 3: Write the implementation**

In `src/context/TasksContext.tsx`:
- add `| { type: "MOVE_PROJECT"; fromId: string; toId: string }` to the `Action` union;
- add this case to `reducer`, before `default`:
```ts
    case "MOVE_PROJECT":
      return state.map((task) =>
        task.projectId === action.fromId ? { ...task, projectId: action.toId } : task
      );
```
- add `moveTasksToProject: (fromId: string, toId: string) => void;` to `TasksContextValue`;
- inside `TasksProvider`, after `toggleComplete`:
```ts
  const moveTasksToProject = useCallback(
    (fromId: string, toId: string) => dispatch({ type: "MOVE_PROJECT", fromId, toId }),
    []
  );
```
- add `moveTasksToProject` to the provider's `value` object.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest src/context`
Expected: PASS — TasksContext 18 tests, ProjectsContext 10 tests.

- [ ] **Step 5: Commit**

```bash
git add src/context/TasksContext.tsx src/context/TasksContext.test.tsx
git commit -m "feat: move a project's tasks to another project"
```

---

### Task 5: Project Icons on Task Rows

**Files:**
- Create: `src/components/projects/ProjectIcon.tsx`
- Test: `src/components/projects/ProjectIcon.test.tsx`
- Modify: `src/components/ui/Badge.tsx`, `src/components/ui/Badge.test.tsx`
- Modify: `src/components/tasks/TaskItem.tsx`, `src/components/tasks/TaskItem.test.tsx`

**Interfaces:**
- Consumes: `getProjectIcon`, `IconComponent` (Task 1).
- Produces: `ProjectIcon({ icon: string; color: string; size?: number; testID?: string })`; `Badge` gains `icon?: IconComponent` (drawn instead of the dot, testID `${testID}-icon`); task rows show the project badge with testID `task-project-${task.id}`. Tasks 8, 11 consume `ProjectIcon`.

- [ ] **Step 1: Write the failing tests**

Create `src/components/projects/ProjectIcon.test.tsx`:
```tsx
import { render, screen } from "@testing-library/react-native";
import { ProjectIcon } from "./ProjectIcon";

describe("ProjectIcon", () => {
  it("draws the catalog icon in the project's color", async () => {
    await render(<ProjectIcon icon="Code2" color="#3B82F6" testID="icon" />);
    const icon = screen.getByTestId("icon");
    expect(icon.props.className).toContain("lucide-code-xml");
    expect(icon.props.stroke).toBe("#3B82F6");
  });

  it("draws a folder for an icon name it doesn't know", async () => {
    await render(<ProjectIcon icon="Mystery" color="#22C55E" testID="icon" />);
    expect(screen.getByTestId("icon").props.className).toContain("lucide-folder");
  });
});
```

Append to `src/components/ui/Badge.test.tsx` (add `import { Folder } from "lucide-react-native";` at the top):
```tsx
  it("draws an icon in the given color instead of the dot when one is given", async () => {
    await render(<Badge label="Coding" color="#3B82F6" icon={Folder} testID="badge" />);
    expect(screen.getByTestId("badge-icon").props.stroke).toBe("#3B82F6");
    expect(screen.queryByTestId("badge-dot")).toBeNull();
  });
```
(inside the existing `describe`).

Append to `src/components/tasks/TaskItem.test.tsx` (inside its `describe`):
```tsx
  it("shows the project's icon in its color next to the project name", async () => {
    await render(<TaskItem task={buildTask()} project={project} onToggle={jest.fn()} onPress={jest.fn()} />);
    const icon = screen.getByTestId("task-project-t1-icon");
    expect(icon.props.className).toContain("lucide-code-xml");
    expect(icon.props.stroke).toBe("#3B82F6");
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/components/projects/ProjectIcon src/components/ui/Badge src/components/tasks/TaskItem`
Expected: FAIL — "Cannot find module './ProjectIcon'"; Badge and TaskItem cannot find `badge-icon` / `task-project-t1-icon`.

- [ ] **Step 3: Write the implementations**

Create `src/components/projects/ProjectIcon.tsx`:
```tsx
import { getProjectIcon } from "../../theme/projectCatalog";

interface ProjectIconProps {
  icon: string;
  color: string;
  size?: number;
  testID?: string;
}

export function ProjectIcon({ icon, color, size = 16, testID }: ProjectIconProps) {
  const Icon = getProjectIcon(icon);
  return <Icon size={size} color={color} testID={testID} />;
}
```

Replace `src/components/ui/Badge.tsx`:
```tsx
import { Text, View } from "react-native";
import type { IconComponent } from "../../theme/projectCatalog";

interface BadgeProps {
  label: string;
  color: string;
  icon?: IconComponent;
  testID?: string;
}

export function Badge({ label, color, icon: Icon, testID }: BadgeProps) {
  return (
    <View className="flex-row items-center gap-1" testID={testID}>
      {Icon ? (
        <Icon size={12} color={color} testID={testID ? `${testID}-icon` : undefined} />
      ) : (
        <View
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: color }}
          testID={testID ? `${testID}-dot` : undefined}
        />
      )}
      <Text className="text-xs text-text-secondary dark:text-text-secondary-dark">{label}</Text>
    </View>
  );
}
```

In `src/components/tasks/TaskItem.tsx`, add `import { getProjectIcon } from "../../theme/projectCatalog";` and replace the project badge line with:
```tsx
          {project ? (
            <Badge
              label={project.name}
              color={project.color}
              icon={getProjectIcon(project.icon)}
              testID={`task-project-${task.id}`}
            />
          ) : null}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest src/components/projects/ProjectIcon src/components/ui/Badge src/components/tasks/TaskItem`
Expected: PASS — ProjectIcon 2, Badge 2, TaskItem 9.

- [ ] **Step 5: Commit**

```bash
git add src/components/projects/ProjectIcon.tsx src/components/projects/ProjectIcon.test.tsx src/components/ui/Badge.tsx src/components/ui/Badge.test.tsx src/components/tasks/TaskItem.tsx src/components/tasks/TaskItem.test.tsx
git commit -m "feat: show project icons on task rows"
```

---

### Task 6: Project Icons in Pickers (OptionList, Dropdown, Task Form, Filter Sheet)

**Files:**
- Modify: `src/components/ui/OptionList.tsx`, `src/components/ui/OptionList.test.tsx`
- Modify: `src/components/ui/Dropdown.tsx` (list its options through `OptionList`), `src/components/ui/Dropdown.test.tsx`
- Modify: `src/components/tasks/TaskForm.tsx`, `src/components/tasks/TaskForm.test.tsx`
- Modify: `src/components/tasks/TaskFilterBar.tsx`, `src/components/tasks/TaskFilterBar.test.tsx`

**Interfaces:**
- Consumes: `getProjectIcon`, `IconComponent` (Task 1).
- Produces: `ListOption` gains `icon?: IconComponent` (drawn in `color`, testID `${testID}-${value}-icon`, replacing the dot). `DropdownOption` becomes an alias of `ListOption`; Dropdown options become radio rows (`checked`) with the same testIDs `${testID}-option-${value}`; the trigger shows the chosen option's icon (testID `${testID}-icon`). Task 10 consumes `OptionList` with icons.

- [ ] **Step 1: Write the failing tests**

Append to `src/components/ui/OptionList.test.tsx` (add `import { Folder } from "lucide-react-native";` at the top; test goes inside the `describe`):
```tsx
  it("draws an option's icon in its color instead of a dot", async () => {
    await render(
      <OptionList
        options={[{ value: "coding", label: "Coding", color: "#3B82F6", icon: Folder }]}
        selected={[]}
        onSelect={jest.fn()}
        mode="multiple"
        testID="opt"
      />
    );
    expect(screen.getByTestId("opt-coding-icon").props.stroke).toBe("#3B82F6");
  });
```

Append to `src/components/ui/Dropdown.test.tsx` (add `import { Folder } from "lucide-react-native";` at the top; test goes inside the `describe`):
```tsx
  it("shows option icons, on the button and in the list, and marks the chosen option as checked", async () => {
    const withIcons = options.map((option) => ({ ...option, icon: Folder }));
    await render(<Dropdown label="Project" value="personal" options={withIcons} onChange={jest.fn()} testID="project" />);
    expect(screen.getByTestId("project-icon").props.stroke).toBe("#22C55E");

    await fireEvent.press(screen.getByTestId("project"));

    expect(screen.getByTestId("project-option-coding-icon").props.stroke).toBe("#3B82F6");
    const chosen = screen.getByTestId("project-option-personal");
    expect(chosen.props.accessibilityRole).toBe("radio");
    expect(chosen.props.accessibilityState).toMatchObject({ checked: true });
  });
```

Append to `src/components/tasks/TaskForm.test.tsx` (inside its `describe`):
```tsx
  it("shows each project's icon in the project picker", async () => {
    await renderForm();
    await fireEvent.press(screen.getByTestId("task-project"));
    expect(screen.getByTestId("task-project-option-kuliah-icon").props.className).toContain("lucide-graduation-cap");
  });
```

Append to `src/components/tasks/TaskFilterBar.test.tsx` (inside its `describe`):
```tsx
  it("shows each project's icon in the Project sheet", async () => {
    await renderBar();
    await fireEvent.press(screen.getByTestId("filter-project"));
    expect(screen.getByTestId("project-option-kuliah-icon").props.className).toContain("lucide-graduation-cap");
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/components/ui/OptionList src/components/ui/Dropdown src/components/tasks/TaskForm src/components/tasks/TaskFilterBar`
Expected: FAIL — each new test cannot find its `…-icon` testID (the Dropdown test also expects role `radio`).

- [ ] **Step 3: Icons in `OptionList`**

In `src/components/ui/OptionList.tsx`:
- add `import type { IconComponent } from "../../theme/projectCatalog";`
- add `icon?: IconComponent;` to `ListOption`
- replace the leading dot inside the row with:
```tsx
            {Icon ? (
              <Icon size={16} color={option.color ?? palette.textSecondary} testID={`${testID}-${option.value}-icon`} />
            ) : option.color ? (
              <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: option.color }} />
            ) : null}
```
- and add `const Icon = option.icon;` next to `const isSelected = …` in the `map` callback.

- [ ] **Step 4: `Dropdown` lists through `OptionList`**

Replace `src/components/ui/Dropdown.tsx`:
```tsx
import { useState } from "react";
import { Keyboard, Pressable, Text, View } from "react-native";
import { useColorScheme } from "nativewind";
import { ChevronDown } from "lucide-react-native";
import { colors } from "../../theme/colors";
import { OptionList, type ListOption } from "./OptionList";
import { Sheet } from "./Sheet";

export type DropdownOption = ListOption;

interface DropdownProps {
  label: string;
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  testID?: string;
}

export function Dropdown({ label, value, options, onChange, testID = "dropdown" }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  const selected = options.find((option) => option.value === value);
  const SelectedIcon = selected?.icon;

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? "None"}`}
        onPress={() => {
          // On iOS the keyboard sits above RN modals and would cover the sheet.
          Keyboard.dismiss();
          setOpen(true);
        }}
        className="min-h-11 flex-row items-center gap-2 rounded-sm border border-border px-3 dark:border-border-dark"
        testID={testID}
      >
        {SelectedIcon ? (
          <SelectedIcon size={16} color={selected?.color ?? palette.textSecondary} testID={`${testID}-icon`} />
        ) : selected?.color ? (
          <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: selected.color }} />
        ) : null}
        <Text className="flex-1 text-base text-text-primary dark:text-text-primary-dark">
          {selected?.label ?? "None"}
        </Text>
        <ChevronDown size={16} color={palette.textSecondary} />
      </Pressable>
      <Sheet visible={open} title={label} onClose={() => setOpen(false)} testID={`${testID}-sheet`}>
        <OptionList
          mode="single"
          options={options}
          selected={[value]}
          onSelect={(next) => {
            onChange(next);
            setOpen(false);
          }}
          testID={`${testID}-option`}
        />
      </Sheet>
    </>
  );
}
```

- [ ] **Step 5: Pass project icons from the form and the filter sheet**

In `src/components/tasks/TaskForm.tsx`, add `import { getProjectIcon } from "../../theme/projectCatalog";` and change the Dropdown's `options` to:
```tsx
            options={projects.map((project) => ({
              value: project.id,
              label: project.name,
              color: project.color,
              icon: getProjectIcon(project.icon),
            }))}
```

In `src/components/tasks/TaskFilterBar.tsx`, add `import { getProjectIcon } from "../../theme/projectCatalog";` and change the project sheet's `options` to:
```tsx
          options={projects.map((project) => ({
            value: project.id,
            label: project.name,
            color: project.color,
            icon: getProjectIcon(project.icon),
          }))}
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `npx jest src/components/ui/OptionList src/components/ui/Dropdown src/components/tasks/TaskForm src/components/tasks/TaskFilterBar`
Expected: PASS — OptionList 4, Dropdown 6, TaskForm 13, TaskFilterBar 12.

- [ ] **Step 7: Commit**

```bash
git add src/components/ui/OptionList.tsx src/components/ui/OptionList.test.tsx src/components/ui/Dropdown.tsx src/components/ui/Dropdown.test.tsx src/components/tasks/TaskForm.tsx src/components/tasks/TaskForm.test.tsx src/components/tasks/TaskFilterBar.tsx src/components/tasks/TaskFilterBar.test.tsx
git commit -m "feat: show project icons in the project picker and filter sheet"
```

---

### Task 7: `IconPicker` and `ColorPicker`

**Files:**
- Create: `src/components/projects/IconPicker.tsx`, `src/components/projects/ColorPicker.tsx`
- Test: `src/components/projects/IconPicker.test.tsx`, `src/components/projects/ColorPicker.test.tsx`

**Interfaces:**
- Consumes: `PROJECT_ICONS`, `PROJECT_COLORS` (Task 1).
- Produces: `IconPicker({ value: string; color: string; onChange(name: string); testID?: string })` — options `${testID}-${name}` (default testID `"icon-option"`), icons `${testID}-${name}-icon`; `ColorPicker({ value: string; onChange(hex: string); testID?: string })` — options `${testID}-${lowercase name}` (default testID `"color-option"`), check mark `${testID}-${lowercase name}-check`. Both are radio groups. Task 8 consumes them.

- [ ] **Step 1: Write the failing tests**

Create `src/components/projects/IconPicker.test.tsx`:
```tsx
import { fireEvent, render, screen } from "@testing-library/react-native";
import { PROJECT_ICONS } from "../../theme/projectCatalog";
import { IconPicker } from "./IconPicker";

describe("IconPicker", () => {
  it("offers every catalog icon as a radio button, with only the chosen one checked", async () => {
    await render(<IconPicker value="Heart" color="#EC4899" onChange={jest.fn()} />);
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(PROJECT_ICONS.length);
    expect(screen.getByTestId("icon-option-Heart").props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByTestId("icon-option-Star").props.accessibilityState).toMatchObject({ checked: false });
    expect(screen.getByTestId("icon-option-Heart").props.accessibilityLabel).toBe("Heart");
  });

  it("draws the icons in the chosen color", async () => {
    await render(<IconPicker value="Heart" color="#EC4899" onChange={jest.fn()} />);
    expect(screen.getByTestId("icon-option-Star-icon").props.stroke).toBe("#EC4899");
  });

  it("reports the pressed icon's stored name", async () => {
    const onChange = jest.fn();
    await render(<IconPicker value="Heart" color="#EC4899" onChange={onChange} />);
    await fireEvent.press(screen.getByTestId("icon-option-Code2"));
    expect(onChange).toHaveBeenCalledWith("Code2");
  });
});
```

Create `src/components/projects/ColorPicker.test.tsx`:
```tsx
import { fireEvent, render, screen } from "@testing-library/react-native";
import { ColorPicker } from "./ColorPicker";

describe("ColorPicker", () => {
  it("offers the 10 colors as radio buttons named by color", async () => {
    await render(<ColorPicker value="#F97316" onChange={jest.fn()} />);
    expect(screen.getAllByRole("radio")).toHaveLength(10);
    const orange = screen.getByTestId("color-option-orange");
    expect(orange.props.accessibilityLabel).toBe("Orange");
    expect(orange.props.accessibilityState).toMatchObject({ checked: true });
  });

  it("marks only the chosen color with a check, matching hex case-insensitively", async () => {
    await render(<ColorPicker value="#f97316" onChange={jest.fn()} />);
    expect(screen.getByTestId("color-option-orange-check")).toBeTruthy();
    expect(screen.queryByTestId("color-option-blue-check")).toBeNull();
  });

  it("reports the pressed color's hex", async () => {
    const onChange = jest.fn();
    await render(<ColorPicker value="#F97316" onChange={onChange} />);
    await fireEvent.press(screen.getByTestId("color-option-teal"));
    expect(onChange).toHaveBeenCalledWith("#14B8A6");
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/components/projects/IconPicker src/components/projects/ColorPicker`
Expected: FAIL with "Cannot find module './IconPicker'" and "Cannot find module './ColorPicker'"

- [ ] **Step 3: Write the implementations**

Create `src/components/projects/IconPicker.tsx`:
```tsx
import { Pressable, View } from "react-native";
import { PROJECT_ICONS } from "../../theme/projectCatalog";

interface IconPickerProps {
  value: string;
  color: string;
  onChange: (name: string) => void;
  testID?: string;
}

export function IconPicker({ value, color, onChange, testID = "icon-option" }: IconPickerProps) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Icon" className="flex-row flex-wrap gap-2">
      {PROJECT_ICONS.map(({ name, label, Icon }) => {
        const selected = name === value;
        return (
          <Pressable
            key={name}
            accessibilityRole="radio"
            accessibilityLabel={label}
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(name)}
            className={`h-11 w-11 items-center justify-center rounded-lg border-2 ${
              selected ? "border-accent dark:border-accent-dark" : "border-transparent"
            }`}
            testID={`${testID}-${name}`}
          >
            <Icon size={20} color={color} testID={`${testID}-${name}-icon`} />
          </Pressable>
        );
      })}
    </View>
  );
}
```

Create `src/components/projects/ColorPicker.tsx`:
```tsx
import { Pressable, View } from "react-native";
import { Check } from "lucide-react-native";
import { PROJECT_COLORS } from "../../theme/projectCatalog";

interface ColorPickerProps {
  value: string;
  onChange: (hex: string) => void;
  testID?: string;
}

export function ColorPicker({ value, onChange, testID = "color-option" }: ColorPickerProps) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Color" className="flex-row flex-wrap gap-2">
      {PROJECT_COLORS.map(({ name, hex }) => {
        const selected = hex.toUpperCase() === value.toUpperCase();
        const id = `${testID}-${name.toLowerCase()}`;
        return (
          <Pressable
            key={hex}
            accessibilityRole="radio"
            accessibilityLabel={name}
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(hex)}
            className={`h-11 w-11 items-center justify-center rounded-full border-2 ${
              selected ? "border-text-primary dark:border-text-primary-dark" : "border-transparent"
            }`}
            testID={id}
          >
            <View className="h-8 w-8 items-center justify-center rounded-full" style={{ backgroundColor: hex }}>
              {selected ? <Check size={16} color="#FFFFFF" testID={`${id}-check`} /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest src/components/projects/IconPicker src/components/projects/ColorPicker`
Expected: PASS, 6 tests (3 each).

- [ ] **Step 5: Commit**

```bash
git add src/components/projects/IconPicker.tsx src/components/projects/IconPicker.test.tsx src/components/projects/ColorPicker.tsx src/components/projects/ColorPicker.test.tsx
git commit -m "feat: add icon and color pickers for projects"
```

---

### Task 8: `ProjectForm`

**Files:**
- Create: `src/components/projects/ProjectForm.tsx`
- Test: `src/components/projects/ProjectForm.test.tsx`

**Interfaces:**
- Consumes: `IconPicker`, `ColorPicker` (Task 7), `ProjectIcon` (Task 5), `validateProjectName`, `PROJECT_NAME_MAX_LENGTH` (Task 2).
- Produces: `ProjectFormValues { name: string; icon: string; color: string }`; `ProjectForm({ projects: Project[]; initialValues: ProjectFormValues; editingId?: string; submitLabel: string; onSubmit(values: ProjectFormValues): void; footer?: ReactNode })`. testIDs: `project-name-input`, `project-name-error`, `project-preview`, `project-preview-icon`, `project-submit`. Submitted names are trimmed. With `editingId`, Save is disabled while nothing changed. Tasks 9 and 10 consume it.

- [ ] **Step 1: Write the failing test**

Create `src/components/projects/ProjectForm.test.tsx`:
```tsx
import type { ReactNode } from "react";
import { Text } from "react-native";
import { fireEvent, render, screen, within } from "@testing-library/react-native";
import { defaultProjects } from "../../data/seedData";
import { ProjectForm, type ProjectFormValues } from "./ProjectForm";

const blank: ProjectFormValues = { name: "", icon: "Folder", color: "#14B8A6" };
const coding: ProjectFormValues = { name: "Coding", icon: "Code2", color: "#3B82F6" };

async function renderNew() {
  const onSubmit = jest.fn();
  await render(<ProjectForm projects={defaultProjects} initialValues={blank} submitLabel="Create Project" onSubmit={onSubmit} />);
  return onSubmit;
}

async function renderEditingCoding(footer?: ReactNode) {
  const onSubmit = jest.fn();
  await render(
    <ProjectForm
      projects={defaultProjects}
      initialValues={coding}
      editingId="coding"
      submitLabel="Save"
      onSubmit={onSubmit}
      footer={footer}
    />
  );
  return onSubmit;
}

async function typeName(text: string) {
  await fireEvent.changeText(screen.getByTestId("project-name-input"), text);
}

async function submit() {
  await fireEvent.press(screen.getByTestId("project-submit"));
}

describe("ProjectForm", () => {
  it("refuses to save without a name and says why", async () => {
    const onSubmit = await renderNew();
    await submit();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Name is required")).toBeTruthy();
  });

  it("rejects another project's name, ignoring case and spaces", async () => {
    const onSubmit = await renderNew();
    await typeName("  kuliah ");
    await submit();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("A project with that name already exists")).toBeTruthy();
  });

  it("clears the name error as soon as the user types", async () => {
    await renderNew();
    await submit();
    await typeName("G");
    expect(screen.queryByText("Name is required")).toBeNull();
  });

  it("saves the trimmed name with the chosen icon and color", async () => {
    const onSubmit = await renderNew();
    await typeName("  Groceries ");
    await fireEvent.press(screen.getByTestId("icon-option-ShoppingCart"));
    await fireEvent.press(screen.getByTestId("color-option-pink"));
    await submit();
    expect(onSubmit).toHaveBeenCalledWith({ name: "Groceries", icon: "ShoppingCart", color: "#EC4899" });
  });

  it("previews the project as it will look", async () => {
    await renderNew();
    await typeName("Gym");
    await fireEvent.press(screen.getByTestId("icon-option-Dumbbell"));
    await fireEvent.press(screen.getByTestId("color-option-indigo"));

    expect(within(screen.getByTestId("project-preview")).getByText("Gym")).toBeTruthy();
    const icon = screen.getByTestId("project-preview-icon");
    expect(icon.props.className).toContain("lucide-dumbbell");
    expect(icon.props.stroke).toBe("#6366F1");
  });

  it("keeps Save disabled while an existing project is unchanged", async () => {
    const onSubmit = await renderEditingCoding();
    expect(screen.getByTestId("project-submit").props.accessibilityState).toMatchObject({ disabled: true });
    await submit();
    expect(onSubmit).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId("color-option-purple"));

    expect(screen.getByTestId("project-submit").props.accessibilityState).toMatchObject({ disabled: false });
    await submit();
    expect(onSubmit).toHaveBeenCalledWith({ name: "Coding", icon: "Code2", color: "#A855F7" });
  });

  it("lets a project keep its own name in a different case", async () => {
    const onSubmit = await renderEditingCoding();
    await typeName("CODING");
    await submit();
    expect(onSubmit).toHaveBeenCalledWith({ name: "CODING", icon: "Code2", color: "#3B82F6" });
  });

  it("saves only once when Save is tapped twice quickly", async () => {
    const onSubmit = await renderNew();
    await typeName("Groceries");
    await submit();
    await submit();
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("renders a footer below the save button", async () => {
    await renderEditingCoding(<Text>Footer content</Text>);
    expect(screen.getByText("Footer content")).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/components/projects/ProjectForm`
Expected: FAIL with "Cannot find module './ProjectForm'"

- [ ] **Step 3: Write the implementation**

Create `src/components/projects/ProjectForm.tsx`:
```tsx
import { useRef, useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useColorScheme } from "nativewind";
import type { Project } from "../../types/project";
import { colors } from "../../theme/colors";
import { PROJECT_NAME_MAX_LENGTH, validateProjectName } from "../../utils/projectRules";
import { ColorPicker } from "./ColorPicker";
import { IconPicker } from "./IconPicker";
import { ProjectIcon } from "./ProjectIcon";

export interface ProjectFormValues {
  name: string;
  icon: string;
  color: string;
}

interface ProjectFormProps {
  projects: Project[];
  initialValues: ProjectFormValues;
  editingId?: string;
  submitLabel: string;
  onSubmit: (values: ProjectFormValues) => void;
  footer?: ReactNode;
}

function FieldLabel({ children }: { children: ReactNode }) {
  return <Text className="mb-1.5 text-sm font-medium text-text-primary dark:text-text-primary-dark">{children}</Text>;
}

export function ProjectForm({ projects, initialValues, editingId, submitLabel, onSubmit, footer }: ProjectFormProps) {
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  const [name, setName] = useState(initialValues.name);
  const [icon, setIcon] = useState(initialValues.icon);
  const [color, setColor] = useState(initialValues.color);
  const [nameError, setNameError] = useState<string | null>(null);
  // The screen closes right after a save; a second tap during the closing
  // transition must not create or save the project twice.
  const submittedRef = useRef(false);

  const unchanged =
    editingId !== undefined &&
    name.trim() === initialValues.name &&
    icon === initialValues.icon &&
    color === initialValues.color;

  function handleSubmit() {
    if (submittedRef.current || unchanged) return;
    const error = validateProjectName(name, projects, editingId);
    if (error) {
      setNameError(error);
      return;
    }
    submittedRef.current = true;
    onSubmit({ name: name.trim(), icon, color });
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1">
      <ScrollView className="flex-1" contentContainerClassName="gap-5 px-4 pb-10 pt-4" keyboardShouldPersistTaps="handled">
        <View>
          <FieldLabel>
            Name <Text className="text-red-600 dark:text-red-400">*</Text>
          </FieldLabel>
          <TextInput
            value={name}
            onChangeText={(text) => {
              setName(text);
              if (nameError) setNameError(null);
            }}
            placeholder="Project name"
            placeholderTextColor={palette.textSecondary}
            maxLength={PROJECT_NAME_MAX_LENGTH}
            autoFocus
            returnKeyType="done"
            accessibilityLabel="Name"
            className="min-h-11 rounded-sm border border-border px-3 text-base text-text-primary dark:border-border-dark dark:text-text-primary-dark"
            testID="project-name-input"
          />
          {nameError ? (
            <Text
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
              className="mt-1 text-sm text-red-600 dark:text-red-400"
              testID="project-name-error"
            >
              {nameError}
            </Text>
          ) : null}
        </View>

        <View>
          <FieldLabel>Icon</FieldLabel>
          <IconPicker value={icon} color={color} onChange={setIcon} />
        </View>

        <View>
          <FieldLabel>Color</FieldLabel>
          <ColorPicker value={color} onChange={setColor} />
        </View>

        <View>
          <FieldLabel>Preview</FieldLabel>
          <View
            className="min-h-11 flex-row items-center gap-2 rounded-lg border border-border px-3 dark:border-border-dark"
            testID="project-preview"
          >
            <ProjectIcon icon={icon} color={color} testID="project-preview-icon" />
            <Text numberOfLines={1} className="flex-1 text-base text-text-primary dark:text-text-primary-dark">
              {name.trim() || "Project name"}
            </Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={submitLabel}
          disabled={unchanged}
          onPress={handleSubmit}
          className={`min-h-11 items-center justify-center rounded-lg bg-accent ${unchanged ? "opacity-50" : ""}`}
          testID="project-submit"
        >
          <Text className="text-base font-medium text-white">{submitLabel}</Text>
        </Pressable>
        {footer}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/components/projects/ProjectForm`
Expected: PASS, 9 tests.

- [ ] **Step 5: Commit**

```bash
git add src/components/projects/ProjectForm.tsx src/components/projects/ProjectForm.test.tsx
git commit -m "feat: add the project form with name rules, pickers and preview"
```

---

### Task 9: New Project Screen

**Files:**
- Create: `app/project/new.tsx`
- Modify: `app/_layout.tsx` (register both project routes as modals)
- Test: `src/__tests__/routes/new-project.test.tsx`

**Interfaces:**
- Consumes: `ProjectForm` (Task 8), `addProject` (Task 3), `DEFAULT_PROJECT_ICON` (Task 1), `pickDefaultColor` (Task 2).
- Produces: route `/project/new`. Task 11 pushes it.

- [ ] **Step 1: Write the failing test**

Create `src/__tests__/routes/new-project.test.tsx`:
```tsx
import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import NewProjectScreen from "../../../app/project/new";
import type { Project } from "../../types/project";
import { renderWithProviders } from "../../test-utils/renderWithProviders";

jest.mock("expo-router", () => ({ useRouter: jest.fn() }));

const mockBack = jest.fn();

async function readProjects(): Promise<Project[]> {
  return JSON.parse((await AsyncStorage.getItem("projects")) as string);
}

describe("New project screen", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ back: mockBack, push: jest.fn() });
  });

  it("creates a project with the Folder icon and the first unused color, then closes", async () => {
    await renderWithProviders(<NewProjectScreen />);

    await fireEvent.changeText(await screen.findByTestId("project-name-input"), "Groceries");
    await fireEvent.press(screen.getByTestId("project-submit"));

    expect(mockBack).toHaveBeenCalled();
    await waitFor(async () => {
      const stored = await readProjects();
      expect(stored).toHaveLength(5);
      expect(stored[4]).toMatchObject({ name: "Groceries", icon: "Folder", color: "#14B8A6" });
    });
  });

  it("stays open when the name is already taken", async () => {
    await renderWithProviders(<NewProjectScreen />);

    await fireEvent.changeText(await screen.findByTestId("project-name-input"), "coding");
    await fireEvent.press(screen.getByTestId("project-submit"));

    expect(screen.getByText("A project with that name already exists")).toBeTruthy();
    expect(mockBack).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/__tests__/routes/new-project`
Expected: FAIL with "Cannot find module '../../../app/project/new'"

- [ ] **Step 3: Write the route**

Create `app/project/new.tsx`:
```tsx
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ModalHeader } from "../../src/components/layout/ModalHeader";
import { ProjectForm } from "../../src/components/projects/ProjectForm";
import { LoadErrorMessage } from "../../src/components/ui/LoadErrorMessage";
import { useProjects } from "../../src/hooks/useProjects";
import { DEFAULT_PROJECT_ICON } from "../../src/theme/projectCatalog";
import { pickDefaultColor } from "../../src/utils/projectRules";

export default function NewProjectScreen() {
  const router = useRouter();
  const { projects, isLoaded, loadError, addProject } = useProjects();

  return (
    <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-bg dark:bg-bg-dark">
      <ModalHeader title="New Project" onClose={() => router.back()} />
      {loadError ? (
        <LoadErrorMessage />
      ) : isLoaded ? (
        <ProjectForm
          projects={projects}
          initialValues={{ name: "", icon: DEFAULT_PROJECT_ICON, color: pickDefaultColor(projects) }}
          submitLabel="Create Project"
          onSubmit={(values) => {
            addProject(values);
            router.back();
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}
```

In `app/_layout.tsx`, add below the `quick-add` screen:
```tsx
            <Stack.Screen name="project/new" options={{ presentation: "modal" }} />
            <Stack.Screen name="project/[id]" options={{ presentation: "modal" }} />
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/__tests__/routes/new-project`
Expected: PASS, 2 tests.

- [ ] **Step 5: Commit**

```bash
git add app/project/new.tsx app/_layout.tsx src/__tests__/routes/new-project.test.tsx
git commit -m "feat: create projects from the New Project screen"
```

---

### Task 10: Edit and Delete Project Screen

**Files:**
- Modify: `src/components/ui/ConfirmDialog.tsx` (optional `children` between message and buttons), `src/components/ui/ConfirmDialog.test.tsx`
- Create: `app/project/[id].tsx`
- Test: `src/__tests__/routes/edit-project.test.tsx`

**Interfaces:**
- Consumes: `ProjectForm` (Task 8), `updateProject`, `deleteProject` (Task 3), `moveTasksToProject` (Task 4), `OptionList` with icons (Task 6), `getProjectIcon` (Task 1).
- Produces: route `/project/<id>`; testIDs `project-delete`, `project-delete-blocked`, `not-found-back`, move-target options `move-target-<id>`. `ConfirmDialog` gains `children?: ReactNode`. Task 11 pushes this route.

- [ ] **Step 1: Write the failing tests**

Append to `src/components/ui/ConfirmDialog.test.tsx` (add `import { Text } from "react-native";` at the top; test goes inside the `describe`):
```tsx
  it("shows extra content between the message and the buttons", async () => {
    await renderDialog({ children: <Text>Pick a project</Text> });
    expect(screen.getByText("Pick a project")).toBeTruthy();
  });
```

Create `src/__tests__/routes/edit-project.test.tsx`:
```tsx
import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLocalSearchParams, useRouter } from "expo-router";
import EditProjectScreen from "../../../app/project/[id]";
import type { Project } from "../../types/project";
import type { Task } from "../../types/task";
import { renderWithProviders } from "../../test-utils/renderWithProviders";

jest.mock("expo-router", () => ({ useRouter: jest.fn(), useLocalSearchParams: jest.fn() }));

const mockBack = jest.fn();

function buildTask(overrides: Partial<Task>): Task {
  return {
    id: "t",
    title: "T",
    completed: false,
    priority: "medium",
    projectId: "personal",
    createdAt: "2026-09-20T01:00:00.000Z",
    completedAt: null,
    ...overrides,
  };
}

async function readProjects(): Promise<Project[]> {
  return JSON.parse((await AsyncStorage.getItem("projects")) as string);
}

async function readTasks(): Promise<Task[]> {
  return JSON.parse((await AsyncStorage.getItem("tasks")) as string);
}

async function openEditor(id: string) {
  (useLocalSearchParams as jest.Mock).mockReturnValue({ id });
  await renderWithProviders(<EditProjectScreen />);
}

describe("Edit project screen", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ back: mockBack, push: jest.fn() });
  });

  it("saves a renamed project and closes", async () => {
    await openEditor("coding");

    await fireEvent.changeText(await screen.findByTestId("project-name-input"), "Code");
    await fireEvent.press(screen.getByTestId("project-submit"));

    expect(mockBack).toHaveBeenCalled();
    await waitFor(async () =>
      expect((await readProjects()).find((project) => project.id === "coding")?.name).toBe("Code")
    );
  });

  it("says so when the project no longer exists", async () => {
    await openEditor("gone");
    expect(await screen.findByText("Project not found")).toBeTruthy();
  });

  it("deletes a project without tasks once confirmed", async () => {
    await openEditor("kerja");

    await fireEvent.press(await screen.findByTestId("project-delete"));
    expect(screen.getByText('Delete "Kerja"?')).toBeTruthy();
    expect(screen.getByText("This can't be undone.")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("confirm-dialog-confirm"));

    expect(mockBack).toHaveBeenCalled();
    await waitFor(async () =>
      expect((await readProjects()).map((project) => project.id)).toEqual(["personal", "coding", "kuliah"])
    );
  });

  it("moves every task, open and completed, to the chosen project and deletes the project", async () => {
    await AsyncStorage.setItem(
      "tasks",
      JSON.stringify([
        buildTask({ id: "t1", projectId: "kuliah" }),
        buildTask({ id: "t2", projectId: "kuliah", completed: true, completedAt: "2026-09-29T01:00:00.000Z" }),
        buildTask({ id: "t3", projectId: "coding" }),
      ])
    );
    await openEditor("kuliah");

    await fireEvent.press(await screen.findByTestId("project-delete"));
    expect(screen.getByText("Its 2 tasks will move to:")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("move-target-kerja"));
    await fireEvent.press(screen.getByTestId("confirm-dialog-confirm"));

    await waitFor(async () => {
      expect((await readTasks()).map((task) => [task.id, task.projectId])).toEqual([
        ["t1", "kerja"],
        ["t2", "kerja"],
        ["t3", "coding"],
      ]);
      expect((await readProjects()).map((project) => project.id)).toEqual(["personal", "coding", "kerja"]);
    });
    expect((await readTasks())[1]).toMatchObject({ completed: true, completedAt: "2026-09-29T01:00:00.000Z" });
  });

  it("moves tasks to the first remaining project unless another is chosen", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify([buildTask({ id: "t1", projectId: "kuliah" })]));
    await openEditor("kuliah");

    await fireEvent.press(await screen.findByTestId("project-delete"));
    expect(screen.getByText("Its 1 task will move to:")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("confirm-dialog-confirm"));

    await waitFor(async () => expect((await readTasks())[0].projectId).toBe("personal"));
  });

  it("won't delete the last project", async () => {
    await AsyncStorage.setItem(
      "projects",
      JSON.stringify([{ id: "only", name: "Only", icon: "Folder", color: "#22C55E" }])
    );
    await openEditor("only");

    expect(await screen.findByText("You need at least one project.")).toBeTruthy();
    expect(screen.queryByTestId("project-delete")).toBeNull();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/components/ui/ConfirmDialog src/__tests__/routes/edit-project`
Expected: FAIL — ConfirmDialog cannot find "Pick a project"; the route suite fails with "Cannot find module '../../../app/project/[id]'".

- [ ] **Step 3: `ConfirmDialog` children**

In `src/components/ui/ConfirmDialog.tsx`:
- change the import line to `import type { ReactNode } from "react";` plus the existing react-native import;
- add `children?: ReactNode;` to `ConfirmDialogProps` and `children` to the destructured props;
- directly after the message `<Text>`, add:
```tsx
          {children ? <View className="mt-3">{children}</View> : null}
```

- [ ] **Step 4: Write the route**

Create `app/project/[id].tsx`:
```tsx
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ModalHeader } from "../../src/components/layout/ModalHeader";
import { ProjectForm } from "../../src/components/projects/ProjectForm";
import { ConfirmDialog } from "../../src/components/ui/ConfirmDialog";
import { LoadErrorMessage } from "../../src/components/ui/LoadErrorMessage";
import { OptionList } from "../../src/components/ui/OptionList";
import { useProjects } from "../../src/hooks/useProjects";
import { useTasks } from "../../src/hooks/useTasks";
import { getProjectIcon } from "../../src/theme/projectCatalog";

export default function EditProjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { projects, isLoaded: projectsLoaded, loadError: projectsError, updateProject, deleteProject } =
    useProjects();
  const { tasks, isLoaded: tasksLoaded, loadError: tasksError, moveTasksToProject } = useTasks();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [chosenTargetId, setChosenTargetId] = useState<string | null>(null);
  // Hides the body once a delete is confirmed, so the closing modal doesn't
  // flash "Project not found" while it animates away.
  const [closing, setClosing] = useState(false);
  const loadError = projectsError ?? tasksError;
  const project = projects.find((candidate) => candidate.id === id);
  const otherProjects = projects.filter((candidate) => candidate.id !== id);
  const taskCount = tasks.filter((task) => task.projectId === id).length;
  const targetId = chosenTargetId ?? otherProjects[0]?.id;

  function confirmDelete() {
    if (!project) return;
    setConfirmingDelete(false);
    setClosing(true);
    // Move first, so no task ever points at a project that no longer exists (§3.7).
    if (taskCount > 0 && targetId) moveTasksToProject(project.id, targetId);
    deleteProject(project.id);
    router.back();
  }

  function renderBody() {
    if (closing) return null;
    if (loadError) return <LoadErrorMessage />;
    if (!projectsLoaded || !tasksLoaded) return null;
    if (!project) {
      return (
        <View className="items-center px-6 py-12">
          <Text className="text-base text-text-primary dark:text-text-primary-dark">Project not found</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            className="mt-4 min-h-11 justify-center rounded-lg border border-border px-4 dark:border-border-dark"
            testID="not-found-back"
          >
            <Text className="font-medium text-text-primary dark:text-text-primary-dark">Go back</Text>
          </Pressable>
        </View>
      );
    }
    return (
      <ProjectForm
        key={project.id}
        projects={projects}
        initialValues={{ name: project.name, icon: project.icon, color: project.color }}
        editingId={project.id}
        submitLabel="Save"
        onSubmit={(values) => {
          updateProject(project.id, values);
          router.back();
        }}
        footer={
          otherProjects.length === 0 ? (
            <Text
              className="text-center text-sm text-text-secondary dark:text-text-secondary-dark"
              testID="project-delete-blocked"
            >
              You need at least one project.
            </Text>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Delete project"
              onPress={() => setConfirmingDelete(true)}
              className="min-h-11 items-center justify-center rounded-lg border border-red-600 dark:border-red-400"
              testID="project-delete"
            >
              <Text className="text-base font-medium text-red-600 dark:text-red-400">Delete Project</Text>
            </Pressable>
          )
        }
      />
    );
  }

  return (
    <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-bg dark:bg-bg-dark">
      <ModalHeader title="Edit Project" onClose={() => router.back()} />
      {renderBody()}
      <ConfirmDialog
        visible={confirmingDelete && project !== undefined}
        title={project ? `Delete "${project.name}"?` : ""}
        message={
          taskCount > 0 ? `Its ${taskCount} ${taskCount === 1 ? "task" : "tasks"} will move to:` : "This can't be undone."
        }
        confirmLabel={taskCount > 0 ? "Delete & move" : "Delete"}
        destructive
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={confirmDelete}
      >
        {taskCount > 0 ? (
          <ScrollView className="max-h-60">
            <OptionList
              mode="single"
              options={otherProjects.map((candidate) => ({
                value: candidate.id,
                label: candidate.name,
                color: candidate.color,
                icon: getProjectIcon(candidate.icon),
              }))}
              selected={targetId ? [targetId] : []}
              onSelect={setChosenTargetId}
              testID="move-target"
            />
          </ScrollView>
        ) : null}
      </ConfirmDialog>
    </SafeAreaView>
  );
}
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx jest src/components/ui/ConfirmDialog src/__tests__/routes/edit-project src/__tests__/routes/task-detail`
Expected: PASS — ConfirmDialog 5, edit-project 6, task-detail unchanged and green.

- [ ] **Step 6: Commit**

```bash
git add src/components/ui/ConfirmDialog.tsx src/components/ui/ConfirmDialog.test.tsx "app/project/[id].tsx" src/__tests__/routes/edit-project.test.tsx
git commit -m "feat: edit and delete projects, moving their tasks first"
```

---

### Task 11: Settings Screen

**Files:**
- Modify: `app/(tabs)/settings.tsx` (replace)
- Test: `src/__tests__/routes/settings.test.tsx`

**Interfaces:**
- Consumes: `useAppTheme`, `ThemeOverride` (existing), `SegmentedControl`, `LoadErrorMessage` (existing), `ProjectIcon` (Task 5), `countOpenTasksByProject` (Task 2).
- Produces: the Settings tab — theme segments `theme-light|dark|system`, rows `project-row-<id>`, button `new-project`.

- [ ] **Step 1: Write the failing test**

Create `src/__tests__/routes/settings.test.tsx`:
```tsx
import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import SettingsScreen from "../../../app/(tabs)/settings";
import { ThemeProvider } from "../../hooks/useAppTheme";
import type { Task } from "../../types/task";
import { renderWithProviders } from "../../test-utils/renderWithProviders";

jest.mock("expo-router", () => ({ useRouter: jest.fn() }));

const mockPush = jest.fn();

function buildTask(overrides: Partial<Task>): Task {
  return {
    id: "t",
    title: "T",
    completed: false,
    priority: "medium",
    projectId: "personal",
    createdAt: "2026-09-20T01:00:00.000Z",
    completedAt: null,
    ...overrides,
  };
}

function renderSettings() {
  return renderWithProviders(
    <ThemeProvider>
      <SettingsScreen />
    </ThemeProvider>
  );
}

describe("Settings", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ push: mockPush });
  });

  it("follows the system theme until another is chosen, and saves the choice", async () => {
    await renderSettings();
    expect(screen.getByTestId("theme-system").props.accessibilityState).toMatchObject({ selected: true });

    await fireEvent.press(screen.getByTestId("theme-dark"));

    expect(screen.getByTestId("theme-dark").props.accessibilityState).toMatchObject({ selected: true });
    await waitFor(async () => expect(await AsyncStorage.getItem("theme-override")).toBe("dark"));
  });

  it("shows a previously saved theme choice", async () => {
    await AsyncStorage.setItem("theme-override", "light");
    await renderSettings();
    await waitFor(() =>
      expect(screen.getByTestId("theme-light").props.accessibilityState).toMatchObject({ selected: true })
    );
  });

  it("lists every project with its number of open tasks", async () => {
    await AsyncStorage.setItem(
      "tasks",
      JSON.stringify([
        buildTask({ id: "a", projectId: "coding" }),
        buildTask({ id: "b", projectId: "coding" }),
        buildTask({ id: "c", projectId: "coding", completed: true, completedAt: "2026-09-29T01:00:00.000Z" }),
        buildTask({ id: "d", projectId: "kuliah" }),
      ])
    );
    await renderSettings();

    await waitFor(() =>
      expect(screen.getByTestId("project-row-coding").props.accessibilityLabel).toBe("Coding, 2 tasks")
    );
    expect(screen.getByTestId("project-row-kuliah").props.accessibilityLabel).toBe("Kuliah, 1 task");
    expect(screen.getByTestId("project-row-personal").props.accessibilityLabel).toBe("Personal, 0 tasks");
    expect(screen.getByText("2 tasks")).toBeTruthy();
  });

  it("opens the editor for a project, or a blank one for New project", async () => {
    await renderSettings();

    await fireEvent.press(await screen.findByTestId("project-row-coding"));
    expect(mockPush).toHaveBeenCalledWith("/project/coding");

    await fireEvent.press(screen.getByTestId("new-project"));
    expect(mockPush).toHaveBeenCalledWith("/project/new");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/__tests__/routes/settings`
Expected: FAIL — "Unable to find an element with testID: theme-system" (and the other testIDs).

- [ ] **Step 3: Write the screen**

Replace `app/(tabs)/settings.tsx`:
```tsx
import type { ReactNode } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useColorScheme } from "nativewind";
import { Plus } from "lucide-react-native";
import { ProjectIcon } from "../../src/components/projects/ProjectIcon";
import { LoadErrorMessage } from "../../src/components/ui/LoadErrorMessage";
import { SegmentedControl } from "../../src/components/ui/SegmentedControl";
import { useAppTheme, type ThemeOverride } from "../../src/hooks/useAppTheme";
import { useProjects } from "../../src/hooks/useProjects";
import { useTasks } from "../../src/hooks/useTasks";
import { colors } from "../../src/theme/colors";
import { countOpenTasksByProject } from "../../src/utils/projectRules";

const THEME_OPTIONS: { value: ThemeOverride; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

function SectionHeader({ children }: { children: ReactNode }) {
  return (
    <Text
      accessibilityRole="header"
      className="mb-2 mt-6 text-xs font-medium uppercase tracking-wide text-text-secondary dark:text-text-secondary-dark"
    >
      {children}
    </Text>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const { override, setOverride } = useAppTheme();
  const { projects, isLoaded, loadError } = useProjects();
  const { tasks } = useTasks();
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  const openCounts = countOpenTasksByProject(tasks);

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-bg px-4 pt-4 dark:bg-bg-dark">
      <Text className="text-2xl font-semibold text-text-primary dark:text-text-primary-dark">Settings</Text>
      <ScrollView contentContainerClassName="pb-8">
        <SectionHeader>Appearance</SectionHeader>
        <SegmentedControl
          options={THEME_OPTIONS}
          value={override}
          // The choice already applies on screen; a failed save only means it won't survive a restart.
          onChange={(value) => {
            setOverride(value).catch(() => {});
          }}
          accessibilityLabel="Theme"
          testID="theme"
        />

        <SectionHeader>Projects</SectionHeader>
        {loadError ? (
          <LoadErrorMessage />
        ) : isLoaded ? (
          <>
            <View className="rounded-lg border border-border bg-surface dark:border-border-dark dark:bg-surface-dark">
              {projects.map((project, index) => {
                const open = openCounts.get(project.id) ?? 0;
                const countText = `${open} ${open === 1 ? "task" : "tasks"}`;
                return (
                  <Pressable
                    key={project.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${project.name}, ${countText}`}
                    accessibilityHint="Edits this project"
                    onPress={() => router.push(`/project/${project.id}`)}
                    className={`min-h-11 flex-row items-center gap-3 px-4 py-3 ${
                      index > 0 ? "border-t border-border dark:border-border-dark" : ""
                    }`}
                    testID={`project-row-${project.id}`}
                  >
                    <ProjectIcon icon={project.icon} color={project.color} size={18} />
                    <Text numberOfLines={1} className="flex-1 text-base text-text-primary dark:text-text-primary-dark">
                      {project.name}
                    </Text>
                    <Text className="text-sm text-text-secondary dark:text-text-secondary-dark">{countText}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="New project"
              onPress={() => router.push("/project/new")}
              className="mt-3 min-h-11 flex-row items-center justify-center gap-2 rounded-lg border border-border dark:border-border-dark"
              testID="new-project"
            >
              <Plus size={16} color={palette.accent} />
              <Text className="text-base font-medium text-accent dark:text-accent-dark">New project</Text>
            </Pressable>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/__tests__/routes/settings`
Expected: PASS, 4 tests.

- [ ] **Step 5: Commit**

```bash
git add "app/(tabs)/settings.tsx" src/__tests__/routes/settings.test.tsx
git commit -m "feat: Settings with theme choice and the project list"
```

---

### Task 12: Tasks Tab — Open a Project From the Sidebar, Ignore Deleted Projects

**Files:**
- Modify: `src/utils/taskQuery.ts` (append `pruneMissingProjects`), `src/utils/taskQuery.filter.test.ts`
- Modify: `src/test-utils/renderWithProviders.tsx` (render through `wrapper`, so `rerender` keeps the providers)
- Modify: `app/(tabs)/tasks.tsx`
- Modify: `src/__tests__/routes/tasks-tab.test.tsx`

**Interfaces:**
- Consumes: `TaskQuery`, `clearAllFilters` (existing), `deleteProject` (Task 3).
- Produces: `pruneMissingProjects(query: TaskQuery, projects: Project[]): TaskQuery` (returns the same object when nothing is missing). The Tasks screen reads route params `{ project?: string; at?: string }`: whenever `project` or `at` changes and `project` is set, the query becomes `{ ...clearAllFilters(current), projectIds: [project] }`. Task 13 navigates with these params.

- [ ] **Step 1: Write the failing tests**

Append to `src/utils/taskQuery.filter.test.ts` (add `pruneMissingProjects` to the import from `./taskQuery`):
```ts
describe("pruneMissingProjects", () => {
  it("drops project ids whose project no longer exists", () => {
    const query: TaskQuery = { ...DEFAULT_TASK_QUERY, projectIds: ["coding", "deleted"] };
    expect(pruneMissingProjects(query, defaultProjects).projectIds).toEqual(["coding"]);
  });

  it("returns the same query when every project still exists", () => {
    const query: TaskQuery = { ...DEFAULT_TASK_QUERY, projectIds: ["coding"] };
    expect(pruneMissingProjects(query, defaultProjects)).toBe(query);
  });
});
```

In `src/__tests__/routes/tasks-tab.test.tsx`:
- change the first import to `import { fireEvent, screen, waitFor, within } from "@testing-library/react-native";`
- change `import { useRouter } from "expo-router";` to `import { useLocalSearchParams, useRouter } from "expo-router";`
- add `import { Pressable } from "react-native";` and `import { useProjects } from "../../hooks/useProjects";`
- change the mock to `jest.mock("expo-router", () => ({ useRouter: jest.fn(), useLocalSearchParams: jest.fn() }));`
- add `(useLocalSearchParams as jest.Mock).mockReturnValue({});` to `beforeEach`
- add this helper below `rowIds`:
```tsx
function DeleteProjectButton({ id }: { id: string }) {
  const { deleteProject } = useProjects();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Delete project (test helper)"
      onPress={() => deleteProject(id)}
      testID="test-delete-project"
    />
  );
}
```
- append inside the `describe`:
```tsx
  it("shows only a project's tasks when opened from the sidebar, clearing other filters but keeping the sort", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify(seededTasks()));
    const { rerender } = await renderWithProviders(<TasksScreen />);
    await screen.findByText("Buy milk");
    await fireEvent.press(screen.getByTestId("filter-sort"));
    await fireEvent.press(screen.getByTestId("sort-field-title"));
    await fireEvent.press(screen.getByTestId("filter-sheet-done"));
    await fireEvent.changeText(screen.getByTestId("search"), "milk");

    (useLocalSearchParams as jest.Mock).mockReturnValue({ project: "kuliah", at: "1" });
    await rerender(<TasksScreen />);

    expect(rowIds()).toEqual(["task-item-t3"]);
    expect(screen.getByTestId("search").props.value).toBe("");
    expect(within(screen.getByTestId("filter-project")).getByText("Kuliah")).toBeTruthy();
    expect(screen.getByText("Sort: A–Z")).toBeTruthy();
  });

  it("re-applies a project from the sidebar when it is tapped again", async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ project: "kuliah", at: "1" });
    await AsyncStorage.setItem("tasks", JSON.stringify(seededTasks()));
    const { rerender } = await renderWithProviders(<TasksScreen />);
    await screen.findByText("Essay draft");
    expect(rowIds()).toEqual(["task-item-t3"]);

    await fireEvent.press(screen.getByTestId("filter-project-clear"));
    expect(rowIds()).toHaveLength(4);

    (useLocalSearchParams as jest.Mock).mockReturnValue({ project: "kuliah", at: "2" });
    await rerender(<TasksScreen />);

    expect(rowIds()).toEqual(["task-item-t3"]);
  });

  it("ignores a project filter once that project has been deleted", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify(seededTasks()));
    await renderWithProviders(
      <>
        <TasksScreen />
        <DeleteProjectButton id="kerja" />
      </>
    );
    await screen.findByText("Buy milk");
    await fireEvent.press(screen.getByTestId("filter-project"));
    await fireEvent.press(screen.getByTestId("project-option-kerja"));
    await fireEvent.press(screen.getByTestId("filter-sheet-done"));
    expect(rowIds()).toEqual(["task-item-t4"]);

    await fireEvent.press(screen.getByTestId("test-delete-project"));

    expect(rowIds()).toHaveLength(4);
    expect(within(screen.getByTestId("filter-project")).getByText("Project")).toBeTruthy();
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/utils/taskQuery.filter src/__tests__/routes/tasks-tab`
Expected: FAIL — "pruneMissingProjects is not a function"; the two sidebar tests still see every task (the screen ignores the params); the deleted-project test still shows only `task-item-t4`. (The `rerender` calls may also lose the providers until Step 4 — that is the next thing fixed.)

- [ ] **Step 3: `pruneMissingProjects`**

Append to `src/utils/taskQuery.ts`:
```ts
export function pruneMissingProjects(query: TaskQuery, projects: Project[]): TaskQuery {
  const known = new Set(projects.map((project) => project.id));
  const projectIds = query.projectIds.filter((id) => known.has(id));
  return projectIds.length === query.projectIds.length ? query : { ...query, projectIds };
}
```

- [ ] **Step 4: Keep providers across `rerender`**

Replace `src/test-utils/renderWithProviders.tsx`:
```tsx
import type { ReactElement, ReactNode } from "react";
import { render } from "@testing-library/react-native";
import { ProjectsProvider } from "../context/ProjectsContext";
import { TasksProvider } from "../context/TasksContext";

function Providers({ children }: { children: ReactNode }) {
  return (
    <ProjectsProvider>
      <TasksProvider>{children}</TasksProvider>
    </ProjectsProvider>
  );
}

// Rendered through `wrapper` so a test's `rerender(<Screen />)` keeps the same providers (and their state).
export function renderWithProviders(ui: ReactElement) {
  return render(ui, { wrapper: Providers });
}
```

- [ ] **Step 5: The Tasks screen reads the sidebar's params**

In `app/(tabs)/tasks.tsx`:
- change `import { useState } from "react";` to `import { useEffect, useState } from "react";`
- change `import { useRouter } from "expo-router";` to `import { useLocalSearchParams, useRouter } from "expo-router";`
- add `pruneMissingProjects` to the import from `taskQuery`
- change `const { projects } = useProjects();` to `const { projects, isLoaded: projectsLoaded } = useProjects();`
- replace `const visibleTasks = applyTaskQuery(tasks, projects, query, now);` with:
```tsx
  // Set by the tablet sidebar's project list; `at` changes on every tap, so
  // tapping the same project again re-applies it (§12).
  const { project: projectParam, at } = useLocalSearchParams<{ project?: string; at?: string }>();
  useEffect(() => {
    if (!projectParam) return;
    setQuery((current) => ({ ...clearAllFilters(current), projectIds: [projectParam] }));
  }, [projectParam, at]);
  // A chosen project that has since been deleted no longer filters anything (§3.7).
  const effectiveQuery = projectsLoaded ? pruneMissingProjects(query, projects) : query;
  const visibleTasks = applyTaskQuery(tasks, projects, effectiveQuery, now);
```
- pass `effectiveQuery` instead of `query` to the `SearchBar` (`value={effectiveQuery.search}`), the `SegmentedControl` (`value={effectiveQuery.status}`) and `TaskFilterBar` (`query={effectiveQuery}`).

- [ ] **Step 6: Run tests to verify they pass**

Run: `npx jest src/utils/taskQuery.filter src/__tests__/routes`
Expected: PASS — taskQuery.filter 24, tasks-tab 12, and every other route suite (quick-add, task-detail, today-tab, new-project, edit-project, settings) still green through the new `wrapper`.

- [ ] **Step 7: Commit**

```bash
git add src/utils/taskQuery.ts src/utils/taskQuery.filter.test.ts src/test-utils/renderWithProviders.tsx "app/(tabs)/tasks.tsx" src/__tests__/routes/tasks-tab.test.tsx
git commit -m "feat: open a project's tasks from route params and ignore deleted projects"
```

---

### Task 13: Projects in the Tablet Sidebar

**Files:**
- Modify: `src/components/layout/types.ts`, `src/components/layout/TabletSidebar.tsx`, `src/components/layout/AppTabBar.tsx`
- Modify: `src/components/layout/AppShell.test.tsx` (append two tests), `src/components/layout/AppTabBar.test.tsx` (render with providers; append one test)

**Interfaces:**
- Consumes: `getProjectIcon`, `IconComponent` (Task 1), `countOpenTasksByProject` (Task 2), the Tasks screen's `project` / `at` params (Task 12).
- Produces: `SidebarProject { id: string; name: string; color: string; icon: IconComponent; openCount: number }`; `AppShellProps` gains `projects?: SidebarProject[]` and `onOpenProject?: (id: string) => void`; sidebar rows `sidebar-project-<id>`. `AppTabBar` navigates with `navigation.navigate("tasks", { project: id, at: String(Date.now()) })`.

- [ ] **Step 1: Write the failing tests**

In `src/components/layout/AppShell.test.tsx`, change the types import to `import type { NavItem, SidebarProject } from "./types";`, add below `zeroInsets`:
```tsx
const sidebarProjects: SidebarProject[] = [
  { id: "coding", name: "Coding", color: "#3B82F6", icon: Home, openCount: 2 },
  { id: "kuliah", name: "Kuliah", color: "#A855F7", icon: Home, openCount: 1 },
];
```
and append inside the `describe`:
```tsx
  it("lists projects with their open-task counts in the tablet sidebar and opens one when tapped", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 900, height: 1200 });
    const onOpenProject = jest.fn();
    await render(
      <AppShell
        items={items}
        activeKey="index"
        onNavigate={jest.fn()}
        onQuickAdd={jest.fn()}
        insets={zeroInsets}
        projects={sidebarProjects}
        onOpenProject={onOpenProject}
      />
    );
    expect(screen.getByText("Projects")).toBeTruthy();
    expect(screen.getByTestId("sidebar-project-coding").props.accessibilityLabel).toBe("Coding, 2 open tasks");
    expect(screen.getByTestId("sidebar-project-kuliah").props.accessibilityLabel).toBe("Kuliah, 1 open task");

    await fireEvent.press(screen.getByTestId("sidebar-project-kuliah"));

    expect(onOpenProject).toHaveBeenCalledWith("kuliah");
  });

  it("keeps the project list out of the phone tab bar", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    await render(
      <AppShell
        items={items}
        activeKey="index"
        onNavigate={jest.fn()}
        onQuickAdd={jest.fn()}
        insets={zeroInsets}
        projects={sidebarProjects}
        onOpenProject={jest.fn()}
      />
    );
    expect(screen.queryByTestId("sidebar-project-coding")).toBeNull();
  });
```

In `src/components/layout/AppTabBar.test.tsx`:
- replace the first import line with `import { fireEvent, screen } from "@testing-library/react-native";` and add:
```tsx
import { useWindowDimensions } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { renderWithProviders } from "../../test-utils/renderWithProviders";

jest.mock("react-native/Libraries/Utilities/useWindowDimensions");

const mockedUseWindowDimensions = useWindowDimensions as jest.Mock;
```
- make `beforeEach` async and add `await AsyncStorage.clear();` and `mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });` to it
- replace every `await render(` with `await renderWithProviders(` (AppTabBar now reads projects and tasks)
- append inside the `describe`:
```tsx
  it("lists projects in the tablet sidebar and opens the Tasks tab filtered to the tapped one", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 900, height: 1200 });
    await AsyncStorage.setItem(
      "tasks",
      JSON.stringify([
        {
          id: "t1",
          title: "Fix bug",
          completed: false,
          priority: "medium",
          projectId: "coding",
          createdAt: "2026-09-20T01:00:00.000Z",
          completedAt: null,
        },
      ])
    );
    const navigate = jest.fn();
    await renderWithProviders(<AppTabBar {...buildProps(0, navigate)} />);

    const coding = await screen.findByTestId("sidebar-project-coding");
    await waitFor(() => expect(coding.props.accessibilityLabel).toBe("Coding, 1 open task"));
    await fireEvent.press(coding);

    expect(navigate).toHaveBeenCalledWith("tasks", { project: "coding", at: expect.any(String) });
  });
```
(also add `waitFor` to the RNTL import).

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/components/layout`
Expected: FAIL — the new AppShell test cannot find "Projects" / `sidebar-project-coding`; the new AppTabBar test times out on `sidebar-project-coding`. The other AppTabBar tests stay green under `renderWithProviders`, and the phone-only AppShell test passes already (it pins that the list stays out of the phone bar).

- [ ] **Step 3: Types**

In `src/components/layout/types.ts`, add:
```ts
export interface SidebarProject {
  id: string;
  name: string;
  color: string;
  icon: ComponentType<LucideProps>;
  openCount: number;
}
```
and add to `AppShellProps`:
```ts
  projects?: SidebarProject[];
  onOpenProject?: (id: string) => void;
```

- [ ] **Step 4: The sidebar lists projects**

In `src/components/layout/TabletSidebar.tsx`:
- change the types import to `import type { AppShellProps, NavItem, SidebarProject } from "./types";`
- change the signature to `export function TabletSidebar({ items, activeKey, onNavigate, onQuickAdd, insets, projects = [], onOpenProject }: AppShellProps) {`
- inside the `ScrollView`, after the nav items `map`, add:
```tsx
        {projects.length > 0 ? (
          <>
            <Text
              accessibilityRole="header"
              className="mb-1 mt-6 px-3 text-xs font-medium uppercase tracking-wide text-text-secondary dark:text-text-secondary-dark"
            >
              Projects
            </Text>
            {projects.map((project) => (
              <SidebarProjectButton key={project.id} project={project} onPress={() => onOpenProject?.(project.id)} />
            ))}
          </>
        ) : null}
```
- add at the end of the file:
```tsx
function SidebarProjectButton({ project, onPress }: { project: SidebarProject; onPress: () => void }) {
  const Icon = project.icon;
  const countText = `${project.openCount} open ${project.openCount === 1 ? "task" : "tasks"}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${project.name}, ${countText}`}
      accessibilityHint="Shows this project's tasks"
      onPress={onPress}
      className="mb-1 min-h-11 flex-row items-center gap-3 rounded-lg px-3 py-2"
      testID={`sidebar-project-${project.id}`}
    >
      <Icon size={18} color={project.color} />
      <Text numberOfLines={1} className="flex-1 text-text-primary dark:text-text-primary-dark">
        {project.name}
      </Text>
      <Text className="text-xs text-text-secondary dark:text-text-secondary-dark">{project.openCount}</Text>
    </Pressable>
  );
}
```

- [ ] **Step 5: `AppTabBar` supplies the projects**

In `src/components/layout/AppTabBar.tsx`:
- add imports:
```tsx
import { useProjects } from "../../hooks/useProjects";
import { useTasks } from "../../hooks/useTasks";
import { getProjectIcon } from "../../theme/projectCatalog";
import { countOpenTasksByProject } from "../../utils/projectRules";
```
- change the types import to `import type { NavItem, SidebarProject } from "./types";`
- inside `AppTabBar`, before `return`:
```tsx
  const { projects } = useProjects();
  const { tasks } = useTasks();
  const openCounts = countOpenTasksByProject(tasks);
  const sidebarProjects: SidebarProject[] = projects.map((project) => ({
    id: project.id,
    name: project.name,
    color: project.color,
    icon: getProjectIcon(project.icon),
    openCount: openCounts.get(project.id) ?? 0,
  }));
```
- add these props to `<AppShell … />`:
```tsx
      projects={sidebarProjects}
      // `at` changes on every tap so the Tasks screen re-applies the project even if it is already chosen (§12).
      onOpenProject={(id) => navigation.navigate("tasks", { project: id, at: String(Date.now()) })}
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `npx jest src/components/layout`
Expected: PASS — AppShell 9, AppShell.dark-mode unchanged, AppTabBar 5.

- [ ] **Step 7: Whole-project verification**

Run: `npx tsc --noEmit`
Expected: no errors.

Run: `npm test -- --watchAll=false`
Expected: PASS — every suite green.

Run: `npx expo export --platform android` (then delete `dist/`)
Expected: bundle exports with no resolution/syntax errors.

- [ ] **Step 8: Manual device check (needs a person with a phone, tablet or simulator)**

`npx expo start`, light and dark mode:
- Settings: switch Light / Dark / System, restart — the choice stays.
- Create a project (name, icon, color), rename it, recolor it; task rows, the Quick Add project picker and the Project filter sheet show the new icon and color right away.
- Delete a project with tasks, pick another target; the tasks appear under the target. Try to delete down to the last project.
- On a tablet: the sidebar lists projects with counts; tapping one opens Tasks with only that project; change filters, tap again — it re-applies.
- Editor on a small phone: the icon and color grids wrap, the keyboard doesn't cover Save, and the delete dialog's project list scrolls when there are many projects.

- [ ] **Step 9: Commit**

```bash
git add src/components/layout/types.ts src/components/layout/TabletSidebar.tsx src/components/layout/AppTabBar.tsx src/components/layout/AppShell.test.tsx src/components/layout/AppTabBar.test.tsx
git commit -m "feat: list projects in the tablet sidebar"
```

---

## Out of Scope for This Plan

- Reordering projects, archiving projects, or a project picker that creates a project on the fly — not in the spec.
- Highlighting the chosen project in the sidebar (spec: project rows are never shown as selected).
- Tablet two-pane Tasks, animations, toasts — Phase 5.
- Productivity / Streaks (Tasks by Project uses project colors) — Phase 4.
