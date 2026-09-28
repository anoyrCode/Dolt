# Todo App — Phase 2b: Task CRUD UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make tasks usable end to end — see them in the Today and Tasks tabs, tick them off, create them from the `+` button, edit them, and delete them after a confirmation — on top of the Phase 2a data layer.

**Architecture:** Small presentational components (`ui/Checkbox`, `ui/Badge`, `ui/ConfirmDialog`, `ui/Dropdown`, `ui/DateTimeField`, `ui/EmptyState`, `tasks/TaskItem`, `tasks/TaskList`, `tasks/TaskForm`) take plain props and callbacks, so they're unit-testable without providers or navigation. The four route files (`app/quick-add.tsx`, `app/task/[id].tsx`, `app/(tabs)/tasks.tsx`, `app/(tabs)/index.tsx`) are the only places that call `useTasks()`/`useProjects()`/`useRouter()`, and each gets an integration test that renders it inside the real providers with mocked AsyncStorage and a mocked router. Route tests live in `src/__tests__/routes/`, never under `app/` — every file under `app/` becomes an Expo Router route.

**Tech Stack:** Expo Router, NativeWind, lucide-react-native, `@react-native-community/datetimepicker` (new in this plan — the native date/time picker chosen in brainstorming), Jest + `@testing-library/react-native` 14 (async `render`/`renderHook`; `fireEvent` returns a promise — await it).

**Spec:** [prd.md](../../../prd.md) §3.1–§3.6 (create/edit/delete/complete, due date & time, priority), §11 (Today dashboard), §13–§14 (quick add from the tab bar), §17 (plain language), §27 (UX speed targets), §28 (empty state), §30 (inline error), §32 (accessibility).

**Builds on (actual Phase 2a interfaces — use these exact signatures):**
- `useTasks(): { tasks: Task[]; isLoaded: boolean; loadError: Error | null; addTask(input: NewTaskInput): Task; updateTask(id: string, changes: TaskChanges): void; deleteTask(id: string): void; toggleComplete(id: string): void }` — `NewTaskInput` and `TaskChanges` are exported from `src/context/TasksContext.tsx`. `addTask` generates the id, `createdAt`, `completed: false`, `completedAt: null`; `updateTask` ignores anything but title/description/priority/dueDate/dueTime/projectId.
- `useProjects(): { projects: Project[]; isLoaded: boolean; loadError: Error | null }`.
- `getDueLabel(dueDate?, dueTime?, referenceDate?)`, `isOverdue(dueDate?, dueTime?, referenceDate?)` in `src/utils/dateHelpers.ts`; `getPriorityLabel`, `PRIORITY_ORDER` (urgent→low) in `src/utils/priorityHelpers.ts`.
- `colors.light` / `colors.dark` and `priorityColors: Record<Priority, string>` in `src/theme/colors.ts`.

## Global Constraints

- Styling with NativeWind classes; every text/surface class has its `dark:` counterpart; colors that must be JS values (icon `color` props, `placeholderTextColor`) come from `colors[scheme]` via `useColorScheme()` from `nativewind`, never hard-coded light-mode hex (Phase 1 review finding).
- Every pressable has `accessibilityRole` and `accessibilityLabel`; touch targets ≥44×44pt (`min-h-11`, or `hitSlop` for the 22pt checkbox) (§32).
- Border radius 8–12px (`rounded-sm` 8, `rounded` 10, `rounded-lg` 12); `rounded-full` only for status dots (§18).
- Delete confirmation is the custom `ConfirmDialog`, never `Alert.alert()` (§3.3).
- Title is required; leading/trailing whitespace is trimmed; a whitespace-only title is blank (§3.1).
- Completion changes only through `toggleComplete` — forms never send `completed`/`completedAt` (Phase 2a contract).
- Screens show data-entry UI only after both providers report `isLoaded`, and show an inline message when either has a `loadError` (Phase 2a deferred minor; §30).
- `dueDate` is `"YYYY-MM-DD"` and `dueTime` is `"HH:MM"`, both in the device's local time.
- Plain wording, no emoji or motivational copy (§17).
- No console errors, no unused imports (§34).

## Review Focus

- **A blank or whitespace-only title never creates or saves a task** — on the create screen *and* when an existing task's title is cleared on the edit screen.
- **Editing a completed task and saving keeps it completed** with its original `completedAt`.
- **Delete happens only after explicit confirmation** — tapping Delete alone, or Cancel, leaves the task untouched (§3.3).
- **An edit route for a task id that doesn't exist** (deleted elsewhere, stale link) shows a not-found state — never a blank form whose Save silently does nothing.
- **A due time can't exist without a due date** — the time field is disabled until a date is set, and clearing the date clears the time.

---

### Task 1: Date Keys, Today Selectors, Greeting

**Files:**
- Modify: `src/utils/dateHelpers.ts` (add exports; existing functions unchanged)
- Modify: `src/utils/dateHelpers.test.ts` (append tests)
- Create: `src/utils/taskSelectors.ts`
- Test: `src/utils/taskSelectors.test.ts`

**Interfaces:**
- Produces: `toDateKey(date: Date): string` ("YYYY-MM-DD", local), `toTimeKey(date: Date): string` ("HH:MM", local), `dateFromKeys(dateKey: string, timeKey?: string): Date`, `formatDateKey(dateKey: string): string` ("Sep 30, 2026"), `formatTodayHeading(now?: Date): string` ("Monday, 28 September"); `selectTodayTasks(tasks: Task[], now?: Date): Task[]`, `summarizeToday(tasks: Task[], now?: Date): { dueToday: number; completedToday: number }`, `getGreeting(now?: Date): string`. Tasks 4, 5 and 9 consume these by name.

- [ ] **Step 1: Write the failing tests**

Append to `src/utils/dateHelpers.test.ts` (and add the new names to its import line: `import { dateFromKeys, formatDateKey, formatTodayHeading, getDueLabel, isOverdue, toDateKey, toTimeKey } from "./dateHelpers";`):
```ts
describe("toDateKey", () => {
  it("formats a local date as YYYY-MM-DD with zero padding", () => {
    expect(toDateKey(new Date(2026, 0, 5))).toBe("2026-01-05");
  });

  it("uses the local calendar day, not the UTC one", () => {
    expect(toDateKey(new Date(2026, 8, 28, 0, 30))).toBe("2026-09-28");
    expect(toDateKey(new Date(2026, 8, 28, 23, 30))).toBe("2026-09-28");
  });
});

describe("toTimeKey", () => {
  it("formats a local time as zero-padded HH:MM", () => {
    expect(toTimeKey(new Date(2026, 0, 1, 9, 5))).toBe("09:05");
  });
});

describe("dateFromKeys", () => {
  it("parses a date key as local midnight", () => {
    const date = dateFromKeys("2026-09-30");
    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes()]).toEqual([
      2026, 8, 30, 0, 0,
    ]);
  });

  it("applies a time key when given one", () => {
    const date = dateFromKeys("2026-09-30", "20:05");
    expect([date.getHours(), date.getMinutes()]).toEqual([20, 5]);
  });
});

describe("formatDateKey", () => {
  it("formats a date key for reading in a form field", () => {
    expect(formatDateKey("2026-09-30")).toBe("Sep 30, 2026");
  });
});

describe("formatTodayHeading", () => {
  it("formats the day as 'Weekday, D Month' like the Today screen in §11", () => {
    expect(formatTodayHeading(new Date(2026, 8, 28))).toBe("Monday, 28 September");
  });
});
```

Create `src/utils/taskSelectors.test.ts`:
```ts
import type { Task } from "../types/task";
import { getGreeting, selectTodayTasks, summarizeToday } from "./taskSelectors";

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
  it("counts tasks due today and how many of them are done", () => {
    const tasks = [
      task({ id: "a", dueDate: "2026-09-28" }),
      task({ id: "b", dueDate: "2026-09-28", completed: true, completedAt: doneAt }),
      task({ id: "late", dueDate: "2026-09-20" }),
      task({ id: "tomorrow", dueDate: "2026-09-29" }),
    ];
    expect(summarizeToday(tasks, now)).toEqual({ dueToday: 2, completedToday: 1 });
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- src/utils`
Expected: FAIL — `taskSelectors.test.ts` with "Cannot find module './taskSelectors'"; `dateHelpers.test.ts` with "toDateKey is not a function" (or a type/import error naming one of the new helpers).

- [ ] **Step 3: Write the implementations**

Append to `src/utils/dateHelpers.ts`:
```ts
function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function toTimeKey(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function dateFromKeys(dateKey: string, timeKey?: string): Date {
  const date = parseDateOnly(dateKey);
  if (timeKey) {
    const [hours, minutes] = timeKey.split(":").map(Number);
    date.setHours(hours, minutes, 0, 0);
  }
  return date;
}

export function formatDateKey(dateKey: string): string {
  return parseDateOnly(dateKey).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatTodayHeading(now: Date = new Date()): string {
  const weekday = now.toLocaleDateString("en-US", { weekday: "long" });
  const month = now.toLocaleDateString("en-US", { month: "long" });
  return `${weekday}, ${now.getDate()} ${month}`;
}
```

Create `src/utils/taskSelectors.ts`:
```ts
import type { Task } from "../types/task";
import { isOverdue, toDateKey } from "./dateHelpers";

export function selectTodayTasks(tasks: Task[], now: Date = new Date()): Task[] {
  const todayKey = toDateKey(now);
  return tasks.filter(
    (task) => task.dueDate === todayKey || (!task.completed && isOverdue(task.dueDate, task.dueTime, now))
  );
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

Run: `npm test -- src/utils`
Expected: PASS — `dateHelpers.test.ts` 20 tests (13 existing + 7 new), `taskSelectors.test.ts` 5 tests, `priorityHelpers.test.ts` 3 tests.

- [ ] **Step 5: Commit**

```bash
git add src/utils/dateHelpers.ts src/utils/dateHelpers.test.ts src/utils/taskSelectors.ts src/utils/taskSelectors.test.ts
git commit -m "feat: add date keys, today selectors and greeting helpers"
```

---

### Task 2: `Checkbox` and `Badge`

**Files:**
- Create: `src/components/ui/Checkbox.tsx`
- Create: `src/components/ui/Badge.tsx`
- Test: `src/components/ui/Checkbox.test.tsx`
- Test: `src/components/ui/Badge.test.tsx`

**Interfaces:**
- Produces: `Checkbox({ checked: boolean; onChange(checked: boolean): void; accessibilityLabel: string; testID?: string })`, `Badge({ label: string; color: string; testID?: string })` (the dot carries `testID={`${testID}-dot`}` when a testID is given). Task 4 consumes both.

- [ ] **Step 1: Write the failing tests**

Create `src/components/ui/Checkbox.test.tsx`:
```tsx
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Checkbox } from "./Checkbox";

describe("Checkbox", () => {
  it("exposes its checked state and label to screen readers", async () => {
    await render(<Checkbox checked accessibilityLabel="Mark done" onChange={jest.fn()} />);
    expect(screen.getByRole("checkbox", { name: "Mark done" }).props.accessibilityState).toMatchObject({
      checked: true,
    });
  });

  it("reports an unchecked state", async () => {
    await render(<Checkbox checked={false} accessibilityLabel="Mark done" onChange={jest.fn()} />);
    expect(screen.getByRole("checkbox").props.accessibilityState).toMatchObject({ checked: false });
  });

  it("asks for the opposite value when pressed", async () => {
    const onChange = jest.fn();
    await render(<Checkbox checked={false} accessibilityLabel="Mark done" onChange={onChange} />);
    await fireEvent.press(screen.getByRole("checkbox"));
    expect(onChange).toHaveBeenCalledWith(true);
  });
});
```

Create `src/components/ui/Badge.test.tsx`:
```tsx
import { StyleSheet } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { Badge } from "./Badge";

describe("Badge", () => {
  it("shows the label next to a dot in the given color", async () => {
    await render(<Badge label="High" color="#F43F5E" testID="badge" />);
    expect(screen.getByText("High")).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId("badge-dot").props.style).backgroundColor).toBe("#F43F5E");
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- src/components/ui`
Expected: FAIL with "Cannot find module './Checkbox'" and "Cannot find module './Badge'"

- [ ] **Step 3: Write the implementations**

Create `src/components/ui/Checkbox.tsx`:
```tsx
import { Pressable, View } from "react-native";
import { Check } from "lucide-react-native";

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  accessibilityLabel: string;
  testID?: string;
}

export function Checkbox({ checked, onChange, accessibilityLabel, testID }: CheckboxProps) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={accessibilityLabel}
      onPress={() => onChange(!checked)}
      hitSlop={11}
      testID={testID}
    >
      <View
        className={
          checked
            ? "h-[22px] w-[22px] items-center justify-center rounded-sm bg-accent"
            : "h-[22px] w-[22px] rounded-sm border-2 border-border dark:border-border-dark"
        }
      >
        {checked ? <Check size={16} color="#FFFFFF" strokeWidth={3} /> : null}
      </View>
    </Pressable>
  );
}
```

Create `src/components/ui/Badge.tsx`:
```tsx
import { Text, View } from "react-native";

interface BadgeProps {
  label: string;
  color: string;
  testID?: string;
}

export function Badge({ label, color, testID }: BadgeProps) {
  return (
    <View className="flex-row items-center gap-1" testID={testID}>
      <View
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: color }}
        testID={testID ? `${testID}-dot` : undefined}
      />
      <Text className="text-xs text-text-secondary dark:text-text-secondary-dark">{label}</Text>
    </View>
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- src/components/ui`
Expected: PASS, 4 tests.

- [ ] **Step 5: Commit**

```bash
git add src/components/ui/Checkbox.tsx src/components/ui/Checkbox.test.tsx src/components/ui/Badge.tsx src/components/ui/Badge.test.tsx
git commit -m "feat: add Checkbox and Badge components"
```

---

### Task 3: `ConfirmDialog` and `Dropdown`

**Files:**
- Create: `src/components/ui/ConfirmDialog.tsx`
- Create: `src/components/ui/Dropdown.tsx`
- Test: `src/components/ui/ConfirmDialog.test.tsx`
- Test: `src/components/ui/Dropdown.test.tsx`

**Interfaces:**
- Produces: `ConfirmDialog({ visible; title; message; confirmLabel; cancelLabel?; destructive?; onConfirm(); onCancel() })` with buttons `testID="confirm-dialog-cancel"` / `"confirm-dialog-confirm"`; `Dropdown({ label; value; options: DropdownOption[]; onChange(value: string); testID? })` with `DropdownOption { value: string; label: string; color?: string }`, trigger `testID`, options `${testID}-option-${value}` (testID defaults to `"dropdown"`). Task 6 consumes `Dropdown`; Task 8 consumes `ConfirmDialog`.

- [ ] **Step 1: Write the failing tests**

Create `src/components/ui/ConfirmDialog.test.tsx`:
```tsx
import { fireEvent, render, screen } from "@testing-library/react-native";
import { ConfirmDialog } from "./ConfirmDialog";

function renderDialog(overrides: Partial<Parameters<typeof ConfirmDialog>[0]> = {}) {
  const props = {
    visible: true,
    title: "Delete this task?",
    message: "This action cannot be undone.",
    confirmLabel: "Delete",
    destructive: true,
    onConfirm: jest.fn(),
    onCancel: jest.fn(),
    ...overrides,
  };
  return render(<ConfirmDialog {...props} />).then(() => props);
}

describe("ConfirmDialog", () => {
  it("renders nothing while hidden", async () => {
    await renderDialog({ visible: false });
    expect(screen.queryByText("Delete this task?")).toBeNull();
  });

  it("shows the title and message while visible", async () => {
    await renderDialog();
    expect(screen.getByText("Delete this task?")).toBeTruthy();
    expect(screen.getByText("This action cannot be undone.")).toBeTruthy();
  });

  it("calls onCancel, not onConfirm, when Cancel is pressed", async () => {
    const props = await renderDialog();
    await fireEvent.press(screen.getByTestId("confirm-dialog-cancel"));
    expect(props.onCancel).toHaveBeenCalled();
    expect(props.onConfirm).not.toHaveBeenCalled();
  });

  it("calls onConfirm when the confirm button is pressed", async () => {
    const props = await renderDialog();
    await fireEvent.press(screen.getByTestId("confirm-dialog-confirm"));
    expect(props.onConfirm).toHaveBeenCalled();
  });
});
```

Create `src/components/ui/Dropdown.test.tsx`:
```tsx
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Dropdown } from "./Dropdown";

const options = [
  { value: "personal", label: "Personal", color: "#22C55E" },
  { value: "coding", label: "Coding", color: "#3B82F6" },
];

describe("Dropdown", () => {
  it("shows the selected option's label", async () => {
    await render(<Dropdown label="Project" value="personal" options={options} onChange={jest.fn()} testID="project" />);
    expect(screen.getByText("Personal")).toBeTruthy();
    expect(screen.queryByTestId("project-option-coding")).toBeNull();
  });

  it("lists every option once opened", async () => {
    await render(<Dropdown label="Project" value="personal" options={options} onChange={jest.fn()} testID="project" />);
    await fireEvent.press(screen.getByTestId("project"));
    expect(screen.getByTestId("project-option-personal")).toBeTruthy();
    expect(screen.getByTestId("project-option-coding")).toBeTruthy();
  });

  it("reports the chosen value and closes", async () => {
    const onChange = jest.fn();
    await render(<Dropdown label="Project" value="personal" options={options} onChange={onChange} testID="project" />);
    await fireEvent.press(screen.getByTestId("project"));
    await fireEvent.press(screen.getByTestId("project-option-coding"));
    expect(onChange).toHaveBeenCalledWith("coding");
    expect(screen.queryByTestId("project-option-coding")).toBeNull();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- src/components/ui/ConfirmDialog src/components/ui/Dropdown`
Expected: FAIL with "Cannot find module './ConfirmDialog'" and "Cannot find module './Dropdown'"

- [ ] **Step 3: Write the implementations**

Create `src/components/ui/ConfirmDialog.tsx`:
```tsx
import { Modal, Pressable, Text, View } from "react-native";

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = "Cancel",
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View className="flex-1 items-center justify-center bg-black/40 px-6">
        <View className="w-full max-w-sm rounded-lg bg-surface p-5 dark:bg-surface-dark">
          <Text className="text-base font-semibold text-text-primary dark:text-text-primary-dark">{title}</Text>
          <Text className="mt-2 text-sm text-text-secondary dark:text-text-secondary-dark">{message}</Text>
          <View className="mt-5 flex-row justify-end gap-2">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={cancelLabel}
              onPress={onCancel}
              className="min-h-11 justify-center rounded-sm px-4"
              testID="confirm-dialog-cancel"
            >
              <Text className="font-medium text-text-primary dark:text-text-primary-dark">{cancelLabel}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={confirmLabel}
              onPress={onConfirm}
              className={`min-h-11 justify-center rounded-sm px-4 ${destructive ? "bg-red-600" : "bg-accent"}`}
              testID="confirm-dialog-confirm"
            >
              <Text className="font-medium text-white">{confirmLabel}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
```

Create `src/components/ui/Dropdown.tsx`:
```tsx
import { useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { useColorScheme } from "nativewind";
import { Check, ChevronDown } from "lucide-react-native";
import { colors } from "../../theme/colors";

export interface DropdownOption {
  value: string;
  label: string;
  color?: string;
}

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

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? "None"}`}
        onPress={() => setOpen(true)}
        className="min-h-11 flex-row items-center gap-2 rounded-sm border border-border px-3 dark:border-border-dark"
        testID={testID}
      >
        {selected?.color ? (
          <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: selected.color }} />
        ) : null}
        <Text className="flex-1 text-base text-text-primary dark:text-text-primary-dark">
          {selected?.label ?? "None"}
        </Text>
        <ChevronDown size={16} color={palette.textSecondary} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View className="flex-1 justify-end">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={() => setOpen(false)}
            className="absolute inset-0 bg-black/40"
          />
          <View className="rounded-t-lg bg-surface pb-8 pt-2 dark:bg-surface-dark">
            <Text className="px-4 py-3 text-xs font-medium uppercase text-text-secondary dark:text-text-secondary-dark">
              {label}
            </Text>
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
          </View>
        </View>
      </Modal>
    </>
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- src/components/ui/ConfirmDialog src/components/ui/Dropdown`
Expected: PASS, 7 tests (ConfirmDialog 4, Dropdown 3).

- [ ] **Step 5: Commit**

```bash
git add src/components/ui/ConfirmDialog.tsx src/components/ui/ConfirmDialog.test.tsx src/components/ui/Dropdown.tsx src/components/ui/Dropdown.test.tsx
git commit -m "feat: add ConfirmDialog and Dropdown components"
```

---

### Task 4: `TaskItem`, `TaskList`, `EmptyState`

**Files:**
- Create: `src/components/tasks/TaskItem.tsx`
- Create: `src/components/tasks/TaskList.tsx`
- Create: `src/components/ui/EmptyState.tsx`
- Test: `src/components/tasks/TaskItem.test.tsx`
- Test: `src/components/tasks/TaskList.test.tsx`
- Test: `src/components/ui/EmptyState.test.tsx`

**Interfaces:**
- Consumes: `Checkbox`, `Badge` (Task 2); `getDueLabel`, `toTimeKey` (Phase 2a / Task 1); `getPriorityLabel`; `priorityColors`.
- Produces: `TaskItem({ task: Task; project?: Project; onToggle(id: string); onPress(id: string) })` with testIDs `task-item-${id}`, `task-checkbox-${id}`, `task-open-${id}`; `TaskList({ tasks: Task[]; projects: Project[]; onToggle(id); onPressTask(id); emptyState: ReactNode })`; `EmptyState({ title; message; actionLabel?; onAction? })` with action `testID="empty-state-action"`. Task 9 consumes all three.

- [ ] **Step 1: Write the failing tests**

Create `src/components/tasks/TaskItem.test.tsx`:
```tsx
import { fireEvent, render, screen } from "@testing-library/react-native";
import type { Project } from "../../types/project";
import type { Task } from "../../types/task";
import { toDateKey } from "../../utils/dateHelpers";
import { TaskItem } from "./TaskItem";

const project: Project = { id: "coding", name: "Coding", icon: "Code2", color: "#3B82F6" };

function buildTask(overrides: Partial<Task> = {}): Task {
  return {
    id: "t1",
    title: "Design dashboard",
    completed: false,
    priority: "high",
    projectId: "coding",
    createdAt: "2026-09-01T00:00:00.000Z",
    completedAt: null,
    ...overrides,
  };
}

function dayOffsetKey(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

describe("TaskItem", () => {
  it("shows the title, project, priority and due label for an open task", async () => {
    await render(
      <TaskItem
        task={buildTask({ dueDate: dayOffsetKey(1), dueTime: "09:00" })}
        project={project}
        onToggle={jest.fn()}
        onPress={jest.fn()}
      />
    );
    expect(screen.getByText("Design dashboard")).toBeTruthy();
    expect(screen.getByText("Coding")).toBeTruthy();
    expect(screen.getByText("High")).toBeTruthy();
    expect(screen.getByText("Tomorrow · 09:00")).toBeTruthy();
  });

  it("labels a past-due open task as overdue", async () => {
    await render(
      <TaskItem task={buildTask({ dueDate: "2020-01-01" })} project={project} onToggle={jest.fn()} onPress={jest.fn()} />
    );
    expect(screen.getByText("Overdue")).toBeTruthy();
  });

  it("shows when a completed task was finished instead of its priority", async () => {
    const completedAt = new Date(2026, 8, 28, 9, 20).toISOString();
    await render(
      <TaskItem
        task={buildTask({ completed: true, completedAt })}
        project={project}
        onToggle={jest.fn()}
        onPress={jest.fn()}
      />
    );
    expect(screen.getByText("Completed · 09:20")).toBeTruthy();
    expect(screen.queryByText("High")).toBeNull();
  });

  it("reflects completion on its checkbox and reports toggles", async () => {
    const onToggle = jest.fn();
    await render(<TaskItem task={buildTask()} project={project} onToggle={onToggle} onPress={jest.fn()} />);
    const box = screen.getByRole("checkbox");
    expect(box.props.accessibilityState).toMatchObject({ checked: false });
    await fireEvent.press(box);
    expect(onToggle).toHaveBeenCalledWith("t1");
  });

  it("reports a press on the row so the task can be opened", async () => {
    const onPress = jest.fn();
    await render(<TaskItem task={buildTask()} project={project} onToggle={jest.fn()} onPress={onPress} />);
    await fireEvent.press(screen.getByTestId("task-open-t1"));
    expect(onPress).toHaveBeenCalledWith("t1");
  });
});
```

Create `src/components/tasks/TaskList.test.tsx`:
```tsx
import { Text } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { defaultProjects } from "../../data/seedData";
import type { Task } from "../../types/task";
import { TaskList } from "./TaskList";

function buildTask(overrides: Partial<Task>): Task {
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

describe("TaskList", () => {
  it("renders one row per task with its project's name", async () => {
    const tasks = [
      buildTask({ id: "a", title: "Buy milk", projectId: "personal" }),
      buildTask({ id: "b", title: "Fix bug", projectId: "coding" }),
    ];
    await render(
      <TaskList
        tasks={tasks}
        projects={defaultProjects}
        onToggle={jest.fn()}
        onPressTask={jest.fn()}
        emptyState={<Text>Nothing here</Text>}
      />
    );
    expect(screen.getByTestId("task-item-a")).toBeTruthy();
    expect(screen.getByTestId("task-item-b")).toBeTruthy();
    expect(screen.getByText("Personal")).toBeTruthy();
    expect(screen.getByText("Coding")).toBeTruthy();
    expect(screen.queryByText("Nothing here")).toBeNull();
  });

  it("shows the empty state when there are no tasks", async () => {
    await render(
      <TaskList
        tasks={[]}
        projects={defaultProjects}
        onToggle={jest.fn()}
        onPressTask={jest.fn()}
        emptyState={<Text>Nothing here</Text>}
      />
    );
    expect(screen.getByText("Nothing here")).toBeTruthy();
  });
});
```

Create `src/components/ui/EmptyState.test.tsx`:
```tsx
import { fireEvent, render, screen } from "@testing-library/react-native";
import { EmptyState } from "./EmptyState";

describe("EmptyState", () => {
  it("shows its text and runs the action", async () => {
    const onAction = jest.fn();
    await render(
      <EmptyState
        title="No tasks yet."
        message="Create your first task to get started."
        actionLabel="Add Task"
        onAction={onAction}
      />
    );
    expect(screen.getByText("No tasks yet.")).toBeTruthy();
    expect(screen.getByText("Create your first task to get started.")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("empty-state-action"));
    expect(onAction).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- src/components/tasks src/components/ui/EmptyState`
Expected: FAIL with "Cannot find module" for `./TaskItem`, `./TaskList`, `./EmptyState`.

- [ ] **Step 3: Write the implementations**

Create `src/components/ui/EmptyState.tsx`:
```tsx
import { Pressable, Text, View } from "react-native";

interface EmptyStateProps {
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, message, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View className="items-center px-6 py-12">
      <Text className="text-base font-medium text-text-primary dark:text-text-primary-dark">{title}</Text>
      <Text className="mt-1 text-center text-sm text-text-secondary dark:text-text-secondary-dark">{message}</Text>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          className="mt-4 min-h-11 justify-center rounded-lg bg-accent px-4"
          testID="empty-state-action"
        >
          <Text className="font-medium text-white">{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
```

Create `src/components/tasks/TaskItem.tsx`:
```tsx
import { Pressable, Text, View } from "react-native";
import type { Project } from "../../types/project";
import type { Task } from "../../types/task";
import { priorityColors } from "../../theme/colors";
import { getDueLabel, toTimeKey } from "../../utils/dateHelpers";
import { getPriorityLabel } from "../../utils/priorityHelpers";
import { Badge } from "../ui/Badge";
import { Checkbox } from "../ui/Checkbox";

interface TaskItemProps {
  task: Task;
  project?: Project;
  onToggle: (id: string) => void;
  onPress: (id: string) => void;
}

export function TaskItem({ task, project, onToggle, onPress }: TaskItemProps) {
  const dueLabel = getDueLabel(task.dueDate, task.dueTime);
  const overdue = !task.completed && dueLabel === "Overdue";
  const dueText = dueLabel ? `${dueLabel}${task.dueTime ? ` · ${task.dueTime}` : ""}` : null;

  return (
    <View
      className={`flex-row items-start gap-3 border-b border-border py-3 dark:border-border-dark ${
        task.completed ? "opacity-60" : ""
      }`}
      testID={`task-item-${task.id}`}
    >
      <View className="pt-1">
        <Checkbox
          checked={task.completed}
          onChange={() => onToggle(task.id)}
          accessibilityLabel={`Mark "${task.title}" as ${task.completed ? "not done" : "done"}`}
          testID={`task-checkbox-${task.id}`}
        />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Edit "${task.title}"`}
        onPress={() => onPress(task.id)}
        className="min-h-11 flex-1"
        testID={`task-open-${task.id}`}
      >
        <Text
          numberOfLines={2}
          className={
            task.completed
              ? "text-base text-text-secondary line-through dark:text-text-secondary-dark"
              : "text-base text-text-primary dark:text-text-primary-dark"
          }
        >
          {task.title}
        </Text>
        <View className="mt-1 flex-row flex-wrap items-center gap-x-3 gap-y-1">
          {project ? <Badge label={project.name} color={project.color} /> : null}
          {task.completed ? (
            <Text className="text-xs text-text-secondary dark:text-text-secondary-dark">
              {task.completedAt ? `Completed · ${toTimeKey(new Date(task.completedAt))}` : "Completed"}
            </Text>
          ) : (
            <>
              <Badge label={getPriorityLabel(task.priority)} color={priorityColors[task.priority]} />
              {dueText ? (
                <Text
                  className={
                    overdue
                      ? "text-xs font-medium text-red-600 dark:text-red-400"
                      : "text-xs text-text-secondary dark:text-text-secondary-dark"
                  }
                >
                  {dueText}
                </Text>
              ) : null}
            </>
          )}
        </View>
      </Pressable>
    </View>
  );
}
```

Create `src/components/tasks/TaskList.tsx`:
```tsx
import type { ReactNode } from "react";
import { FlatList } from "react-native";
import type { Project } from "../../types/project";
import type { Task } from "../../types/task";
import { TaskItem } from "./TaskItem";

interface TaskListProps {
  tasks: Task[];
  projects: Project[];
  onToggle: (id: string) => void;
  onPressTask: (id: string) => void;
  emptyState: ReactNode;
}

export function TaskList({ tasks, projects, onToggle, onPressTask, emptyState }: TaskListProps) {
  if (tasks.length === 0) return <>{emptyState}</>;
  const projectsById = new Map(projects.map((project) => [project.id, project]));

  return (
    <FlatList
      data={tasks}
      keyExtractor={(task) => task.id}
      renderItem={({ item }) => (
        <TaskItem task={item} project={projectsById.get(item.projectId)} onToggle={onToggle} onPress={onPressTask} />
      )}
    />
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- src/components/tasks src/components/ui/EmptyState`
Expected: PASS, 8 tests (TaskItem 5, TaskList 2, EmptyState 1).

- [ ] **Step 5: Commit**

```bash
git add src/components/tasks/TaskItem.tsx src/components/tasks/TaskItem.test.tsx src/components/tasks/TaskList.tsx src/components/tasks/TaskList.test.tsx src/components/ui/EmptyState.tsx src/components/ui/EmptyState.test.tsx
git commit -m "feat: add TaskItem, TaskList and EmptyState"
```

---

### Task 5: Native Date/Time Picker + `DateTimeField`

**Files:**
- Modify (via CLI): `package.json`, `package-lock.json` (and `app.json` if the install adds a config plugin)
- Modify: `jest.setup.js` (global mock for the native picker)
- Create: `src/components/ui/DateTimeField.tsx`
- Test: `src/components/ui/DateTimeField.test.tsx`

**Interfaces:**
- Consumes: `toDateKey`, `toTimeKey`, `dateFromKeys`, `formatDateKey` (Task 1).
- Produces: `DateTimeField({ mode: "date" | "time"; label: string; value?: string; onChange(value: string | undefined); placeholder: string; disabled?: boolean; testID: string })` — reports date keys ("YYYY-MM-DD") in date mode and time keys ("HH:MM") in time mode. testIDs: field `testID`, picker `${testID}-picker`, clear `${testID}-clear`, iOS Done `${testID}-done`. The jest mock (below) is shared by Tasks 6–8: pressing the fake picker picks **Sep 30 2026, 20:05**; long-pressing it simulates the user dismissing it.

- [ ] **Step 1: Install the picker**

```bash
npx expo install @react-native-community/datetimepicker
```

- [ ] **Step 2: Mock the native picker for all tests**

Append to `jest.setup.js`:
```js
// The native picker can't run in Jest. Pressing the fake picks Sep 30 2026,
// 20:05; long-pressing it simulates the user dismissing it.
jest.mock("@react-native-community/datetimepicker", () => {
  const React = require("react");
  const { Pressable } = require("react-native");
  return {
    __esModule: true,
    default: function MockDateTimePicker(props) {
      return React.createElement(Pressable, {
        testID: props.testID,
        accessibilityRole: "button",
        accessibilityLabel: "Date picker",
        onPress: () => props.onChange({ type: "set" }, new Date(2026, 8, 30, 20, 5)),
        onLongPress: () => props.onChange({ type: "dismissed" }, undefined),
      });
    },
  };
});
```

- [ ] **Step 3: Write the failing test**

Create `src/components/ui/DateTimeField.test.tsx`:
```tsx
import { fireEvent, render, screen } from "@testing-library/react-native";
import { DateTimeField } from "./DateTimeField";

describe("DateTimeField", () => {
  it("shows the placeholder and no picker when no value is set", async () => {
    await render(<DateTimeField mode="date" label="Due Date" placeholder="No date" onChange={jest.fn()} testID="due" />);
    expect(screen.getByText("No date")).toBeTruthy();
    expect(screen.queryByTestId("due-picker")).toBeNull();
  });

  it("shows a set date formatted for reading", async () => {
    await render(
      <DateTimeField mode="date" label="Due Date" placeholder="No date" value="2026-09-30" onChange={jest.fn()} testID="due" />
    );
    expect(screen.getByText("Sep 30, 2026")).toBeTruthy();
  });

  it("opens a date picker and reports the picked day as a date key", async () => {
    const onChange = jest.fn();
    await render(<DateTimeField mode="date" label="Due Date" placeholder="No date" onChange={onChange} testID="due" />);
    await fireEvent.press(screen.getByTestId("due"));
    await fireEvent.press(screen.getByTestId("due-picker"));
    expect(onChange).toHaveBeenCalledWith("2026-09-30");
  });

  it("reports the picked time as HH:MM in time mode", async () => {
    const onChange = jest.fn();
    await render(<DateTimeField mode="time" label="Time" placeholder="No time" onChange={onChange} testID="time" />);
    await fireEvent.press(screen.getByTestId("time"));
    await fireEvent.press(screen.getByTestId("time-picker"));
    expect(onChange).toHaveBeenCalledWith("20:05");
  });

  it("closes the inline picker when Done is pressed", async () => {
    await render(<DateTimeField mode="date" label="Due Date" placeholder="No date" onChange={jest.fn()} testID="due" />);
    await fireEvent.press(screen.getByTestId("due"));
    await fireEvent.press(screen.getByTestId("due-done"));
    expect(screen.queryByTestId("due-picker")).toBeNull();
  });

  it("leaves the value alone when the picker is dismissed", async () => {
    const onChange = jest.fn();
    await render(<DateTimeField mode="date" label="Due Date" placeholder="No date" onChange={onChange} testID="due" />);
    await fireEvent.press(screen.getByTestId("due"));
    await fireEvent(screen.getByTestId("due-picker"), "longPress");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("clears a set value", async () => {
    const onChange = jest.fn();
    await render(
      <DateTimeField mode="date" label="Due Date" placeholder="No date" value="2026-09-30" onChange={onChange} testID="due" />
    );
    await fireEvent.press(screen.getByTestId("due-clear"));
    expect(onChange).toHaveBeenCalledWith(undefined);
  });

  it("doesn't open while disabled", async () => {
    await render(
      <DateTimeField mode="time" label="Time" placeholder="Set a date first" disabled onChange={jest.fn()} testID="time" />
    );
    await fireEvent.press(screen.getByTestId("time"));
    expect(screen.queryByTestId("time-picker")).toBeNull();
  });
});
```

- [ ] **Step 4: Run test to verify it fails**

Run: `npm test -- src/components/ui/DateTimeField`
Expected: FAIL with "Cannot find module './DateTimeField'"

- [ ] **Step 5: Write the implementation**

Create `src/components/ui/DateTimeField.tsx`:
```tsx
import { useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { useColorScheme } from "nativewind";
import { Calendar, Clock, X } from "lucide-react-native";
import { colors } from "../../theme/colors";
import { dateFromKeys, formatDateKey, toDateKey, toTimeKey } from "../../utils/dateHelpers";

interface DateTimeFieldProps {
  mode: "date" | "time";
  label: string;
  value?: string;
  onChange: (value: string | undefined) => void;
  placeholder: string;
  disabled?: boolean;
  testID: string;
}

export function DateTimeField({ mode, label, value, onChange, placeholder, disabled = false, testID }: DateTimeFieldProps) {
  const [open, setOpen] = useState(false);
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  const Icon = mode === "date" ? Calendar : Clock;

  const displayText = value ? (mode === "date" ? formatDateKey(value) : value) : placeholder;
  const pickerValue = value
    ? mode === "date"
      ? dateFromKeys(value)
      : dateFromKeys(toDateKey(new Date()), value)
    : new Date();

  function handlePickerChange(event: DateTimePickerEvent, selected?: Date) {
    // Android shows a one-shot dialog; iOS keeps the inline spinner until Done.
    if (Platform.OS === "android") setOpen(false);
    if (event.type === "set" && selected) {
      onChange(mode === "date" ? toDateKey(selected) : toTimeKey(selected));
    }
  }

  return (
    <View>
      <Text className="mb-1.5 text-sm font-medium text-text-primary dark:text-text-primary-dark">{label}</Text>
      <View className="flex-row items-center gap-1">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${value ? displayText : "not set"}`}
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={() => {
            if (!disabled) setOpen(true);
          }}
          className={`min-h-11 flex-1 flex-row items-center gap-2 rounded-sm border border-border px-3 dark:border-border-dark ${
            disabled ? "opacity-50" : ""
          }`}
          testID={testID}
        >
          <Icon size={16} color={palette.textSecondary} />
          <Text
            className={
              value
                ? "text-base text-text-primary dark:text-text-primary-dark"
                : "text-base text-text-secondary dark:text-text-secondary-dark"
            }
          >
            {displayText}
          </Text>
        </Pressable>
        {value && !disabled ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Clear ${label.toLowerCase()}`}
            onPress={() => onChange(undefined)}
            className="h-11 w-11 items-center justify-center"
            testID={`${testID}-clear`}
          >
            <X size={16} color={palette.textSecondary} />
          </Pressable>
        ) : null}
      </View>
      {open ? (
        <View>
          <DateTimePicker
            value={pickerValue}
            mode={mode}
            is24Hour
            display={Platform.OS === "ios" ? "spinner" : "default"}
            onChange={handlePickerChange}
            testID={`${testID}-picker`}
          />
          {Platform.OS === "ios" ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Done"
              onPress={() => setOpen(false)}
              className="min-h-11 items-end justify-center"
              testID={`${testID}-done`}
            >
              <Text className="font-medium text-accent dark:text-accent-dark">Done</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npm test -- src/components/ui/DateTimeField`
Expected: PASS, 8 tests. (Jest runs as iOS under `jest-expo`, which is what the Done-button test relies on; the Android dialog branch is covered by the device check at the end of Task 9.)

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json jest.setup.js src/components/ui/DateTimeField.tsx src/components/ui/DateTimeField.test.tsx
git commit -m "feat: add DateTimeField on the native date/time picker"
```
(Include `app.json` in the `git add` if Step 1 changed it.)

---

### Task 6: `TaskForm`

**Files:**
- Create: `src/components/tasks/TaskForm.tsx`
- Test: `src/components/tasks/TaskForm.test.tsx`

**Interfaces:**
- Consumes: `DateTimeField` (Task 5), `Dropdown` (Task 3), `PRIORITY_ORDER`/`getPriorityLabel`, `priorityColors`, `colors`.
- Produces: `TaskFormValues { title: string; description?: string; dueDate?: string; dueTime?: string; priority: Priority; projectId: string }` (assignable to both `NewTaskInput` and `TaskChanges`); `TaskForm({ projects: Project[]; initialValues?: Partial<TaskFormValues>; submitLabel: string; onSubmit(values: TaskFormValues); autoFocusTitle?: boolean; footer?: ReactNode })`. testIDs: `task-title-input`, `task-title-error`, `task-description-input`, `task-due-date`, `task-due-time`, `priority-${priority}`, `task-project` (options `task-project-option-${id}`), `task-submit`. Tasks 7 and 8 consume it.

- [ ] **Step 1: Write the failing test**

Create `src/components/tasks/TaskForm.test.tsx`:
```tsx
import type { ReactNode } from "react";
import { Text } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { defaultProjects } from "../../data/seedData";
import { TaskForm, type TaskFormValues } from "./TaskForm";

async function renderForm(extra: { initialValues?: Partial<TaskFormValues>; footer?: ReactNode } = {}) {
  const onSubmit = jest.fn();
  await render(<TaskForm projects={defaultProjects} submitLabel="Create Task" onSubmit={onSubmit} {...extra} />);
  return onSubmit;
}

async function typeTitle(text: string) {
  await fireEvent.changeText(screen.getByTestId("task-title-input"), text);
}

async function submit() {
  await fireEvent.press(screen.getByTestId("task-submit"));
}

describe("TaskForm", () => {
  it("refuses to submit without a title and says why", async () => {
    const onSubmit = await renderForm();
    await submit();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Title is required")).toBeTruthy();
  });

  it("treats a whitespace-only title as blank", async () => {
    const onSubmit = await renderForm();
    await typeTitle("   ");
    await submit();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Title is required")).toBeTruthy();
  });

  it("clears the title error as soon as the user types", async () => {
    await renderForm();
    await submit();
    await typeTitle("B");
    expect(screen.queryByText("Title is required")).toBeNull();
  });

  it("submits a trimmed title with default priority and the first project", async () => {
    const onSubmit = await renderForm();
    await typeTitle("  Buy milk  ");
    await submit();
    expect(onSubmit).toHaveBeenCalledWith({
      title: "Buy milk",
      description: undefined,
      dueDate: undefined,
      dueTime: undefined,
      priority: "medium",
      projectId: "personal",
    });
  });

  it("submits the chosen priority and project", async () => {
    const onSubmit = await renderForm();
    await typeTitle("Study");
    await fireEvent.press(screen.getByTestId("priority-urgent"));
    await fireEvent.press(screen.getByTestId("task-project"));
    await fireEvent.press(screen.getByTestId("task-project-option-kuliah"));
    await submit();
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ priority: "urgent", projectId: "kuliah" });
  });

  it("submits the picked due date and time as keys", async () => {
    const onSubmit = await renderForm();
    await typeTitle("Report");
    await fireEvent.press(screen.getByTestId("task-due-date"));
    await fireEvent.press(screen.getByTestId("task-due-date-picker"));
    await fireEvent.press(screen.getByTestId("task-due-time"));
    await fireEvent.press(screen.getByTestId("task-due-time-picker"));
    await submit();
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ dueDate: "2026-09-30", dueTime: "20:05" });
  });

  it("keeps the time field disabled until a date is set", async () => {
    await renderForm();
    await fireEvent.press(screen.getByTestId("task-due-time"));
    expect(screen.queryByTestId("task-due-time-picker")).toBeNull();
  });

  it("clears the time when the date is cleared", async () => {
    const onSubmit = await renderForm({ initialValues: { dueDate: "2026-09-30", dueTime: "20:00" } });
    await typeTitle("Report");
    await fireEvent.press(screen.getByTestId("task-due-date-clear"));
    await submit();
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ dueDate: undefined, dueTime: undefined });
  });

  it("prefills initial values and submits them unchanged", async () => {
    const initialValues: TaskFormValues = {
      title: "Existing",
      description: "Notes",
      dueDate: "2026-09-30",
      dueTime: "20:00",
      priority: "high",
      projectId: "kerja",
    };
    const onSubmit = await renderForm({ initialValues });
    expect(screen.getByDisplayValue("Existing")).toBeTruthy();
    await submit();
    expect(onSubmit).toHaveBeenCalledWith(initialValues);
  });

  it("renders a footer below the submit button", async () => {
    await renderForm({ footer: <Text>Footer content</Text> });
    expect(screen.getByText("Footer content")).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/components/tasks/TaskForm`
Expected: FAIL with "Cannot find module './TaskForm'"

- [ ] **Step 3: Write the implementation**

Create `src/components/tasks/TaskForm.tsx`:
```tsx
import { useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useColorScheme } from "nativewind";
import type { Project } from "../../types/project";
import type { Priority } from "../../types/task";
import { colors, priorityColors } from "../../theme/colors";
import { PRIORITY_ORDER, getPriorityLabel } from "../../utils/priorityHelpers";
import { DateTimeField } from "../ui/DateTimeField";
import { Dropdown } from "../ui/Dropdown";

export interface TaskFormValues {
  title: string;
  description?: string;
  dueDate?: string;
  dueTime?: string;
  priority: Priority;
  projectId: string;
}

interface TaskFormProps {
  projects: Project[];
  initialValues?: Partial<TaskFormValues>;
  submitLabel: string;
  onSubmit: (values: TaskFormValues) => void;
  autoFocusTitle?: boolean;
  footer?: ReactNode;
}

const PRIORITY_CHOICES: Priority[] = [...PRIORITY_ORDER].reverse();

function FieldLabel({ children }: { children: ReactNode }) {
  return <Text className="mb-1.5 text-sm font-medium text-text-primary dark:text-text-primary-dark">{children}</Text>;
}

export function TaskForm({ projects, initialValues, submitLabel, onSubmit, autoFocusTitle, footer }: TaskFormProps) {
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  const [title, setTitle] = useState(initialValues?.title ?? "");
  const [description, setDescription] = useState(initialValues?.description ?? "");
  const [dueDate, setDueDate] = useState(initialValues?.dueDate);
  const [dueTime, setDueTime] = useState(initialValues?.dueTime);
  const [priority, setPriority] = useState<Priority>(initialValues?.priority ?? "medium");
  const [projectId, setProjectId] = useState(initialValues?.projectId ?? projects[0]?.id ?? "");
  const [titleError, setTitleError] = useState<string | null>(null);

  function handleDueDateChange(next: string | undefined) {
    setDueDate(next);
    if (!next) setDueTime(undefined);
  }

  function handleSubmit() {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setTitleError("Title is required");
      return;
    }
    const trimmedDescription = description.trim();
    onSubmit({
      title: trimmedTitle,
      description: trimmedDescription || undefined,
      dueDate,
      dueTime: dueDate ? dueTime : undefined,
      priority,
      projectId,
    });
  }

  const inputClass =
    "rounded-sm border border-border px-3 text-base text-text-primary dark:border-border-dark dark:text-text-primary-dark";

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1">
      <ScrollView className="flex-1" contentContainerClassName="gap-5 px-4 pb-10 pt-4" keyboardShouldPersistTaps="handled">
        <View>
          <FieldLabel>
            Title <Text className="text-red-600 dark:text-red-400">*</Text>
          </FieldLabel>
          <TextInput
            value={title}
            onChangeText={(text) => {
              setTitle(text);
              if (titleError) setTitleError(null);
            }}
            placeholder="What needs to be done?"
            placeholderTextColor={palette.textSecondary}
            autoFocus={autoFocusTitle}
            returnKeyType="done"
            accessibilityLabel="Title"
            className={`min-h-11 ${inputClass}`}
            testID="task-title-input"
          />
          {titleError ? (
            <Text
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
              className="mt-1 text-sm text-red-600 dark:text-red-400"
              testID="task-title-error"
            >
              {titleError}
            </Text>
          ) : null}
        </View>

        <View>
          <FieldLabel>Description</FieldLabel>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Add more details (optional)"
            placeholderTextColor={palette.textSecondary}
            multiline
            textAlignVertical="top"
            accessibilityLabel="Description"
            className={`min-h-24 py-2 ${inputClass}`}
            testID="task-description-input"
          />
        </View>

        <DateTimeField
          mode="date"
          label="Due Date"
          placeholder="No date"
          value={dueDate}
          onChange={handleDueDateChange}
          testID="task-due-date"
        />
        <DateTimeField
          mode="time"
          label="Time"
          placeholder={dueDate ? "No time" : "Set a date first"}
          value={dueTime}
          onChange={setDueTime}
          disabled={!dueDate}
          testID="task-due-time"
        />

        <View>
          <FieldLabel>Priority</FieldLabel>
          <View accessibilityRole="radiogroup" className="flex-row gap-2">
            {PRIORITY_CHOICES.map((choice) => {
              const selected = choice === priority;
              return (
                <Pressable
                  key={choice}
                  accessibilityRole="radio"
                  accessibilityLabel={getPriorityLabel(choice)}
                  accessibilityState={{ checked: selected }}
                  onPress={() => setPriority(choice)}
                  className={`min-h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded-sm border ${
                    selected ? "border-accent bg-accent/10 dark:border-accent-dark" : "border-border dark:border-border-dark"
                  }`}
                  testID={`priority-${choice}`}
                >
                  <View className="h-2 w-2 rounded-full" style={{ backgroundColor: priorityColors[choice] }} />
                  <Text
                    className={
                      selected
                        ? "text-sm font-medium text-text-primary dark:text-text-primary-dark"
                        : "text-sm text-text-secondary dark:text-text-secondary-dark"
                    }
                  >
                    {getPriorityLabel(choice)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View>
          <FieldLabel>Project</FieldLabel>
          <Dropdown
            label="Project"
            value={projectId}
            options={projects.map((project) => ({ value: project.id, label: project.name, color: project.color }))}
            onChange={setProjectId}
            testID="task-project"
          />
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={submitLabel}
          onPress={handleSubmit}
          className="min-h-11 items-center justify-center rounded-lg bg-accent"
          testID="task-submit"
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

Run: `npm test -- src/components/tasks/TaskForm`
Expected: PASS, 10 tests.

- [ ] **Step 5: Commit**

```bash
git add src/components/tasks/TaskForm.tsx src/components/tasks/TaskForm.test.tsx
git commit -m "feat: add TaskForm for creating and editing tasks"
```

---

### Task 7: Quick Add Route (Create)

**Files:**
- Modify: `jest.setup.js` (official safe-area mock, needed once route screens render in tests)
- Create: `src/components/layout/ModalHeader.tsx`
- Create: `src/components/ui/LoadErrorMessage.tsx`
- Create: `src/test-utils/renderWithProviders.tsx`
- Modify: `app/quick-add.tsx`
- Test: `src/__tests__/routes/quick-add.test.tsx`

**Interfaces:**
- Consumes: `TaskForm` (Task 6), `useTasks().addTask`, `useProjects()`.
- Produces: `ModalHeader({ title; onClose })` (close button `testID="modal-close"`), `LoadErrorMessage()`, `renderWithProviders(ui)` (test-only). Tasks 8 and 9 reuse all three.

- [ ] **Step 1: Add the safe-area test mock**

Confirm the mock ships with the installed version:
```bash
ls node_modules/react-native-safe-area-context/jest
```
Expected: a `mock` file (`mock.tsx` or `mock.js`). Append to `jest.setup.js`:
```js
jest.mock("react-native-safe-area-context", () =>
  require("react-native-safe-area-context/jest/mock").default
);
```

- [ ] **Step 2: Write the test helper**

Create `src/test-utils/renderWithProviders.tsx`:
```tsx
import type { ReactElement } from "react";
import { render } from "@testing-library/react-native";
import { ProjectsProvider } from "../context/ProjectsContext";
import { TasksProvider } from "../context/TasksContext";

export function renderWithProviders(ui: ReactElement) {
  return render(
    <ProjectsProvider>
      <TasksProvider>{ui}</TasksProvider>
    </ProjectsProvider>
  );
}
```

- [ ] **Step 3: Write the failing test**

Create `src/__tests__/routes/quick-add.test.tsx`:
```tsx
import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import QuickAddScreen from "../../../app/quick-add";
import { renderWithProviders } from "../../test-utils/renderWithProviders";

jest.mock("expo-router", () => ({ useRouter: jest.fn() }));

const mockBack = jest.fn();

async function readStored() {
  const raw = await AsyncStorage.getItem("tasks");
  return raw === null ? null : JSON.parse(raw);
}

function settle(ms = 20) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

describe("Quick Add route", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ back: mockBack, push: jest.fn() });
  });

  it("creates the task and closes", async () => {
    await renderWithProviders(<QuickAddScreen />);
    await fireEvent.changeText(await screen.findByTestId("task-title-input"), "Buy milk");
    await fireEvent.press(screen.getByTestId("task-submit"));

    expect(mockBack).toHaveBeenCalled();
    await waitFor(async () =>
      expect(await readStored()).toEqual([
        expect.objectContaining({ title: "Buy milk", projectId: "personal", completed: false, completedAt: null }),
      ])
    );
  });

  it("doesn't create anything or close without a title", async () => {
    await renderWithProviders(<QuickAddScreen />);
    await fireEvent.press(await screen.findByTestId("task-submit"));
    await settle();

    expect(mockBack).not.toHaveBeenCalled();
    expect(await readStored()).toBeNull();
  });

  it("closes without creating anything when dismissed", async () => {
    await renderWithProviders(<QuickAddScreen />);
    await screen.findByTestId("task-title-input");
    await fireEvent.press(screen.getByTestId("modal-close"));
    await settle();

    expect(mockBack).toHaveBeenCalled();
    expect(await readStored()).toBeNull();
  });

  it("shows an inline error instead of the form when storage can't be read", async () => {
    // Both providers read storage on mount, so fail every read (not just the
    // next one), then put the mock's real in-memory implementation back.
    const getItemMock = AsyncStorage.getItem as jest.Mock;
    const realGetItem = getItemMock.getMockImplementation()!;
    getItemMock.mockImplementation(async () => {
      throw new Error("storage unavailable");
    });

    try {
      await renderWithProviders(<QuickAddScreen />);

      expect(await screen.findByText("Couldn't load your tasks. Close the app and open it again.")).toBeTruthy();
      expect(screen.queryByTestId("task-title-input")).toBeNull();
    } finally {
      getItemMock.mockImplementation(realGetItem);
    }
  });
});
```

- [ ] **Step 4: Run test to verify it fails**

Run: `npm test -- src/__tests__/routes/quick-add`
Expected: FAIL — the current placeholder screen has no `task-title-input`, so `findByTestId` times out (or `Cannot find module` for `renderWithProviders` / `ModalHeader` if imports resolve first).

- [ ] **Step 5: Write the shared pieces**

Create `src/components/layout/ModalHeader.tsx`:
```tsx
import { Pressable, Text, View } from "react-native";
import { useColorScheme } from "nativewind";
import { X } from "lucide-react-native";
import { colors } from "../../theme/colors";

export function ModalHeader({ title, onClose }: { title: string; onClose: () => void }) {
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  return (
    <View className="flex-row items-center border-b border-border px-2 dark:border-border-dark">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close"
        onPress={onClose}
        className="h-11 w-11 items-center justify-center"
        testID="modal-close"
      >
        <X size={20} color={palette.textPrimary} />
      </Pressable>
      <Text className="flex-1 text-center text-base font-semibold text-text-primary dark:text-text-primary-dark">
        {title}
      </Text>
      <View className="h-11 w-11" />
    </View>
  );
}
```

Create `src/components/ui/LoadErrorMessage.tsx`:
```tsx
import { Text, View } from "react-native";

export function LoadErrorMessage() {
  return (
    <View className="px-4 py-12">
      <Text accessibilityRole="alert" className="text-center text-sm text-text-secondary dark:text-text-secondary-dark">
        Couldn't load your tasks. Close the app and open it again.
      </Text>
    </View>
  );
}
```

- [ ] **Step 6: Write the route**

Replace `app/quick-add.tsx`:
```tsx
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ModalHeader } from "../src/components/layout/ModalHeader";
import { TaskForm } from "../src/components/tasks/TaskForm";
import { LoadErrorMessage } from "../src/components/ui/LoadErrorMessage";
import { useProjects } from "../src/hooks/useProjects";
import { useTasks } from "../src/hooks/useTasks";

export default function QuickAddScreen() {
  const router = useRouter();
  const { addTask, isLoaded: tasksLoaded, loadError: tasksError } = useTasks();
  const { projects, isLoaded: projectsLoaded, loadError: projectsError } = useProjects();
  const loadError = tasksError ?? projectsError;

  return (
    <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-bg dark:bg-bg-dark">
      <ModalHeader title="Add Task" onClose={() => router.back()} />
      {loadError ? (
        <LoadErrorMessage />
      ) : tasksLoaded && projectsLoaded ? (
        <TaskForm
          projects={projects}
          submitLabel="Create Task"
          autoFocusTitle
          onSubmit={(values) => {
            addTask(values);
            router.back();
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}
```

- [ ] **Step 7: Run test to verify it passes**

Run: `npm test -- src/__tests__/routes/quick-add`
Expected: PASS, 4 tests.

- [ ] **Step 8: Commit**

```bash
git add jest.setup.js src/components/layout/ModalHeader.tsx src/components/ui/LoadErrorMessage.tsx src/test-utils/renderWithProviders.tsx app/quick-add.tsx src/__tests__/routes/quick-add.test.tsx
git commit -m "feat: create tasks from the Quick Add screen"
```

---

### Task 8: Edit Route (Edit, Delete, Not Found)

**Files:**
- Modify: `app/task/[id].tsx`
- Test: `src/__tests__/routes/task-detail.test.tsx`

**Interfaces:**
- Consumes: `TaskForm` (Task 6), `ConfirmDialog` (Task 3), `ModalHeader`/`LoadErrorMessage`/`renderWithProviders` (Task 7), `useTasks().updateTask`/`deleteTask`, `useProjects()`.
- Produces: the edit screen; delete button `testID="task-delete"`, not-found back button `testID="not-found-back"`.

- [ ] **Step 1: Write the failing test**

Create `src/__tests__/routes/task-detail.test.tsx`:
```tsx
import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLocalSearchParams, useRouter } from "expo-router";
import TaskDetailScreen from "../../../app/task/[id]";
import type { Task } from "../../types/task";
import { renderWithProviders } from "../../test-utils/renderWithProviders";

jest.mock("expo-router", () => ({ useRouter: jest.fn(), useLocalSearchParams: jest.fn() }));

const mockBack = jest.fn();

const openTask: Task = {
  id: "t1",
  title: "Design dashboard",
  completed: false,
  priority: "high",
  projectId: "coding",
  dueDate: "2026-09-30",
  dueTime: "10:00",
  createdAt: "2026-09-20T01:00:00.000Z",
  completedAt: null,
};

const doneTask: Task = {
  id: "t2",
  title: "Fix login bug",
  completed: true,
  priority: "medium",
  projectId: "coding",
  createdAt: "2026-09-20T01:00:00.000Z",
  completedAt: "2026-09-28T02:20:00.000Z",
};

async function readStored(): Promise<Task[]> {
  return JSON.parse((await AsyncStorage.getItem("tasks")) as string);
}

function settle(ms = 20) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function openRoute(id: string) {
  (useLocalSearchParams as jest.Mock).mockReturnValue({ id });
  await renderWithProviders(<TaskDetailScreen />);
}

describe("Task detail route", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    await AsyncStorage.setItem("tasks", JSON.stringify([openTask, doneTask]));
    (useRouter as jest.Mock).mockReturnValue({ back: mockBack, push: jest.fn() });
  });

  it("prefills the task and saves edits", async () => {
    await openRoute("t1");
    const title = await screen.findByDisplayValue("Design dashboard");
    await fireEvent.changeText(title, "Design dashboard v2");
    await fireEvent.press(screen.getByTestId("task-submit"));

    expect(mockBack).toHaveBeenCalled();
    await waitFor(async () =>
      expect((await readStored())[0]).toMatchObject({ id: "t1", title: "Design dashboard v2", completed: false })
    );
  });

  it("refuses to save a cleared title and keeps the stored task unchanged", async () => {
    await openRoute("t1");
    await fireEvent.changeText(await screen.findByDisplayValue("Design dashboard"), "   ");
    await fireEvent.press(screen.getByTestId("task-submit"));
    await settle();

    expect(screen.getByText("Title is required")).toBeTruthy();
    expect(mockBack).not.toHaveBeenCalled();
    expect((await readStored())[0].title).toBe("Design dashboard");
  });

  it("keeps a completed task completed when its details are edited", async () => {
    await openRoute("t2");
    await fireEvent.changeText(await screen.findByDisplayValue("Fix login bug"), "Fix login bug (prod)");
    await fireEvent.press(screen.getByTestId("task-submit"));

    await waitFor(async () =>
      expect((await readStored())[1]).toMatchObject({
        id: "t2",
        title: "Fix login bug (prod)",
        completed: true,
        completedAt: doneTask.completedAt,
      })
    );
  });

  it("asks for confirmation before deleting, and Cancel keeps the task", async () => {
    await openRoute("t1");
    await fireEvent.press(await screen.findByTestId("task-delete"));
    expect(screen.getByText("Delete this task?")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("confirm-dialog-cancel"));
    await settle();

    expect(screen.queryByText("Delete this task?")).toBeNull();
    expect(mockBack).not.toHaveBeenCalled();
    expect((await readStored()).map((task) => task.id)).toEqual(["t1", "t2"]);
  });

  it("deletes after confirmation and closes", async () => {
    await openRoute("t1");
    await fireEvent.press(await screen.findByTestId("task-delete"));
    await fireEvent.press(screen.getByTestId("confirm-dialog-confirm"));

    expect(mockBack).toHaveBeenCalled();
    await waitFor(async () => expect((await readStored()).map((task) => task.id)).toEqual(["t2"]));
  });

  it("shows a not-found state for a task that doesn't exist", async () => {
    await openRoute("missing");

    expect(await screen.findByText("This task no longer exists.")).toBeTruthy();
    expect(screen.queryByTestId("task-title-input")).toBeNull();
    await fireEvent.press(screen.getByTestId("not-found-back"));
    expect(mockBack).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/__tests__/routes/task-detail`
Expected: FAIL — the placeholder screen renders only "Edit task {id}", so `findByDisplayValue`/`findByTestId`/`findByText` time out.

- [ ] **Step 3: Write the route**

Replace `app/task/[id].tsx`:
```tsx
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ModalHeader } from "../../src/components/layout/ModalHeader";
import { TaskForm } from "../../src/components/tasks/TaskForm";
import { ConfirmDialog } from "../../src/components/ui/ConfirmDialog";
import { LoadErrorMessage } from "../../src/components/ui/LoadErrorMessage";
import { useProjects } from "../../src/hooks/useProjects";
import { useTasks } from "../../src/hooks/useTasks";

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { tasks, isLoaded: tasksLoaded, loadError: tasksError, updateTask, deleteTask } = useTasks();
  const { projects, isLoaded: projectsLoaded, loadError: projectsError } = useProjects();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  // Hides the body once a delete is confirmed, so the closing modal doesn't
  // flash the not-found state while it animates away.
  const [closing, setClosing] = useState(false);
  const loadError = tasksError ?? projectsError;
  const task = tasks.find((candidate) => candidate.id === id);

  function renderBody() {
    if (closing) return null;
    if (loadError) return <LoadErrorMessage />;
    if (!tasksLoaded || !projectsLoaded) return null;
    if (!task) {
      return (
        <View className="items-center px-6 py-12">
          <Text className="text-base text-text-primary dark:text-text-primary-dark">This task no longer exists.</Text>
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
      <TaskForm
        key={task.id}
        projects={projects}
        initialValues={{
          title: task.title,
          description: task.description,
          dueDate: task.dueDate,
          dueTime: task.dueTime,
          priority: task.priority,
          projectId: task.projectId,
        }}
        submitLabel="Save"
        onSubmit={(values) => {
          updateTask(task.id, values);
          router.back();
        }}
        footer={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete task"
            onPress={() => setConfirmingDelete(true)}
            className="min-h-11 items-center justify-center rounded-lg border border-red-600 dark:border-red-400"
            testID="task-delete"
          >
            <Text className="text-base font-medium text-red-600 dark:text-red-400">Delete Task</Text>
          </Pressable>
        }
      />
    );
  }

  return (
    <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-bg dark:bg-bg-dark">
      <ModalHeader title="Edit Task" onClose={() => router.back()} />
      {renderBody()}
      <ConfirmDialog
        visible={confirmingDelete}
        title="Delete this task?"
        message="This action cannot be undone."
        confirmLabel="Delete"
        destructive
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={() => {
          if (!task) return;
          setConfirmingDelete(false);
          setClosing(true);
          deleteTask(task.id);
          router.back();
        }}
      />
    </SafeAreaView>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/__tests__/routes/task-detail`
Expected: PASS, 6 tests.

- [ ] **Step 5: Commit**

```bash
git add "app/task/[id].tsx" src/__tests__/routes/task-detail.test.tsx
git commit -m "feat: edit and delete tasks from the task detail screen"
```

---

### Task 9: Tasks and Today Tabs

**Files:**
- Modify: `app/(tabs)/tasks.tsx`
- Modify: `app/(tabs)/index.tsx`
- Test: `src/__tests__/routes/tasks-tab.test.tsx`
- Test: `src/__tests__/routes/today-tab.test.tsx`

**Interfaces:**
- Consumes: `TaskList`, `EmptyState` (Task 4), `LoadErrorMessage`/`renderWithProviders` (Task 7), `selectTodayTasks`/`summarizeToday`/`getGreeting` (Task 1), `formatTodayHeading`/`toDateKey` (Task 1), `useTasks().toggleComplete`, `useProjects()`.
- Produces: the two list screens. Opening a task pushes `/task/<id>`; empty-state Add Task pushes `/quick-add`.

- [ ] **Step 1: Write the failing tests**

Create `src/__tests__/routes/tasks-tab.test.tsx`:
```tsx
import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import TasksScreen from "../../../app/(tabs)/tasks";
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

describe("Tasks tab", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ push: mockPush, back: jest.fn() });
  });

  it("lists every task and opens one when pressed", async () => {
    await AsyncStorage.setItem(
      "tasks",
      JSON.stringify([buildTask({ id: "t1", title: "Buy milk" }), buildTask({ id: "t2", title: "Fix bug", projectId: "coding" })])
    );
    await renderWithProviders(<TasksScreen />);

    expect(await screen.findByText("Buy milk")).toBeTruthy();
    expect(screen.getByText("Fix bug")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("task-open-t1"));
    expect(mockPush).toHaveBeenCalledWith("/task/t1");
  });

  it("persists a completion ticked in the list", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify([buildTask({ id: "t1", title: "Buy milk" })]));
    await renderWithProviders(<TasksScreen />);

    await fireEvent.press(await screen.findByTestId("task-checkbox-t1"));

    await waitFor(async () => {
      const [stored] = JSON.parse((await AsyncStorage.getItem("tasks")) as string);
      expect(stored.completed).toBe(true);
      expect(typeof stored.completedAt).toBe("string");
    });
  });

  it("shows the empty state with a way to add a task", async () => {
    await renderWithProviders(<TasksScreen />);

    expect(await screen.findByText("No tasks yet.")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("empty-state-action"));
    expect(mockPush).toHaveBeenCalledWith("/quick-add");
  });
});
```

Create `src/__tests__/routes/today-tab.test.tsx`:
```tsx
import { screen } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import TodayScreen from "../../../app/(tabs)/index";
import type { Task } from "../../types/task";
import { formatTodayHeading, toDateKey } from "../../utils/dateHelpers";
import { renderWithProviders } from "../../test-utils/renderWithProviders";

jest.mock("expo-router", () => ({ useRouter: jest.fn() }));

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

function dayOffsetKey(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

const doneAt = new Date().toISOString();

describe("Today tab", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ push: jest.fn(), back: jest.fn() });
    await AsyncStorage.setItem(
      "tasks",
      JSON.stringify([
        buildTask({ id: "a", title: "Study Python", dueDate: dayOffsetKey(0) }),
        buildTask({ id: "b", title: "Fix login bug", dueDate: dayOffsetKey(0), completed: true, completedAt: doneAt }),
        buildTask({ id: "c", title: "Revise schema", dueDate: "2020-01-01" }),
        buildTask({ id: "d", title: "Old done", dueDate: "2020-01-01", completed: true, completedAt: doneAt }),
        buildTask({ id: "e", title: "Tomorrow task", dueDate: dayOffsetKey(1) }),
        buildTask({ id: "f", title: "Someday" }),
      ])
    );
  });

  it("lists today's tasks and open overdue ones only", async () => {
    await renderWithProviders(<TodayScreen />);

    expect(await screen.findByText("Study Python")).toBeTruthy();
    expect(screen.getByText("Fix login bug")).toBeTruthy();
    expect(screen.getByText("Revise schema")).toBeTruthy();
    expect(screen.queryByText("Old done")).toBeNull();
    expect(screen.queryByText("Tomorrow task")).toBeNull();
    expect(screen.queryByText("Someday")).toBeNull();
  });

  it("summarizes today's progress", async () => {
    await renderWithProviders(<TodayScreen />);
    expect(await screen.findByText("2 tasks today · 1 completed")).toBeTruthy();
  });

  it("greets and shows today's date", async () => {
    await renderWithProviders(<TodayScreen />);
    expect(await screen.findByText(formatTodayHeading(new Date()))).toBeTruthy();
    expect(screen.getByText(/^Good (morning|afternoon|evening)\.$/)).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- src/__tests__/routes/tasks-tab src/__tests__/routes/today-tab`
Expected: FAIL — the placeholder screens render only a heading, so every `findByText` for task titles, the empty state or the summary times out.

- [ ] **Step 3: Write the routes**

Replace `app/(tabs)/tasks.tsx`:
```tsx
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { TaskList } from "../../src/components/tasks/TaskList";
import { EmptyState } from "../../src/components/ui/EmptyState";
import { LoadErrorMessage } from "../../src/components/ui/LoadErrorMessage";
import { useProjects } from "../../src/hooks/useProjects";
import { useTasks } from "../../src/hooks/useTasks";

export default function TasksScreen() {
  const router = useRouter();
  const { tasks, isLoaded, loadError, toggleComplete } = useTasks();
  const { projects } = useProjects();

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-bg px-4 pt-4 dark:bg-bg-dark">
      <Text className="text-2xl font-semibold text-text-primary dark:text-text-primary-dark">Tasks</Text>
      <View className="mt-2 flex-1">
        {loadError ? (
          <LoadErrorMessage />
        ) : isLoaded ? (
          <TaskList
            tasks={tasks}
            projects={projects}
            onToggle={toggleComplete}
            onPressTask={(id) => router.push(`/task/${id}`)}
            emptyState={
              <EmptyState
                title="No tasks yet."
                message="Create your first task to get started."
                actionLabel="Add Task"
                onAction={() => router.push("/quick-add")}
              />
            }
          />
        ) : null}
      </View>
    </SafeAreaView>
  );
}
```

Replace `app/(tabs)/index.tsx`:
```tsx
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { TaskList } from "../../src/components/tasks/TaskList";
import { EmptyState } from "../../src/components/ui/EmptyState";
import { LoadErrorMessage } from "../../src/components/ui/LoadErrorMessage";
import { useProjects } from "../../src/hooks/useProjects";
import { useTasks } from "../../src/hooks/useTasks";
import { formatTodayHeading } from "../../src/utils/dateHelpers";
import { getGreeting, selectTodayTasks, summarizeToday } from "../../src/utils/taskSelectors";

export default function TodayScreen() {
  const router = useRouter();
  const { tasks, isLoaded, loadError, toggleComplete } = useTasks();
  const { projects } = useProjects();
  const now = new Date();
  const { dueToday, completedToday } = summarizeToday(tasks, now);

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-bg px-4 pt-4 dark:bg-bg-dark">
      <Text className="text-2xl font-semibold text-text-primary dark:text-text-primary-dark">{getGreeting(now)}</Text>
      <Text className="mt-1 text-base text-text-secondary dark:text-text-secondary-dark">{formatTodayHeading(now)}</Text>
      {loadError ? (
        <LoadErrorMessage />
      ) : isLoaded ? (
        <>
          <Text className="mt-4 text-sm text-text-secondary dark:text-text-secondary-dark">
            {`${dueToday} ${dueToday === 1 ? "task" : "tasks"} today · ${completedToday} completed`}
          </Text>
          <Text className="mt-6 text-xs font-medium uppercase tracking-wide text-text-secondary dark:text-text-secondary-dark">
            Today
          </Text>
          <View className="mt-1 flex-1">
            <TaskList
              tasks={selectTodayTasks(tasks, now)}
              projects={projects}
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
            />
          </View>
        </>
      ) : null}
    </SafeAreaView>
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- src/__tests__/routes/tasks-tab src/__tests__/routes/today-tab`
Expected: PASS, 6 tests (Tasks tab 3, Today tab 3).

- [ ] **Step 5: Whole-project verification**

Run: `npx tsc --noEmit`
Expected: no errors.

Run: `npm test -- --watchAll=false`
Expected: PASS — every suite from Phases 1, 2a and 2b green.

Run: `npx expo export --platform android` (then delete `dist/`)
Expected: bundle exports with no resolution/syntax errors.

- [ ] **Step 6: Manual device check (needs a person with a phone, tablet or simulator)**

`npx expo start`, open on a phone-sized device and a tablet-sized one, in light and dark mode. Check: the `+` button opens Add Task with the keyboard up; picking a date and a time works (Android shows a dialog; iOS an inline spinner with Done); a task created appears in Tasks (and in Today if due today); ticking it strikes it through and survives an app restart; opening it, editing and saving works; Delete asks first; the list text, badges and form fields read well in dark mode.

- [ ] **Step 7: Commit**

```bash
git add "app/(tabs)/tasks.tsx" "app/(tabs)/index.tsx" src/__tests__/routes/tasks-tab.test.tsx src/__tests__/routes/today-tab.test.tsx
git commit -m "feat: show tasks in the Tasks and Today tabs"
```

---

## Out of Scope for This Plan

- Tablet side-panel editing and two-pane Tasks (§3.2, §12) — prd.md §33 schedules these for Phase 5; in 2b the edit screen is a modal on both phone and tablet.
- Search, filters (including Upcoming and per-project views), sorting (§4–§6), and the Today "Upcoming deadlines" block (§11) — Phase 3. Lists show tasks in stored order for now.
- Project management UI and rendering project icons (§3.7) — Phase 3; projects show as a color dot and name.
- Productivity tabs (§7) — Phase 4.
- Completion animation, toasts, loading skeletons (§3.4, §15, §29, §31) — Phase 5.
