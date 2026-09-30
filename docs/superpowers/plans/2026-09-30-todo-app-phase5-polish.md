# Todo App — Phase 5: Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish the app: real 44pt targets and 16px-based sizing, the Inter font, one `Touchable` for every control, toasts and save-error recovery, loading skeletons, a two-pane Tasks screen on wide tablets, subtle motion, and the leftover fixes from earlier reviews.

**Architecture:** Two app-wide primitives — `Text` (Inter at the weight its class names) and `Touchable` (44pt minimum, press feedback, focus ring, required accessibility props) — replace every raw `Text` and `Pressable`, enforced by a codebase-rules test. A `ToastProvider` at the root shows confirmation toasts (fed by `useTaskActions` / `useProjectActions`) and sticky save-error toasts (fed by the stores' new `failedSaves` counter). The task editor is extracted into `TaskEditor`, which the phone modal and the wide-tablet right pane share. Motion uses Reanimated (already installed), mocked in Jest.

**Tech Stack:** Expo SDK 57, Expo Router, NativeWind 4 (`inlineRem`), Reanimated 4 + worklets, `@expo-google-fonts/inter` + `expo-font`, Jest + `@testing-library/react-native` 14 (async `render`/`renderHook`; `fireEvent` returns a promise — await it).

**Spec:** [prd.md](../../../prd.md) — the "Keputusan Phase 5" parts of §12 (two-pane), §15 (motion), §19 (typography), §22 (responsive), §28 (empty), §29 (loading), §30 (errors), §31 (toasts), §32 (accessibility) and §34 (final sweep). They are binding; where this plan and the spec disagree, the spec wins. The user approved the sizing/typography/accessibility, feedback and two-pane parts; motion (§15) and the sweep (§34) were decided by the executor while the user asked the work to continue unattended.

**Builds on (current code — use these exact names):**
- Stores: `useTasks()` → `{ tasks, isLoaded, loadError, addTask, updateTask, deleteTask, toggleComplete, moveTasksToProject }`; `useProjects()` → `{ projects, isLoaded, loadError, addProject, updateProject, deleteProject }`. Both providers keep a `writeQueueRef` promise chain and a `loadedXRef`.
- `src/storage/projectStorage.ts`: `getAllProjects()` (seeds defaults; on corrupt JSON keeps `projects.corrupt-backup` and returns defaults), `saveAllProjects()`.
- `src/hooks/useBreakpoint.ts`: `TABLET_BREAKPOINT = 768`, `useBreakpoint(): { width, isTablet }` (uses `useWindowDimensions`).
- `src/test-utils/renderWithProviders.tsx`: renders through `wrapper` = `ProjectsProvider > TasksProvider`.
- UI: `ModalHeader({ title, onClose })` (close testID `modal-close`), `ConfirmDialog` (`confirm-dialog-cancel|confirm`), `EmptyState`, `LoadErrorMessage`, `Sheet`, `Checkbox` (`${testID}-target`, `${testID}-box`), `TaskForm` (`task-title-input`, `task-submit`, `task-due-date`, `task-due-time`, `task-due-date-clear`, `task-due-time-picker`), `ProjectForm` (`project-name-input`, `project-submit`), `DateTimeField`, `TaskFilterBar` (`filter-clear`), `TaskItem` (`task-item-<id>`, `task-open-<id>`, `task-checkbox-<id>`), `TaskList` (`task-list`), `ContributionGrid` (`GRID_COLUMN_PITCH`, `GRID_LEADING_INSET`), `MonthCalendar`, `ColorPicker`, `IconPicker`.
- Theme: `colors.light/dark`, `contributionColors[scheme].cells/text`, `PROJECT_COLORS` (`{ name, hex }`), `PROJECT_ICONS`, `DEFAULT_PROJECT_ICON`, `IconComponent` (in `src/theme/projectCatalog.ts`).
- Helpers: `toDateKey`, `toTimeKey`, `formatMonthDay`, `completionDate`, `yearScrollOffset(weeks, pitch, viewport, leadingInset = 0)`.
- lucide icons render `aria-hidden`: tests that look one up pass `{ includeHiddenElements: true }`. The datetimepicker is replaced in Jest by `__mocks__/@react-native-community/datetimepicker.js`.
- Route tests mock `expo-router` (`useRouter`, sometimes `useLocalSearchParams`) and `../../hooks/useNow`; `useWindowDimensions` is mocked through `react-native/Libraries/Utilities/useWindowDimensions`.

## Global Constraints

- Sizing: NativeWind `inlineRem: 16` (1rem = 16px): text 16 / 14 / 12px; every `h-11` / `min-h-11` is 44pt (§19, §32).
- Font: Inter 400 / 500 / 600 registered as `Inter_400Regular`, `Inter_500Medium`, `Inter_600SemiBold`; the app waits for them and falls back to the system font if they fail; Tailwind's `fontWeight` core plugin is off and weight comes from `font-medium` / `font-semibold` in the class list (§19).
- Every text uses `src/components/ui/Text.tsx` and every pressable uses `src/components/ui/Touchable.tsx` — no `Text` or `Pressable` imported from `react-native` elsewhere in `app/` or `src/` (tests excepted) (§19, §32, §34).
- Touchable: 44×44pt minimum, `opacity: 0.7` while pressed, a 2pt accent outline while keyboard-focused, `accessibilityRole` + `accessibilityLabel` required; `compact` (no minimum) only for contribution-grid squares and month-calendar day cells (§32).
- Toast copy: "Task created", "Task updated", "Task deleted", "Task completed" (ticking only), "Project created", "Project updated", "Project deleted"; errors "Couldn't save your tasks." / "Couldn't save your projects." with action "Try again"; auto-dismiss 2500ms, one at a time, tap to dismiss, sticky errors, announced to screen readers, no Undo (§30, §31).
- Skeletons appear only after 150ms of loading; screens wait for both tasks and projects (§29).
- Two-pane Tasks when the window is ≥ 1000pt wide; list column 380pt; pane header "Edit Task"; empty pane "Select a task to see its details."; save keeps the task open; delete clears the pane; tasks opened from Today/Upcoming on two-pane go to the Tasks pane (§12).
- Motion: 150–250ms, Reduce Motion respected, no row animation on first render or scroll, no bounce/scale (§15).
- Contrast: text ≥ 4.5:1 on its background, check marks ≥ 3:1 on their swatch, grid level 1 ≥ 1.2:1 from level 0 (§32).
- Copy: chip-row Clear is labelled "Clear priority, project and deadline filters"; a task finished on an earlier day reads "Completed · Sep 28" (same day: "Completed · 09:20") (§32).
- Sweep rules (§34): orphaned tasks move to the first project unless the project list was just recovered from corruption; Completion Rate ignores completed tasks without a valid completion time (numerator and denominator); a repeat tap within 600ms is ignored; tests run in `Asia/Jakarta`.
- Carried over: NativeWind classes with `dark:` counterparts; JS colors from `colors[scheme]` / `contributionColors[scheme]`; radius 8–12px (grid squares 3px); no console errors, no unused imports.

## Review Focus

- **Real phones after the 16px switch** — nothing overflows at 320–360pt widths or with a large system font: the three stat cards, the chip row, the task form's priority row, the month calendar and dialogs.
- **Inter on Android** — medium and semibold use the real Inter files (no faux bold, no clipped glyphs), and a failed font load still starts the app on the system font.
- **Two-pane on real tablets** — rotation and split-view across the 1000pt line keep the selected task, and the keyboard in the right pane doesn't cover Save.
- **Toasts in context** — they sit above the tab bar and home indicator, aren't hidden behind the keyboard or a sheet, and screen readers aren't swamped by "Task completed".
- **Motion on device** — no row fades on first paint or while scrolling, Reduce Motion turns animations off, and the sheet slide plus modal fade look smooth.

---

### Task 1: Test Environment — Reanimated Mocks and a Pinned Time Zone

**Files:**
- Modify: `jest.config.js`, `jest.setup.js`
- Test: `src/__tests__/testEnvironment.test.tsx`

**Interfaces:**
- Produces: Reanimated renders in Jest (layout animations kept as props, `useReducedMotion()` → `false`, `LayoutAnimationConfig` pass-through); tests run in `Asia/Jakarta`. Every later task that uses Reanimated relies on this.

- [ ] **Step 1: Write the failing test**

Create `src/__tests__/testEnvironment.test.tsx`:
```tsx
import { Text } from "react-native";
import Animated, { FadeIn, FadeOut, useReducedMotion } from "react-native-reanimated";
import { render, renderHook, screen } from "@testing-library/react-native";

describe("test environment", () => {
  it("runs in a fixed time zone east of UTC, so local-midnight tests cross the UTC date line", () => {
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe("Asia/Jakarta");
    expect(new Date(2026, 8, 28, 0, 30).toISOString()).toBe("2026-09-27T17:30:00.000Z");
  });

  it("renders Reanimated views, keeping their layout animations as props", async () => {
    await render(
      <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} testID="animated">
        <Text>Animated content</Text>
      </Animated.View>
    );
    expect(screen.getByText("Animated content")).toBeTruthy();
    expect(screen.getByTestId("animated").props.entering).toBeDefined();
  });

  it("reports reduced motion as off", async () => {
    const { result } = await renderHook(() => useReducedMotion());
    expect(result.current).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/__tests__/testEnvironment`
Expected: FAIL — the suite can't load Reanimated ("Cannot read properties of undefined (reading 'loadUnpackers')"). (On a machine already set to WIB the time-zone assertion alone would pass.)

- [ ] **Step 3: Pin the time zone**

At the very top of `jest.config.js`, before `module.exports`, add:
```js
// Tests run in a fixed zone east of UTC, so a completion just after local
// midnight falls on the previous UTC day — the case stats bucketing must get
// right (§26). Workers inherit this from the parent process.
process.env.TZ = "Asia/Jakarta";
```

- [ ] **Step 4: Mock Reanimated and worklets**

Append to `jest.setup.js`:
```js
// Reanimated needs the native worklets runtime. Both libraries ship Jest mocks
// that render animated components as plain views (animations become props).
jest.mock("react-native-worklets", () => require("react-native-worklets/lib/module/mock"));
jest.mock("react-native-reanimated", () => {
  const Reanimated = require("react-native-reanimated/mock");
  return {
    ...Reanimated,
    // Not in the official mock (marked "ADD ME IF NEEDED" there).
    useReducedMotion: () => false,
    LayoutAnimationConfig: ({ children }) => children,
  };
});
```

- [ ] **Step 5: Run the tests**

Run: `npx jest src/__tests__/testEnvironment`
Expected: PASS, 3 tests.

Run: `npm test -- --watchAll=false`
Expected: PASS — every existing suite still green with the new mocks.

- [ ] **Step 6: Commit**

```bash
git add jest.config.js jest.setup.js src/__tests__/testEnvironment.test.tsx
git commit -m "test: mock Reanimated and pin the test time zone"
```

---

### Task 2: The App `Text` and the Fonts Context

**Files:**
- Create: `src/theme/fonts.ts`, `src/components/ui/Text.tsx`
- Test: `src/components/ui/Text.test.tsx`

**Interfaces:**
- Produces: `FontWeightName = "regular" | "medium" | "semibold"`; `INTER_FAMILIES: Record<FontWeightName, string>`; `FontsReadyContext` (default `false`); `useFontsReady()`; `weightFromClassName(className?)`; `fontStyleFor(weight, fontsReady): TextStyle`; `useFontStyle(weight = "regular"): TextStyle`; `Text` (same props as react-native `Text`). Tasks 3, 4 and every later UI task consume these.

- [ ] **Step 1: Write the failing test**

Create `src/components/ui/Text.test.tsx`:
```tsx
import { StyleSheet } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { FontsReadyContext, weightFromClassName } from "../../theme/fonts";
import { Text } from "./Text";

function flatStyle(label: string) {
  return StyleSheet.flatten(screen.getByText(label).props.style);
}

describe("Text", () => {
  it("uses Inter at the weight its class names once the fonts are ready", async () => {
    await render(
      <FontsReadyContext.Provider value={true}>
        <Text className="text-base font-semibold">Semibold</Text>
        <Text className="text-sm font-medium">Medium</Text>
        <Text className="text-sm">Regular</Text>
      </FontsReadyContext.Provider>
    );
    expect(flatStyle("Semibold").fontFamily).toBe("Inter_600SemiBold");
    expect(flatStyle("Medium").fontFamily).toBe("Inter_500Medium");
    expect(flatStyle("Regular").fontFamily).toBe("Inter_400Regular");
    expect(flatStyle("Semibold").fontWeight).toBeUndefined();
  });

  it("falls back to the system font at the same weight while Inter isn't available", async () => {
    await render(<Text className="font-medium">Medium</Text>);
    expect(flatStyle("Medium")).toMatchObject({ fontWeight: "500" });
    expect(flatStyle("Medium").fontFamily).toBeUndefined();
  });

  it("lets styles passed in win over the defaults", async () => {
    await render(
      <FontsReadyContext.Provider value={true}>
        <Text style={{ color: "#DC2626", fontFamily: "Custom" }}>Styled</Text>
      </FontsReadyContext.Provider>
    );
    expect(flatStyle("Styled")).toMatchObject({ color: "#DC2626", fontFamily: "Custom" });
  });

  it("reads the weight from whole class names only", () => {
    expect(weightFromClassName("font-semibold text-xs")).toBe("semibold");
    expect(weightFromClassName("text-xs font-medium")).toBe("medium");
    expect(weightFromClassName("text-font-mediumish")).toBe("regular");
    expect(weightFromClassName(undefined)).toBe("regular");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/components/ui/Text`
Expected: FAIL with "Cannot find module '../../theme/fonts'"

- [ ] **Step 3: Write the implementation**

Create `src/theme/fonts.ts`:
```ts
import { createContext, useContext } from "react";
import type { TextStyle } from "react-native";

export type FontWeightName = "regular" | "medium" | "semibold";

// The names Inter is registered under when it loads (AppFontsGate, §19).
export const INTER_FAMILIES: Record<FontWeightName, string> = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
};

const FALLBACK_WEIGHTS: Record<FontWeightName, TextStyle["fontWeight"]> = {
  regular: "400",
  medium: "500",
  semibold: "600",
};

export const FontsReadyContext = createContext(false);

export function useFontsReady(): boolean {
  return useContext(FontsReadyContext);
}

// Tailwind's font-weight utilities are switched off (tailwind.config.js): the
// weight is read from the class name and mapped to the matching Inter file,
// so Android never draws a synthesized bold.
export function weightFromClassName(className?: string): FontWeightName {
  if (className && /(^|\s)font-semibold(\s|$)/.test(className)) return "semibold";
  if (className && /(^|\s)font-medium(\s|$)/.test(className)) return "medium";
  return "regular";
}

// Inter once it has loaded; otherwise the system font at the same weight.
export function fontStyleFor(weight: FontWeightName, fontsReady: boolean): TextStyle {
  return fontsReady ? { fontFamily: INTER_FAMILIES[weight] } : { fontWeight: FALLBACK_WEIGHTS[weight] };
}

export function useFontStyle(weight: FontWeightName = "regular"): TextStyle {
  return fontStyleFor(weight, useFontsReady());
}
```

Create `src/components/ui/Text.tsx`:
```tsx
import { Text as NativeText, type TextProps } from "react-native";
import { useFontStyle, weightFromClassName } from "../../theme/fonts";

type AppTextProps = TextProps & { className?: string };

// The app's only Text (enforced by src/__tests__/codebaseRules.test.ts): Inter
// at the weight its class list names (§19).
export function Text({ className, style, ...rest }: AppTextProps) {
  const fontStyle = useFontStyle(weightFromClassName(className));
  return <NativeText {...rest} className={className} style={[fontStyle, style]} />;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/components/ui/Text`
Expected: PASS, 4 tests.

- [ ] **Step 5: Commit**

```bash
git add src/theme/fonts.ts src/components/ui/Text.tsx src/components/ui/Text.test.tsx
git commit -m "feat: add the app Text component with Inter weights"
```

---

### Task 3: Load Inter at Startup

**Files:**
- Modify: `package.json` / lockfile (via `npx expo install`)
- Create: `src/components/AppFontsGate.tsx`
- Modify: `app/_layout.tsx`
- Test: `src/components/AppFontsGate.test.tsx`

**Interfaces:**
- Consumes: `FontsReadyContext`, `INTER_FAMILIES`, `useFontsReady` (Task 2).
- Produces: `AppFontsGate({ children })` — renders nothing until Inter loads, then provides `FontsReadyContext = true`; on a load error renders children with `false`.

- [ ] **Step 1: Install the font packages**

Run: `npx expo install @expo-google-fonts/inter expo-font`
Expected: both appear in `package.json` dependencies at SDK-57-compatible versions.

- [ ] **Step 2: Write the failing test**

Create `src/components/AppFontsGate.test.tsx`:
```tsx
import { Text } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { useFonts } from "@expo-google-fonts/inter";
import { useFontsReady } from "../theme/fonts";
import { AppFontsGate } from "./AppFontsGate";

jest.mock("@expo-google-fonts/inter", () => ({
  useFonts: jest.fn(),
  Inter_400Regular: "inter-400.ttf",
  Inter_500Medium: "inter-500.ttf",
  Inter_600SemiBold: "inter-600.ttf",
}));

const mockedUseFonts = useFonts as jest.Mock;

function FontProbe() {
  return <Text>{useFontsReady() ? "Inter" : "System font"}</Text>;
}

async function renderGate() {
  await render(
    <AppFontsGate>
      <FontProbe />
    </AppFontsGate>
  );
}

describe("AppFontsGate", () => {
  it("loads the three Inter weights under the names the app uses", async () => {
    mockedUseFonts.mockReturnValue([false, null]);
    await renderGate();
    expect(mockedUseFonts).toHaveBeenCalledWith({
      Inter_400Regular: "inter-400.ttf",
      Inter_500Medium: "inter-500.ttf",
      Inter_600SemiBold: "inter-600.ttf",
    });
  });

  it("holds the app back until the fonts have loaded", async () => {
    mockedUseFonts.mockReturnValue([false, null]);
    await renderGate();
    expect(screen.queryByText("Inter")).toBeNull();
    expect(screen.queryByText("System font")).toBeNull();
  });

  it("renders the app on Inter once loaded", async () => {
    mockedUseFonts.mockReturnValue([true, null]);
    await renderGate();
    expect(screen.getByText("Inter")).toBeTruthy();
  });

  it("starts on the system font instead of staying blank if loading fails", async () => {
    mockedUseFonts.mockReturnValue([false, new Error("font missing")]);
    await renderGate();
    expect(screen.getByText("System font")).toBeTruthy();
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx jest src/components/AppFontsGate`
Expected: FAIL with "Cannot find module './AppFontsGate'"

- [ ] **Step 4: Write the gate and use it**

Create `src/components/AppFontsGate.tsx`:
```tsx
import type { ReactNode } from "react";
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, useFonts } from "@expo-google-fonts/inter";
import { FontsReadyContext, INTER_FAMILIES } from "../theme/fonts";

// Holds the first frame until Inter is ready (§19). If loading fails the app
// still starts — on the system font — instead of staying blank.
export function AppFontsGate({ children }: { children: ReactNode }) {
  const [loaded, error] = useFonts({
    [INTER_FAMILIES.regular]: Inter_400Regular,
    [INTER_FAMILIES.medium]: Inter_500Medium,
    [INTER_FAMILIES.semibold]: Inter_600SemiBold,
  });
  if (!loaded && !error) return null;
  return <FontsReadyContext.Provider value={loaded}>{children}</FontsReadyContext.Provider>;
}
```

In `app/_layout.tsx`, add `import { AppFontsGate } from "../src/components/AppFontsGate";` after the `expo-router` import, and wrap the returned `<ThemeProvider>…</ThemeProvider>` in `<AppFontsGate>…</AppFontsGate>`.

- [ ] **Step 5: Run test to verify it passes**

Run: `npx jest src/components/AppFontsGate`
Expected: PASS, 4 tests.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json src/components/AppFontsGate.tsx src/components/AppFontsGate.test.tsx app/_layout.tsx
git commit -m "feat: load Inter before the first frame"
```

---

### Task 4: All Text Through `Text`, and 1rem = 16px

**Files:**
- Create: `src/__tests__/codebaseRules.test.ts`
- Modify: every non-test `.tsx` in `app/` and `src/` that imports `Text` from `react-native` (37 files, by script)
- Modify: `src/components/ui/SearchBar.tsx`, `src/components/tasks/TaskForm.tsx`, `src/components/projects/ProjectForm.tsx` (TextInput font)
- Modify: `tailwind.config.js` (`corePlugins.fontWeight: false`), `metro.config.js` (`inlineRem: 16`)

**Interfaces:**
- Consumes: `Text`, `useFontStyle` (Task 2).
- Produces: the codebase-rules test (Task 6 adds a second rule to it). After this task no file outside `Text.tsx` imports `Text` from `react-native`.

- [ ] **Step 1: Write the failing test**

Create `src/__tests__/codebaseRules.test.ts`:
```ts
import { readdirSync, readFileSync, statSync } from "fs";
import { join, relative } from "path";

const ROOT = join(__dirname, "..", "..");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return name === "__tests__" || name === "__mocks__" ? [] : sourceFiles(full);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [full] : [];
  });
}

const files = [...sourceFiles(join(ROOT, "app")), ...sourceFiles(join(ROOT, "src"))];

function namesImportedFromReactNative(source: string): string[] {
  const names: string[] = [];
  for (const match of source.matchAll(/import\s*\{([^}]*)\}\s*from\s*"react-native"/g)) {
    for (const part of match[1].split(",")) {
      const name = part.trim().replace(/^type\s+/, "").split(/\s+as\s+/)[0];
      if (name) names.push(name);
    }
  }
  return names;
}

function filesImporting(name: string, allowedFile: string): string[] {
  return files
    .filter((file) => !file.endsWith(allowedFile))
    .filter((file) => namesImportedFromReactNative(readFileSync(file, "utf8")).includes(name))
    .map((file) => relative(ROOT, file));
}

describe("codebase rules", () => {
  it("renders all text through the app's Text component (Inter, §19)", () => {
    expect(filesImporting("Text", join("components", "ui", "Text.tsx"))).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/__tests__/codebaseRules`
Expected: FAIL — the received list names the 37 files that import `Text` from `react-native`.

- [ ] **Step 3: Move every Text import (one-off script, not committed)**

Save this as `use-app-text.js` in the workspace scratch folder (outside `app/` and `src/`) and run `node <path>/use-app-text.js` from the repo root:
```js
const fs = require("fs");
const path = require("path");

const ROOT = process.cwd();
const TARGET = path.join(ROOT, "src", "components", "ui", "Text");

function walk(dir) {
  return fs.readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) return name === "__tests__" || name === "__mocks__" ? [] : walk(full);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [full] : [];
  });
}

for (const file of [...walk(path.join(ROOT, "app")), ...walk(path.join(ROOT, "src"))]) {
  if (path.resolve(file) === TARGET + ".tsx") continue;
  let source = fs.readFileSync(file, "utf8");
  const eol = source.includes("\r\n") ? "\r\n" : "\n";
  const match = source.match(/import \{([^}]*)\} from "react-native";\r?\n/);
  if (!match) continue;
  const names = match[1].split(",").map((part) => part.trim()).filter(Boolean);
  if (!names.includes("Text")) continue;
  const rest = names.filter((name) => name !== "Text");
  source = source.replace(match[0], rest.length ? `import { ${rest.join(", ")} } from "react-native";${eol}` : "");
  let relative = path.relative(path.dirname(file), TARGET).split(path.sep).join("/");
  if (!relative.startsWith(".")) relative = `./${relative}`;
  const importLine = `import { Text } from "${relative}";`;
  const lines = source.split(eol);
  // Keep it with the other local imports: before the first relative import, or after the last import.
  const firstLocal = lines.findIndex((line) => /^import .* from "\.\.?\//.test(line));
  if (firstLocal >= 0) lines.splice(firstLocal, 0, importLine);
  else {
    const lastImport = lines.reduce((last, line, index) => (line.startsWith("import ") ? index : last), -1);
    lines.splice(lastImport + 1, 0, importLine);
  }
  fs.writeFileSync(file, lines.join(eol));
  console.log("updated", path.relative(ROOT, file));
}
```
Expected: it prints 37 "updated" lines.

- [ ] **Step 4: Inter in text inputs**

In each of `src/components/ui/SearchBar.tsx`, `src/components/tasks/TaskForm.tsx` and `src/components/projects/ProjectForm.tsx`:
- add `import { useFontStyle } from "../../theme/fonts";` (in `SearchBar.tsx` the path is also `../../theme/fonts`);
- inside the component, add `const fontStyle = useFontStyle();` next to the other hooks;
- add `style={fontStyle}` to every `<TextInput` (SearchBar: 1, TaskForm: 2 — title and description, ProjectForm: 1).

- [ ] **Step 5: Weights from Inter only, and 1rem = 16px**

In `tailwind.config.js`, add above `plugins: []`:
```js
  // Weight comes from the app Text component, which picks the matching Inter
  // file (§19); Tailwind's fontWeight would make Android synthesize bold.
  corePlugins: { fontWeight: false },
```

Replace the export line of `metro.config.js` with:
```js
// 1rem = 16px, so text is 16/14/12px and `h-11` is a true 44pt target (§19, §32).
module.exports = withNativeWind(config, { input: "./global.css", inlineRem: 16 });
```

- [ ] **Step 6: Run the tests**

Run: `npx jest src/__tests__/codebaseRules`
Expected: PASS, 1 test.

Run: `npx tsc --noEmit`
Expected: no errors.

Run: `npm test -- --watchAll=false`
Expected: PASS — every suite green.

- [ ] **Step 7: Commit**

```bash
git add -A app src tailwind.config.js metro.config.js
git commit -m "feat: render all text in Inter and size the app on 1rem = 16px"
```

---

### Task 5: `Touchable`

**Files:**
- Create: `src/components/ui/Touchable.tsx`
- Test: `src/components/ui/Touchable.test.tsx`

**Interfaces:**
- Produces: `TouchableProps` (`PressableProps` minus `style`/`children`, plus required `accessibilityRole: AccessibilityRole`, `accessibilityLabel: string`, `children?: ReactNode`, `className?: string`, `style?: StyleProp<ViewStyle>`, `compact?: boolean`); `Touchable(props)`. Task 6 migrates every pressable onto it.

- [ ] **Step 1: Write the failing test**

Create `src/components/ui/Touchable.test.tsx`:
```tsx
import { StyleSheet, Text } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Touchable } from "./Touchable";

function flat() {
  return StyleSheet.flatten(screen.getByTestId("touch").props.style);
}

async function renderTouchable(extra: Partial<Parameters<typeof Touchable>[0]> = {}) {
  const onPress = jest.fn();
  await render(
    <Touchable accessibilityRole="button" accessibilityLabel="Save" onPress={onPress} testID="touch" {...extra}>
      <Text>Save</Text>
    </Touchable>
  );
  return onPress;
}

describe("Touchable", () => {
  it("is at least 44×44pt, keeps its role and label, and reports presses", async () => {
    const onPress = await renderTouchable();
    expect(flat()).toMatchObject({ minWidth: 44, minHeight: 44 });
    await fireEvent.press(screen.getByRole("button", { name: "Save" }));
    expect(onPress).toHaveBeenCalled();
  });

  it("lets dense grids opt out of the minimum size", async () => {
    await renderTouchable({ compact: true });
    expect(flat().minHeight).toBeUndefined();
    expect(flat().minWidth).toBeUndefined();
  });

  it("dims while pressed and recovers on release", async () => {
    await renderTouchable();
    await fireEvent(screen.getByTestId("touch"), "pressIn");
    expect(flat().opacity).toBe(0.7);
    await fireEvent(screen.getByTestId("touch"), "pressOut");
    expect(flat().opacity).toBeUndefined();
  });

  it("draws an accent outline while a keyboard has focus on it", async () => {
    await renderTouchable();
    await fireEvent(screen.getByTestId("touch"), "focus");
    expect(flat()).toMatchObject({ outlineWidth: 2, outlineColor: "#2563EB" });
    await fireEvent(screen.getByTestId("touch"), "blur");
    expect(flat().outlineWidth).toBeUndefined();
  });

  it("keeps styles passed in", async () => {
    await renderTouchable({ style: { backgroundColor: "#FFFFFF" } });
    expect(flat().backgroundColor).toBe("#FFFFFF");
  });

  it("still calls the handlers it is given for press and focus events", async () => {
    const onPressIn = jest.fn();
    const onFocus = jest.fn();
    await renderTouchable({ onPressIn, onFocus });
    await fireEvent(screen.getByTestId("touch"), "pressIn");
    await fireEvent(screen.getByTestId("touch"), "focus");
    expect(onPressIn).toHaveBeenCalled();
    expect(onFocus).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/components/ui/Touchable`
Expected: FAIL with "Cannot find module './Touchable'"

- [ ] **Step 3: Write the implementation**

Create `src/components/ui/Touchable.tsx`:
```tsx
import { useState, type ReactNode } from "react";
import { Pressable, type AccessibilityRole, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import { useColorScheme } from "nativewind";
import { colors } from "../../theme/colors";

export interface TouchableProps
  extends Omit<PressableProps, "style" | "children" | "accessibilityRole" | "accessibilityLabel"> {
  // Required, so no control can ship without a role and a label (§32).
  accessibilityRole: AccessibilityRole;
  accessibilityLabel: string;
  children?: ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
  // Dense data grids opt out of the 44pt minimum (the documented §32 exception).
  compact?: boolean;
}

const MIN_TARGET: ViewStyle = { minWidth: 44, minHeight: 44 };
const PRESSED: ViewStyle = { opacity: 0.7 };

// The app's only pressable (enforced by src/__tests__/codebaseRules.test.ts):
// a 44pt minimum, press feedback (§15) and a visible keyboard focus ring (§32).
export function Touchable({
  compact = false,
  style,
  disabled,
  onPressIn,
  onPressOut,
  onFocus,
  onBlur,
  ...rest
}: TouchableProps) {
  const [pressed, setPressed] = useState(false);
  const [focused, setFocused] = useState(false);
  const { colorScheme } = useColorScheme();
  const accent = colorScheme === "dark" ? colors.dark.accent : colors.light.accent;

  return (
    <Pressable
      {...rest}
      disabled={disabled}
      onPressIn={(event) => {
        setPressed(true);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        setPressed(false);
        onPressOut?.(event);
      }}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      style={[
        compact ? null : MIN_TARGET,
        style,
        pressed && !disabled ? PRESSED : null,
        focused ? { outlineWidth: 2, outlineStyle: "solid", outlineColor: accent, outlineOffset: 2 } : null,
      ]}
    />
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/components/ui/Touchable`
Expected: PASS, 6 tests.

- [ ] **Step 5: Commit**

```bash
git add src/components/ui/Touchable.tsx src/components/ui/Touchable.test.tsx
git commit -m "feat: add Touchable with 44pt targets, press feedback and focus ring"
```

---

### Task 6: Every Pressable Through `Touchable`

**Files:**
- Modify: `src/__tests__/codebaseRules.test.ts` (second rule)
- Modify: every non-test `.tsx` that imports `Pressable` from `react-native` (25 files, by script), then `src/components/stats/ContributionGrid.tsx` and `src/components/stats/MonthCalendar.tsx` by hand

**Interfaces:**
- Consumes: `Touchable` (Task 5).
- Produces: no file outside `Touchable.tsx` imports `Pressable` from `react-native`.

- [ ] **Step 1: Write the failing test**

Append inside `describe("codebase rules", …)` in `src/__tests__/codebaseRules.test.ts`:
```ts
  it("uses Touchable for every pressable control (§32)", () => {
    expect(filesImporting("Pressable", join("components", "ui", "Touchable.tsx"))).toEqual([]);
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/__tests__/codebaseRules`
Expected: FAIL — the new rule lists the 25 files that import `Pressable`.

- [ ] **Step 3: Move every Pressable (one-off script, not committed)**

Save as `use-touchable.js` in the workspace scratch folder and run it from the repo root:
```js
const fs = require("fs");
const path = require("path");

const ROOT = process.cwd();
const TARGET = path.join(ROOT, "src", "components", "ui", "Touchable");

function walk(dir) {
  return fs.readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) return name === "__tests__" || name === "__mocks__" ? [] : walk(full);
    return /\.tsx$/.test(name) && !/\.test\.tsx$/.test(name) ? [full] : [];
  });
}

for (const file of [...walk(path.join(ROOT, "app")), ...walk(path.join(ROOT, "src"))]) {
  if (path.resolve(file) === TARGET + ".tsx") continue;
  let source = fs.readFileSync(file, "utf8");
  const eol = source.includes("\r\n") ? "\r\n" : "\n";
  const match = source.match(/import \{([^}]*)\} from "react-native";\r?\n/);
  if (!match) continue;
  const names = match[1].split(",").map((part) => part.trim()).filter(Boolean);
  if (!names.includes("Pressable")) continue;
  const rest = names.filter((name) => name !== "Pressable");
  source = source.replace(match[0], rest.length ? `import { ${rest.join(", ")} } from "react-native";${eol}` : "");
  source = source.replace(/<Pressable\b/g, "<Touchable").replace(/<\/Pressable>/g, "</Touchable>");
  let relative = path.relative(path.dirname(file), TARGET).split(path.sep).join("/");
  if (!relative.startsWith(".")) relative = `./${relative}`;
  const importLine = `import { Touchable } from "${relative}";`;
  const lines = source.split(eol);
  const firstLocal = lines.findIndex((line) => /^import .* from "\.\.?\//.test(line));
  if (firstLocal >= 0) lines.splice(firstLocal, 0, importLine);
  else {
    const lastImport = lines.reduce((last, line, index) => (line.startsWith("import ") ? index : last), -1);
    lines.splice(lastImport + 1, 0, importLine);
  }
  fs.writeFileSync(file, lines.join(eol));
  console.log("updated", path.relative(ROOT, file));
}
```
Expected: 25 "updated" lines.

- [ ] **Step 4: Mark the dense grids as compact**

- In `src/components/stats/ContributionGrid.tsx`, add `compact` to the `<Touchable` in `GridSquare` (the grid squares are the documented exception).
- In `src/components/stats/MonthCalendar.tsx`, add `compact` to the day-cell `<Touchable` (its `min-h-11` class still gives 44pt height; the width follows the screen so seven days fit on small phones).

- [ ] **Step 5: Run the tests**

Run: `npx jest src/__tests__/codebaseRules`
Expected: PASS, 2 tests.

Run: `npx tsc --noEmit`
Expected: no errors (every control already has a role and a label; fix any the compiler reports by adding the missing prop).

Run: `npm test -- --watchAll=false`
Expected: PASS — every suite green.

- [ ] **Step 6: Commit**

```bash
git add -A app src
git commit -m "feat: route every pressable control through Touchable"
```

---

### Task 7: Contrast — Grid Shades, Future Days, Check Marks

**Files:**
- Create: `src/test-utils/contrast.ts`
- Modify: `src/theme/colors.ts`, `src/theme/colors.test.ts`
- Modify: `src/theme/projectCatalog.ts`, `src/theme/projectCatalog.test.ts`
- Modify: `src/components/projects/ColorPicker.tsx`, `src/components/projects/ColorPicker.test.tsx`
- Modify: `src/components/stats/MonthCalendar.tsx`, `src/components/stats/MonthCalendar.test.tsx`

**Interfaces:**
- Produces: `contributionColors[scheme]` gains `futureText: string`; `ProjectColorOption` gains `checkColor: string`; `contrastRatio(a, b)` / `luminance(hex)` test utilities.

- [ ] **Step 1: Write the failing tests**

Create `src/test-utils/contrast.ts`:
```ts
// WCAG relative luminance and contrast ratio, for tests that pin colors (§32).
function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

export function contrastRatio(a: string, b: string): number {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (lighter + 0.05) / (darker + 0.05);
}
```

Append to `src/theme/colors.test.ts` (add `contributionColors` to the import from `./colors` and `import { contrastRatio } from "../test-utils/contrast";`):
```ts
describe("contribution shades", () => {
  it.each(["light", "dark"] as const)("step clearly away from 'none' and keep every day number readable (%s)", (scheme) => {
    const { cells, text, futureText } = contributionColors[scheme];
    expect(contrastRatio(cells[0], cells[1])).toBeGreaterThanOrEqual(1.2);
    cells.forEach((cell, level) => expect(contrastRatio(cell, text[level])).toBeGreaterThanOrEqual(4.5));
    expect(contrastRatio(cells[0], futureText)).toBeGreaterThanOrEqual(4.5);
  });
});
```

In `src/theme/projectCatalog.test.ts`, change the colors test's first assertion to compare names and hexes only — replace `expect(PROJECT_COLORS).toEqual([` with `expect(PROJECT_COLORS.map(({ name, hex }) => ({ name, hex }))).toEqual([` — add `import { contrastRatio } from "../test-utils/contrast";`, and append inside the `describe`:
```ts
  it("gives every color a check mark that stands out on it (≥3:1)", () => {
    for (const color of PROJECT_COLORS) {
      expect(contrastRatio(color.hex, color.checkColor)).toBeGreaterThanOrEqual(3);
    }
  });
```

Append to `src/components/projects/ColorPicker.test.tsx` (inside the `describe`):
```tsx
  it("draws the check mark in a color that shows on the chosen swatch", async () => {
    await render(<ColorPicker value="#F59E0B" onChange={jest.fn()} />);
    expect(screen.getByTestId("color-option-amber-check", { includeHiddenElements: true }).props.stroke).toBe("#18181B");
  });
```

Append to `src/components/stats/MonthCalendar.test.tsx` (inside the `describe`):
```tsx
  it("shows days still to come in a readable grey instead of fading them", async () => {
    const midMonth = buildMonthCalendar(new Map(), new Date(2026, 8, 15, 14, 0));
    await render(<MonthCalendar weeks={midMonth} selectedKey={null} onSelect={jest.fn()} />);
    expect(StyleSheet.flatten(screen.getByText("16").props.style).color).toBe(contributionColors.light.futureText);
    expect(screen.getByTestId("month-day-2026-09-16").props.className).not.toContain("opacity-50");
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/theme src/components/projects/ColorPicker src/components/stats/MonthCalendar`
Expected: FAIL — the shade test (no `futureText`; level 1 too close to level 0), the check-mark test (`checkColor` undefined), the ColorPicker stroke (`#FFFFFF`), and the calendar future-day color.

- [ ] **Step 3: New shades**

Replace the `contributionColors` block in `src/theme/colors.ts`:
```ts
// Contribution grid shades (§7.2), indexed by intensity level 0–4, the day-number
// color readable (≥4.5:1) on each shade, and the grey for days still to come.
export const contributionColors: Record<
  ThemeMode,
  { cells: readonly string[]; text: readonly string[]; futureText: string }
> = {
  light: {
    cells: ["#EEF0F3", "#BFDBFE", "#60A5FA", "#2563EB", "#1E40AF"],
    text: ["#18181B", "#18181B", "#18181B", "#FFFFFF", "#FFFFFF"],
    futureText: "#52525B",
  },
  dark: {
    cells: ["#27272A", "#1E3A8A", "#1D4ED8", "#3B82F6", "#93C5FD"],
    text: ["#FAFAFA", "#FAFAFA", "#FAFAFA", "#18181B", "#18181B"],
    futureText: "#A1A1AA",
  },
};
```

- [ ] **Step 4: Check-mark colors**

In `src/theme/projectCatalog.ts`, add `checkColor: string;` to `ProjectColorOption` (with the comment `// the check mark drawn on the swatch — dark on light colors (≥3:1)`) and give each entry its check color:
```ts
export const PROJECT_COLORS: ProjectColorOption[] = [
  { name: "Green", hex: projectColors.personal, checkColor: "#18181B" },
  { name: "Blue", hex: projectColors.coding, checkColor: "#FFFFFF" },
  { name: "Purple", hex: projectColors.kuliah, checkColor: "#FFFFFF" },
  { name: "Orange", hex: projectColors.kerja, checkColor: "#18181B" },
  { name: "Teal", hex: "#14B8A6", checkColor: "#18181B" },
  { name: "Cyan", hex: "#06B6D4", checkColor: "#18181B" },
  { name: "Indigo", hex: "#6366F1", checkColor: "#FFFFFF" },
  { name: "Pink", hex: "#EC4899", checkColor: "#FFFFFF" },
  { name: "Amber", hex: "#F59E0B", checkColor: "#18181B" },
  { name: "Slate", hex: "#64748B", checkColor: "#FFFFFF" },
];
```

In `src/components/projects/ColorPicker.tsx`, change `{PROJECT_COLORS.map(({ name, hex }) => {` to `{PROJECT_COLORS.map(({ name, hex, checkColor }) => {` and the check icon's `color="#FFFFFF"` to `color={checkColor}`.

- [ ] **Step 5: Readable future days**

In `src/components/stats/MonthCalendar.tsx`:
- change the number's `style={{ color: shades.text[cell.level] }}` to `style={{ color: cell.isFuture ? shades.futureText : shades.text[cell.level] }}`;
- remove ` opacity-50` from the future-day cell's `className`.

- [ ] **Step 6: Run tests to verify they pass**

Run: `npx jest src/theme src/components/projects/ColorPicker src/components/stats`
Expected: PASS — colors 6, projectCatalog 5, ColorPicker 4, MonthCalendar 3, other stats suites unchanged.

- [ ] **Step 7: Commit**

```bash
git add src/test-utils/contrast.ts src/theme src/components/projects/ColorPicker.tsx src/components/projects/ColorPicker.test.tsx src/components/stats/MonthCalendar.tsx src/components/stats/MonthCalendar.test.tsx
git commit -m "fix: stronger grid shades, readable future days and visible check marks"
```

---

### Task 8: Screen-Reader and Copy Fixes

**Files:**
- Modify: `app/(tabs)/index.tsx`, `app/(tabs)/tasks.tsx`, `app/(tabs)/settings.tsx`, `app/(tabs)/stats.tsx`, `src/components/layout/ModalHeader.tsx` (header roles)
- Modify: `src/components/stats/ContributionGrid.tsx` (hide decorative labels)
- Modify: `src/components/tasks/TaskFilterBar.tsx` (Clear label)
- Modify: `src/components/tasks/TaskItem.tsx` (completed date)
- Modify: `src/components/tasks/TaskForm.tsx`, `src/components/projects/ProjectForm.tsx` (Return submits)
- Modify tests: `src/__tests__/routes/today-tab.test.tsx`, `tasks-tab.test.tsx`, `settings.test.tsx`, `stats-tab.test.tsx`, `quick-add.test.tsx`, `src/components/stats/ContributionGrid.test.tsx`, `src/components/stats/InsightsPanel.test.tsx`, `src/components/tasks/TaskFilterBar.test.tsx`, `src/components/tasks/TaskItem.test.tsx`, `src/components/tasks/TaskForm.test.tsx`, `src/components/projects/ProjectForm.test.tsx`

**Interfaces:**
- Consumes: `completionDate` (existing), `formatMonthDay`, `toDateKey`, `toTimeKey` (existing).
- Produces: screen/modal titles are headers; grid labels hidden from screen readers; the copy rules in Global Constraints.

- [ ] **Step 1: Write the failing tests**

Add one test to each route file, inside its `describe`:
- `today-tab.test.tsx`:
```tsx
  it("marks the greeting as the screen's header", async () => {
    await renderWithProviders(<TodayScreen />);
    expect(await screen.findByRole("header", { name: /^Good (morning|afternoon|evening)\.$/ })).toBeTruthy();
  });
```
- `tasks-tab.test.tsx`: `it("marks the title as the screen's header", async () => { await renderWithProviders(<TasksScreen />); expect(await screen.findByRole("header", { name: "Tasks" })).toBeTruthy(); });`
- `settings.test.tsx`: `it("marks the title as the screen's header", async () => { await renderSettings(); expect(await screen.findByRole("header", { name: "Settings" })).toBeTruthy(); });`
- `stats-tab.test.tsx`: `it("marks the title as the screen's header", async () => { await renderWithProviders(<StatsScreen />); expect(await screen.findByRole("header", { name: "Productivity" })).toBeTruthy(); });`
- `quick-add.test.tsx`: `it("marks the modal title as a header", async () => { await renderWithProviders(<QuickAddScreen />); expect(await screen.findByRole("header", { name: "Add Task" })).toBeTruthy(); });`

In `src/components/stats/ContributionGrid.test.tsx`, replace the test `it("shows month labels above a year grid", …)` with:
```tsx
  it("shows month and weekday labels, hidden from screen readers since each square names its date", async () => {
    const weeks = buildYearWeeks(counts, 2026, now);
    await render(
      <ContributionGrid weeks={weeks} selectedKey={null} onSelect={jest.fn()} monthLabels={monthLabelsForWeeks(weeks)} testID="grid" />
    );
    expect(screen.getByText("Jan", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText("Dec", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByText("Jan")).toBeNull();
    expect(screen.queryByText("M")).toBeNull();
  });
```
In `src/components/stats/InsightsPanel.test.tsx`, change `expect(screen.getByText("Jan")).toBeTruthy();` to `expect(screen.getByText("Jan", { includeHiddenElements: true })).toBeTruthy();`.

Append to `src/components/tasks/TaskFilterBar.test.tsx` (inside the `describe`):
```tsx
  it("names the chip-row Clear apart from the empty state's Clear filters", async () => {
    await renderBar({ priorities: ["high"] });
    expect(screen.getByTestId("filter-clear").props.accessibilityLabel).toBe("Clear priority, project and deadline filters");
  });
```

In `src/components/tasks/TaskItem.test.tsx`, in the test `it("shows when a completed task was finished instead of its priority", …)` add `now={new Date(2026, 8, 28, 18, 0)}` to the `<TaskItem` (it keeps expecting "Completed · 09:20"), and append:
```tsx
  it("shows the date instead of the time for a task finished on an earlier day", async () => {
    const completedAt = new Date(2026, 8, 28, 9, 20).toISOString();
    await render(
      <TaskItem
        task={buildTask({ completed: true, completedAt })}
        project={project}
        onToggle={jest.fn()}
        onPress={jest.fn()}
        now={new Date(2026, 8, 30, 10, 0)}
      />
    );
    expect(screen.getByText("Completed · Sep 28")).toBeTruthy();
    expect(screen.getByTestId("task-open-t1").props.accessibilityLabel).toContain("Completed · Sep 28");
  });
```

Append to `src/components/tasks/TaskForm.test.tsx`:
```tsx
  it("saves when Return is pressed in the title", async () => {
    const onSubmit = await renderForm();
    await typeTitle("Buy milk");
    await fireEvent(screen.getByTestId("task-title-input"), "submitEditing");
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ title: "Buy milk" }));
  });
```
Append to `src/components/projects/ProjectForm.test.tsx`:
```tsx
  it("saves when Return is pressed in the name", async () => {
    const onSubmit = await renderNew();
    await typeName("Groceries");
    await fireEvent(screen.getByTestId("project-name-input"), "submitEditing");
    expect(onSubmit).toHaveBeenCalledWith({ name: "Groceries", icon: "Folder", color: "#14B8A6" });
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/__tests__/routes src/components/stats/ContributionGrid.test src/components/stats/InsightsPanel src/components/tasks src/components/projects/ProjectForm`
Expected: FAIL — no header roles, labels still readable, the Clear label, "Completed · 09:20" instead of the date, and Return does nothing.

- [ ] **Step 3: Headers**

Add `accessibilityRole="header"` to: the greeting `<Text` in `app/(tabs)/index.tsx`; the "Tasks" title in `app/(tabs)/tasks.tsx`; the "Settings" title in `app/(tabs)/settings.tsx`; the "Productivity" title in `app/(tabs)/stats.tsx`; the title `<Text` in `src/components/layout/ModalHeader.tsx`.

- [ ] **Step 4: Hide decorative grid labels**

In `src/components/stats/ContributionGrid.tsx`, add these two props to the month-label container `<View` and to the row-label container `<View`:
```tsx
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
```

- [ ] **Step 5: Distinct Clear label**

In `src/components/tasks/TaskFilterBar.tsx`, change the chip-row Clear's `accessibilityLabel="Clear filters"` to `accessibilityLabel="Clear priority, project and deadline filters"`.

- [ ] **Step 6: Completed date**

In `src/components/tasks/TaskItem.tsx`:
- change the dateHelpers import to `import { formatMonthDay, getDueLabel, toDateKey, toTimeKey } from "../../utils/dateHelpers";` and add `import { completionDate } from "../../utils/contributionHelpers";`
- replace the `completedText` line with:
```tsx
  const doneAt = completionDate(task);
  // Same day: the time. An earlier day: its date, so old tasks don't look finished today (§32).
  const completedText = doneAt
    ? `Completed · ${
        toDateKey(doneAt) === toDateKey(now ?? new Date()) ? toTimeKey(doneAt) : formatMonthDay(toDateKey(doneAt))
      }`
    : "Completed";
```

- [ ] **Step 7: Return submits**

Add `onSubmitEditing={handleSubmit}` to the title `<TextInput` in `src/components/tasks/TaskForm.tsx` and to the name `<TextInput` in `src/components/projects/ProjectForm.tsx`.

- [ ] **Step 8: Run tests to verify they pass**

Run: `npx jest src/__tests__/routes src/components/stats src/components/tasks src/components/projects`
Expected: PASS — today-tab 8, tasks-tab 13, settings 5, stats-tab 5, quick-add 5, ContributionGrid 6, InsightsPanel 5, TaskFilterBar 13, TaskItem 10, TaskForm 14, ProjectForm 10.

- [ ] **Step 9: Commit**

```bash
git add -A app src
git commit -m "fix: header roles, hidden grid labels, clearer labels and Return to save"
```

---

### Task 9: Grids That Fit Small Screens

**Files:**
- Modify: `src/utils/contributionHelpers.ts` (append `fitCellSize`), `src/utils/contributionHelpers.grids.test.ts`
- Modify: `src/components/stats/ContributionGrid.tsx`, `src/components/stats/ContributionGrid.test.tsx`
- Modify: `src/components/stats/OverviewPanel.tsx`, `src/components/stats/InsightsPanel.tsx`, `src/components/stats/InsightsPanel.test.tsx`

**Interfaces:**
- Produces: `fitCellSize(availableWidth, weekCount, gap, leadingInset, min = 10, max = 14): number`; `ContributionGrid` gains `fit?: boolean` (measure itself and size squares to fit) and `rowLabels?: boolean` (default `true`); `ContributionRowLabels({ cellSize?, topInset?, testID })`; `MONTH_LABEL_HEIGHT = 16`. The year grid keeps its weekday labels outside the horizontal scroll (`year-scroll`, `year-grid-row-labels`).

- [ ] **Step 1: Write the failing tests**

Append to `src/utils/contributionHelpers.grids.test.ts` (add `fitCellSize` to the import):
```ts
describe("fitCellSize", () => {
  it("shrinks squares to fit the width, between 10 and 14pt", () => {
    expect(fitCellSize(286, 16, 3, 20)).toBe(13);
    expect(fitCellSize(400, 16, 3, 20)).toBe(14);
    expect(fitCellSize(200, 16, 3, 20)).toBe(10);
    expect(fitCellSize(0, 16, 3, 20)).toBe(10);
  });
});
```

Append to `src/components/stats/ContributionGrid.test.tsx` (inside `describe("ContributionGrid", …)`):
```tsx
  it("shrinks its squares to fit a narrow card when asked to fit", async () => {
    await render(<ContributionGrid weeks={buildRecentWeeks(counts, now)} selectedKey={null} onSelect={jest.fn()} fit testID="grid" />);
    await fireEvent(screen.getByTestId("grid"), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 250, height: 120 } } });
    expect(StyleSheet.flatten(screen.getByTestId("grid-2026-09-28").props.style).width).toBe(11);
  });
```

Append to `src/components/stats/InsightsPanel.test.tsx` (inside the `describe`):
```tsx
  it("keeps the weekday labels in place while the year scrolls", async () => {
    await render(<Harness />);
    await fireEvent.press(screen.getByTestId("insights-period-year"));
    expect(screen.getByTestId("year-grid-row-labels", { includeHiddenElements: true })).toBeTruthy();
    expect(
      within(screen.getByTestId("year-scroll")).queryByTestId("year-grid-row-labels", { includeHiddenElements: true })
    ).toBeNull();
  });
```
(add `within` to the RNTL import).

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/utils/contributionHelpers.grids src/components/stats/ContributionGrid.test src/components/stats/InsightsPanel`
Expected: FAIL — `fitCellSize` is not a function; the square stays 14 wide; `year-scroll` doesn't exist.

- [ ] **Step 3: `fitCellSize`**

Append to `src/utils/contributionHelpers.ts`:
```ts
// The largest square size (clamped) at which `weekCount` columns, their gaps and
// the weekday-label column fit in `availableWidth` (§22).
export function fitCellSize(
  availableWidth: number,
  weekCount: number,
  gap: number,
  leadingInset: number,
  min = 10,
  max = 14
): number {
  const size = Math.floor((availableWidth - leadingInset - (weekCount - 1) * gap) / weekCount);
  return Math.max(min, Math.min(max, size));
}
```

- [ ] **Step 4: Fitting grid and separable row labels**

In `src/components/stats/ContributionGrid.tsx`:
- change the React import to `import { memo, useState } from "react";` and the helpers import to `import { describeDay, fitCellSize, type GridWeek } from "../../utils/contributionHelpers";`
- add `export const MONTH_LABEL_HEIGHT = 16;` below `GRID_LEADING_INSET`
- add the exported row-label component below the constants:
```tsx
export function ContributionRowLabels({
  cellSize = CELL_SIZE,
  topInset = 0,
  testID,
}: {
  cellSize?: number;
  topInset?: number;
  testID: string;
}) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: ROW_LABEL_WIDTH, marginRight: ROW_LABEL_GAP, marginTop: topInset, gap: CELL_GAP }}
      testID={testID}
    >
      {ROW_LABELS.map((label, index) => (
        <Text
          key={index}
          className="text-[10px] text-text-secondary dark:text-text-secondary-dark"
          style={{ height: cellSize, lineHeight: cellSize }}
        >
          {label}
        </Text>
      ))}
    </View>
  );
}
```
- add `fit?: boolean;` and `rowLabels?: boolean;` to `ContributionGridProps`, destructure `fit = false, rowLabels = true`, and add inside the component:
```tsx
  const [cellSize, setCellSize] = useState(CELL_SIZE);
  const leadingInset = rowLabels ? GRID_LEADING_INSET : 0;
```
- on the root `<View testID={testID}>` add `onLayout={fit ? (event) => setCellSize(fitCellSize(event.nativeEvent.layout.width, weeks.length, CELL_GAP, leadingInset)) : undefined}`
- in the month-label container use `style={{ marginLeft: leadingInset, height: MONTH_LABEL_HEIGHT, width: weeks.length * (cellSize + CELL_GAP) }}` (drop its `className="h-4"`), and position each label with `left: weekIndex * (cellSize + CELL_GAP)`
- replace the inline row-label `<View …>…</View>` with `{rowLabels ? <ContributionRowLabels cellSize={cellSize} testID={`${testID}-row-labels`} /> : null}`
- pass `cellSize={cellSize}` to `GridSquare` (add `cellSize: number` to `GridSquareProps` and use it for `width`/`height` instead of `CELL_SIZE`), and size the empty placeholder `View` with `cellSize`.

In `src/components/stats/OverviewPanel.tsx`, add `fit` to the `<ContributionGrid`.

In `src/components/stats/InsightsPanel.tsx` `YearSection`:
- import `ContributionRowLabels` and `MONTH_LABEL_HEIGHT` from `./ContributionGrid` (drop `GRID_LEADING_INSET`)
- wrap the ScrollView: `<View className="flex-row"><ContributionRowLabels topInset={MONTH_LABEL_HEIGHT} testID="year-grid-row-labels" />` … `</View>`
- give the `ScrollView` `testID="year-scroll"`, pass `rowLabels={false}` to its `ContributionGrid`
- call `yearScrollOffset(weeks, GRID_COLUMN_PITCH, viewportWidth)` (the labels are no longer inside the scroll, so no inset).

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx jest src/utils/contributionHelpers src/components/stats`
Expected: PASS — grids 12, ContributionGrid 7, InsightsPanel 6, others unchanged.

- [ ] **Step 6: Commit**

```bash
git add src/utils/contributionHelpers.ts src/utils/contributionHelpers.grids.test.ts src/components/stats
git commit -m "fix: fit the activity grid to small screens and pin the year grid's labels"
```

---

### Task 10: Toasts

**Files:**
- Modify: `src/theme/colors.ts` (add `danger`)
- Create: `src/context/ToastContext.tsx`, `src/hooks/useToast.ts`, `src/components/ui/ToastHost.tsx`
- Modify: `src/components/layout/TabletSidebar.tsx` (export `SIDEBAR_WIDTH`)
- Modify: `app/_layout.tsx`, `src/test-utils/renderWithProviders.tsx`
- Test: `src/components/ui/Toast.test.tsx`

**Interfaces:**
- Produces: `ToastOptions { message; kind?: "success" | "error"; action?: { label; onPress() }; sticky?: boolean }`; `TOAST_DURATION_MS = 2500`; `ToastProvider`; `useToast(): { toast; showToast(options): number; hideToast(id: number): void }`; `ToastHost()` (testIDs `toast-host`, `toast`, `toast-message`, `toast-action`); `colors[scheme].danger`. `renderWithProviders` now includes `ToastProvider` and `ToastHost`. Tasks 11–12 consume these.

- [ ] **Step 1: Write the failing test**

Create `src/components/ui/Toast.test.tsx`:
```tsx
import { AccessibilityInfo, Pressable, StyleSheet, Text, useWindowDimensions } from "react-native";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { TOAST_DURATION_MS, ToastProvider, type ToastOptions } from "../../context/ToastContext";
import { useToast } from "../../hooks/useToast";
import { SIDEBAR_WIDTH } from "../layout/TabletSidebar";
import { ToastHost } from "./ToastHost";

jest.mock("react-native/Libraries/Utilities/useWindowDimensions");
const mockedUseWindowDimensions = useWindowDimensions as jest.Mock;

function Trigger({ options, testID }: { options: ToastOptions; testID: string }) {
  const { showToast } = useToast();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={testID} onPress={() => showToast(options)} testID={testID}>
      <Text>{testID}</Text>
    </Pressable>
  );
}

async function renderToasts(...triggers: { options: ToastOptions; testID: string }[]) {
  await render(
    <ToastProvider>
      {triggers.map((trigger) => (
        <Trigger key={trigger.testID} {...trigger} />
      ))}
      <ToastHost />
    </ToastProvider>
  );
}

describe("toasts", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
  });
  afterEach(() => jest.useRealTimers());

  it("shows a message and hides it after about 2.5 seconds", async () => {
    await renderToasts({ options: { message: "Task created" }, testID: "show" });
    await fireEvent.press(screen.getByTestId("show"));
    expect(screen.getByText("Task created")).toBeTruthy();

    await act(async () => jest.advanceTimersByTime(TOAST_DURATION_MS - 1));
    expect(screen.getByText("Task created")).toBeTruthy();
    await act(async () => jest.advanceTimersByTime(1));
    expect(screen.queryByText("Task created")).toBeNull();
  });

  it("shows one at a time, the newest replacing the current one", async () => {
    await renderToasts(
      { options: { message: "Task created" }, testID: "first" },
      { options: { message: "Task deleted" }, testID: "second" }
    );
    await fireEvent.press(screen.getByTestId("first"));
    await fireEvent.press(screen.getByTestId("second"));
    expect(screen.queryByText("Task created")).toBeNull();
    expect(screen.getByText("Task deleted")).toBeTruthy();
  });

  it("hides when tapped", async () => {
    await renderToasts({ options: { message: "Task updated" }, testID: "show" });
    await fireEvent.press(screen.getByTestId("show"));
    await fireEvent.press(screen.getByTestId("toast-message"));
    expect(screen.queryByText("Task updated")).toBeNull();
  });

  it("keeps a sticky error until its action is used, then runs the action and hides", async () => {
    const onRetry = jest.fn();
    await renderToasts({
      options: { message: "Couldn't save your tasks.", kind: "error", sticky: true, action: { label: "Try again", onPress: onRetry } },
      testID: "show",
    });
    await fireEvent.press(screen.getByTestId("show"));
    await act(async () => jest.advanceTimersByTime(10_000));
    expect(screen.getByText("Couldn't save your tasks.")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("toast-action"));

    expect(onRetry).toHaveBeenCalled();
    expect(screen.queryByText("Couldn't save your tasks.")).toBeNull();
  });

  it("announces the message to screen readers", async () => {
    const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
    await renderToasts({ options: { message: "Task completed" }, testID: "show" });
    await fireEvent.press(screen.getByTestId("show"));
    expect(announce).toHaveBeenCalledWith("Task completed");
    announce.mockRestore();
  });

  it("sits above the phone tab bar", async () => {
    await renderToasts({ options: { message: "Task created" }, testID: "show" });
    await fireEvent.press(screen.getByTestId("show"));
    expect(StyleSheet.flatten(screen.getByTestId("toast-host").props.style).paddingBottom).toBe(72);
  });

  it("centres in the content area beside the tablet sidebar", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 1024, height: 768 });
    await renderToasts({ options: { message: "Task created" }, testID: "show" });
    await fireEvent.press(screen.getByTestId("show"));
    expect(StyleSheet.flatten(screen.getByTestId("toast-host").props.style)).toMatchObject({
      paddingLeft: SIDEBAR_WIDTH + 16,
      paddingBottom: 24,
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/components/ui/Toast`
Expected: FAIL with "Cannot find module '../../context/ToastContext'"

- [ ] **Step 3: Write the implementation**

In `src/theme/colors.ts`, add `danger: "#DC2626",` to `colors.light` and `danger: "#F87171",` to `colors.dark` (after `accent`).

In `src/components/layout/TabletSidebar.tsx`, add `export const SIDEBAR_WIDTH = 256;` (comment: `// Fixed, so the toast can centre beside it (§31).`) and replace the root's `w-64` class with `width: SIDEBAR_WIDTH` in its `style` (next to `paddingTop`).

Create `src/context/ToastContext.tsx`:
```tsx
import { createContext, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo } from "react-native";

export type ToastKind = "success" | "error";

export interface ToastOptions {
  message: string;
  kind?: ToastKind;
  action?: { label: string; onPress: () => void };
  // Errors that need a decision stay until acted on (§30).
  sticky?: boolean;
}

export interface Toast extends ToastOptions {
  id: number;
}

export const TOAST_DURATION_MS = 2500;

export interface ToastContextValue {
  toast: Toast | null;
  showToast: (options: ToastOptions) => number;
  hideToast: (id: number) => void;
}

export const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const nextId = useRef(1);

  const showToast = useCallback((options: ToastOptions) => {
    const id = nextId.current++;
    // One at a time: a new toast replaces whatever is showing (§31).
    setToast({ kind: "success", ...options, id });
    AccessibilityInfo.announceForAccessibility(options.message);
    return id;
  }, []);

  // Only hides the toast it names, so a late timer or a watcher clearing its
  // own error never removes a newer toast.
  const hideToast = useCallback((id: number) => {
    setToast((current) => (current?.id === id ? null : current));
  }, []);

  useEffect(() => {
    if (!toast || toast.sticky) return;
    const timer = setTimeout(() => hideToast(toast.id), TOAST_DURATION_MS);
    return () => clearTimeout(timer);
  }, [toast, hideToast]);

  const value = useMemo(() => ({ toast, showToast, hideToast }), [toast, showToast, hideToast]);
  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}
```

Create `src/hooks/useToast.ts`:
```ts
import { useContext } from "react";
import { ToastContext, type ToastContextValue } from "../context/ToastContext";

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
```

Create `src/components/ui/ToastHost.tsx`:
```tsx
import { StyleSheet, View } from "react-native";
import Animated, { FadeInDown, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColorScheme } from "nativewind";
import { AlertCircle, Check } from "lucide-react-native";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { useToast } from "../../hooks/useToast";
import { colors } from "../../theme/colors";
import { SIDEBAR_WIDTH } from "../layout/TabletSidebar";
import { Text } from "./Text";
import { Touchable } from "./Touchable";

// Room kept free for the phone's bottom tab bar under the toast.
const PHONE_TAB_BAR_CLEARANCE = 72;

export function ToastHost() {
  const { toast, hideToast } = useToast();
  const insets = useSafeAreaInsets();
  const { isTablet } = useBreakpoint();
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;

  return (
    <View
      pointerEvents="box-none"
      style={[
        StyleSheet.absoluteFill,
        {
          justifyContent: "flex-end",
          alignItems: "center",
          // On tablets the toast centres in the content area, beside the sidebar (§31).
          paddingLeft: isTablet ? SIDEBAR_WIDTH + 16 : 16,
          paddingRight: 16,
          paddingBottom: insets.bottom + (isTablet ? 24 : PHONE_TAB_BAR_CLEARANCE),
        },
      ]}
      testID="toast-host"
    >
      {toast ? (
        <Animated.View
          key={toast.id}
          entering={FadeInDown.duration(200)}
          exiting={FadeOut.duration(150)}
          style={{ width: "100%", maxWidth: 420 }}
        >
          {/* Screen readers hear it through announceForAccessibility (ToastProvider), so no live region here. */}
          <View
            className="flex-row items-center gap-3 rounded-lg border border-border bg-surface pl-4 pr-2 dark:border-border-dark dark:bg-surface-dark"
            testID="toast"
          >
            {toast.kind === "error" ? (
              <AlertCircle size={16} color={palette.danger} />
            ) : (
              <Check size={16} color={palette.accent} />
            )}
            <Touchable
              accessibilityRole="button"
              accessibilityLabel={toast.message}
              accessibilityHint="Dismisses the message"
              onPress={() => hideToast(toast.id)}
              className="flex-1 justify-center"
              testID="toast-message"
            >
              <Text className="text-sm text-text-primary dark:text-text-primary-dark">{toast.message}</Text>
            </Touchable>
            {toast.action ? (
              <Touchable
                accessibilityRole="button"
                accessibilityLabel={toast.action.label}
                onPress={() => {
                  hideToast(toast.id);
                  toast.action?.onPress();
                }}
                className="justify-center px-2"
                testID="toast-action"
              >
                <Text className="text-sm font-semibold text-accent dark:text-accent-dark">{toast.action.label}</Text>
              </Touchable>
            ) : null}
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}
```

- [ ] **Step 4: Mount the host**

In `app/_layout.tsx`: import `ToastProvider` from `../src/context/ToastContext` and `ToastHost` from `../src/components/ui/ToastHost`; wrap the `<Stack …>…</Stack>` in `<ToastProvider>` and render `<ToastHost />` right after `</Stack>` inside it.

Replace `src/test-utils/renderWithProviders.tsx`:
```tsx
import type { ReactElement, ReactNode } from "react";
import { render } from "@testing-library/react-native";
import { ToastHost } from "../components/ui/ToastHost";
import { ProjectsProvider } from "../context/ProjectsContext";
import { TasksProvider } from "../context/TasksContext";
import { ToastProvider } from "../context/ToastContext";

function Providers({ children }: { children: ReactNode }) {
  return (
    <ProjectsProvider>
      <TasksProvider>
        <ToastProvider>
          {children}
          <ToastHost />
        </ToastProvider>
      </TasksProvider>
    </ProjectsProvider>
  );
}

// Rendered through `wrapper` so a test's `rerender(<Screen />)` keeps the same providers (and their state).
export function renderWithProviders(ui: ReactElement) {
  return render(ui, { wrapper: Providers });
}
```

- [ ] **Step 5: Run the tests**

Run: `npx jest src/components/ui/Toast`
Expected: PASS, 7 tests.

Run: `npm test -- --watchAll=false`
Expected: PASS — every route suite still green with the host mounted.

- [ ] **Step 6: Commit**

```bash
git add src/theme/colors.ts src/context/ToastContext.tsx src/hooks/useToast.ts src/components/ui/ToastHost.tsx src/components/ui/Toast.test.tsx app/_layout.tsx src/test-utils/renderWithProviders.tsx
git commit -m "feat: add toasts"
```

---

### Task 11: Task and Project Actions With Toasts

**Files:**
- Create: `src/hooks/useTaskActions.ts`, `src/hooks/useProjectActions.ts`
- Modify: `app/quick-add.tsx`, `app/task/[id].tsx`, `app/(tabs)/index.tsx`, `app/(tabs)/tasks.tsx`, `app/project/new.tsx`, `app/project/[id].tsx`
- Modify tests: `src/__tests__/routes/quick-add.test.tsx`, `task-detail.test.tsx`, `tasks-tab.test.tsx`, `new-project.test.tsx`, `edit-project.test.tsx`

**Interfaces:**
- Consumes: `useToast` (Task 10); store actions (existing).
- Produces: `useTaskActions(): { createTask(input): Task; saveTask(id, changes); removeTask(id); toggleTask(id) }`; `useProjectActions(): { createProject(input): Project; saveProject(id, changes); removeProject(id, moveTasksTo?: string) }`. Tasks 14 and 16 consume `useTaskActions`.

- [ ] **Step 1: Write the failing tests**

Add to the route files (inside each `describe`):
- `quick-add.test.tsx`:
```tsx
  it("confirms with a 'Task created' toast", async () => {
    await renderWithProviders(<QuickAddScreen />);
    await fireEvent.changeText(await screen.findByTestId("task-title-input"), "Buy milk");
    await fireEvent.press(screen.getByTestId("task-submit"));
    expect(screen.getByText("Task created")).toBeTruthy();
  });
```
- `task-detail.test.tsx`:
```tsx
  it("confirms saves and deletes with toasts", async () => {
    await openRoute("t1");
    await fireEvent.changeText(await screen.findByDisplayValue("Design dashboard"), "Design dashboard v2");
    await fireEvent.press(screen.getByTestId("task-submit"));
    expect(screen.getByText("Task updated")).toBeTruthy();
  });

  it("confirms a delete with a toast", async () => {
    await openRoute("t1");
    await fireEvent.press(await screen.findByTestId("task-delete"));
    await fireEvent.press(screen.getByTestId("confirm-dialog-confirm"));
    expect(screen.getByText("Task deleted")).toBeTruthy();
  });
```
- `tasks-tab.test.tsx`:
```tsx
  it("says 'Task completed' when a task is ticked, and nothing when it is unticked", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify(seededTasks()));
    await renderWithProviders(<TasksScreen />);
    await screen.findByText("Buy milk");

    await fireEvent.press(screen.getByTestId("task-checkbox-t4"));
    expect(screen.queryByText("Task completed")).toBeNull();

    await fireEvent.press(screen.getByTestId("task-checkbox-t2"));
    expect(screen.getByText("Task completed")).toBeTruthy();
  });
```
- `new-project.test.tsx`: extend the first test's end with `expect(screen.getByText("Project created")).toBeTruthy();` — as a new test:
```tsx
  it("confirms with a 'Project created' toast", async () => {
    await renderWithProviders(<NewProjectScreen />);
    await fireEvent.changeText(await screen.findByTestId("project-name-input"), "Groceries");
    await fireEvent.press(screen.getByTestId("project-submit"));
    expect(screen.getByText("Project created")).toBeTruthy();
  });
```
- `edit-project.test.tsx`:
```tsx
  it("confirms a rename and a delete with toasts", async () => {
    await openEditor("coding");
    await fireEvent.changeText(await screen.findByTestId("project-name-input"), "Code");
    await fireEvent.press(screen.getByTestId("project-submit"));
    expect(screen.getByText("Project updated")).toBeTruthy();
  });

  it("confirms a deleted project with a toast", async () => {
    await openEditor("kerja");
    await fireEvent.press(await screen.findByTestId("project-delete"));
    await fireEvent.press(screen.getByTestId("confirm-dialog-confirm"));
    expect(screen.getByText("Project deleted")).toBeTruthy();
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/__tests__/routes`
Expected: FAIL — the new tests can't find any toast text.

- [ ] **Step 3: Write the hooks**

Create `src/hooks/useTaskActions.ts`:
```ts
import { useMemo } from "react";
import type { NewTaskInput, TaskChanges } from "../context/TasksContext";
import type { Task } from "../types/task";
import { useTasks } from "./useTasks";
import { useToast } from "./useToast";

export interface TaskActions {
  createTask: (input: NewTaskInput) => Task;
  saveTask: (id: string, changes: TaskChanges) => void;
  removeTask: (id: string) => void;
  toggleTask: (id: string) => void;
}

// The store's task actions plus their confirmation toasts (§31).
export function useTaskActions(): TaskActions {
  const { tasks, addTask, updateTask, deleteTask, toggleComplete } = useTasks();
  const { showToast } = useToast();
  return useMemo(
    () => ({
      createTask: (input) => {
        const task = addTask(input);
        showToast({ message: "Task created" });
        return task;
      },
      saveTask: (id, changes) => {
        updateTask(id, changes);
        showToast({ message: "Task updated" });
      },
      removeTask: (id) => {
        deleteTask(id);
        showToast({ message: "Task deleted" });
      },
      toggleTask: (id) => {
        const wasOpen = tasks.find((task) => task.id === id)?.completed === false;
        toggleComplete(id);
        // Only finishing a task is confirmed; unticking stays quiet (§31).
        if (wasOpen) showToast({ message: "Task completed" });
      },
    }),
    [tasks, addTask, updateTask, deleteTask, toggleComplete, showToast]
  );
}
```

Create `src/hooks/useProjectActions.ts`:
```ts
import { useMemo } from "react";
import type { NewProjectInput, ProjectChanges } from "../context/ProjectsContext";
import type { Project } from "../types/project";
import { useProjects } from "./useProjects";
import { useTasks } from "./useTasks";
import { useToast } from "./useToast";

export interface ProjectActions {
  createProject: (input: NewProjectInput) => Project;
  saveProject: (id: string, changes: ProjectChanges) => void;
  removeProject: (id: string, moveTasksTo?: string) => void;
}

// The store's project actions plus their confirmation toasts (§31).
export function useProjectActions(): ProjectActions {
  const { addProject, updateProject, deleteProject } = useProjects();
  const { moveTasksToProject } = useTasks();
  const { showToast } = useToast();
  return useMemo(
    () => ({
      createProject: (input) => {
        const project = addProject(input);
        showToast({ message: "Project created" });
        return project;
      },
      saveProject: (id, changes) => {
        updateProject(id, changes);
        showToast({ message: "Project updated" });
      },
      removeProject: (id, moveTasksTo) => {
        // Move first, so no task ever points at a project that no longer exists (§3.7).
        if (moveTasksTo) moveTasksToProject(id, moveTasksTo);
        deleteProject(id);
        showToast({ message: "Project deleted" });
      },
    }),
    [addProject, updateProject, deleteProject, moveTasksToProject, showToast]
  );
}
```

- [ ] **Step 4: Use them in the screens**

- `app/quick-add.tsx`: import `useTaskActions` from `../src/hooks/useTaskActions`; take `const { createTask } = useTaskActions();`; drop `addTask` from the `useTasks()` destructuring; call `createTask(values)` instead of `addTask(values)`.
- `app/task/[id].tsx`: import `useTaskActions` from `../../src/hooks/useTaskActions`; take `const { saveTask, removeTask } = useTaskActions();`; drop `updateTask, deleteTask` from `useTasks()`; call `saveTask(task.id, values)` and `removeTask(task.id)`.
- `app/(tabs)/index.tsx` and `app/(tabs)/tasks.tsx`: import `useTaskActions` (`../../src/hooks/useTaskActions`); take `const { toggleTask } = useTaskActions();`; drop `toggleComplete` from `useTasks()`; pass `onToggle={toggleTask}`.
- `app/project/new.tsx`: import `useProjectActions` (`../../src/hooks/useProjectActions`); take `const { createProject } = useProjectActions();`; drop `addProject`; call `createProject(values)`.
- `app/project/[id].tsx`: import `useProjectActions`; take `const { saveProject, removeProject } = useProjectActions();`; drop `updateProject, deleteProject` from `useProjects()` and `moveTasksToProject` from `useTasks()`; call `saveProject(project.id, values)`; in `confirmDelete` replace the two store calls with `removeProject(project.id, taskCount > 0 ? targetId : undefined);` (keep the comment about moving first in the hook, drop it here).

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx jest src/__tests__/routes`
Expected: PASS — quick-add 6, task-detail 9, tasks-tab 14, new-project 3, edit-project 8, others unchanged.

- [ ] **Step 6: Commit**

```bash
git add src/hooks/useTaskActions.ts src/hooks/useProjectActions.ts app src/__tests__/routes
git commit -m "feat: confirm task and project changes with toasts"
```

---

### Task 12: Save Failures Become a "Try Again" Toast

**Files:**
- Modify: `src/context/TasksContext.tsx`, `src/context/ProjectsContext.tsx`
- Modify: `src/context/TasksContext.test.tsx`, `src/context/ProjectsContext.test.tsx`
- Create: `src/components/SaveErrorWatcher.tsx`
- Modify: `app/_layout.tsx`, `src/test-utils/renderWithProviders.tsx`
- Test: `src/components/SaveErrorWatcher.test.tsx`

**Interfaces:**
- Produces: `TasksContextValue` and `ProjectsContextValue` gain `failedSaves: number` (consecutive failed writes; back to 0 after a success) and `retrySave(): void` (queues a write of the current list). `SaveErrorWatcher()` shows the sticky error toasts.

- [ ] **Step 1: Write the failing tests**

Append inside `describe("TasksProvider", …)` in `src/context/TasksContext.test.tsx`, before the final "throws" test:
```tsx
  describe("failed saves", () => {
    it("counts a failed save and clears it once a later save succeeds", async () => {
      const original = setItemMock.getMockImplementation()!;
      setItemMock.mockImplementationOnce(async () => {
        throw new Error("disk full");
      });
      const { result } = await renderLoaded();

      await act(async () => {
        result.current.addTask({ title: "A", projectId: "personal" });
      });
      await waitFor(() => expect(result.current.failedSaves).toBe(1));

      setItemMock.mockImplementation(original);
      await act(async () => {
        result.current.addTask({ title: "B", projectId: "personal" });
      });
      await waitFor(() => expect(result.current.failedSaves).toBe(0));
    });

    it("writes the current list again on retrySave", async () => {
      const { result } = await renderLoaded();
      await act(async () => {
        result.current.addTask({ title: "A", projectId: "personal" });
      });
      await settle();
      await AsyncStorage.removeItem("tasks");

      await act(async () => {
        result.current.retrySave();
      });
      await settle();

      expect((await readStored())?.map((task) => task.title)).toEqual(["A"]);
    });
  });
```

Append inside `describe("editing", …)` in `src/context/ProjectsContext.test.tsx`:
```tsx
    it("counts a failed save and writes the current list again on retrySave", async () => {
      const setItem = AsyncStorage.setItem as jest.Mock;
      const original = setItem.getMockImplementation()!;
      const { result } = await renderLoaded();
      setItem.mockImplementationOnce(async () => {
        throw new Error("disk full");
      });

      await act(async () => {
        result.current.addProject({ name: "Groceries", icon: "ShoppingCart", color: "#14B8A6" });
      });
      await waitFor(() => expect(result.current.failedSaves).toBe(1));

      setItem.mockImplementation(original);
      await act(async () => {
        result.current.retrySave();
      });
      await waitFor(() => expect(result.current.failedSaves).toBe(0));
      expect((await readStored()).map((project) => project.name)).toContain("Groceries");
    });
```

Create `src/components/SaveErrorWatcher.test.tsx`:
```tsx
import { Pressable, Text } from "react-native";
import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useTasks } from "../hooks/useTasks";
import { renderWithProviders } from "../test-utils/renderWithProviders";

function AddTaskButton() {
  const { addTask, isLoaded } = useTasks();
  if (!isLoaded) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Add"
      onPress={() => addTask({ title: "Buy milk", projectId: "personal" })}
      testID="add"
    >
      <Text>Add</Text>
    </Pressable>
  );
}

describe("SaveErrorWatcher", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("shows a lasting 'Try again' error when tasks can't be saved, and clears it after a successful retry", async () => {
    const setItem = AsyncStorage.setItem as jest.Mock;
    const original = setItem.getMockImplementation()!;
    setItem.mockImplementation(async (key: string, value: string) => {
      if (key === "tasks") throw new Error("disk full");
      return original(key, value);
    });
    try {
      await renderWithProviders(<AddTaskButton />);
      await fireEvent.press(await screen.findByTestId("add"));
      expect(await screen.findByText("Couldn't save your tasks.")).toBeTruthy();
      expect(screen.getByText("Try again")).toBeTruthy();

      setItem.mockImplementation(original);
      await fireEvent.press(screen.getByTestId("toast-action"));

      await waitFor(async () => {
        const stored = JSON.parse((await AsyncStorage.getItem("tasks")) as string);
        expect(stored.map((task: { title: string }) => task.title)).toEqual(["Buy milk"]);
      });
      expect(screen.queryByText("Couldn't save your tasks.")).toBeNull();
    } finally {
      setItem.mockImplementation(original);
    }
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/context src/components/SaveErrorWatcher`
Expected: FAIL — `failedSaves` is undefined, `retrySave` is not a function, and no error toast appears.

- [ ] **Step 3: Report failed writes from the stores**

In `src/context/TasksContext.tsx`:
- add `failedSaves: number;` and `retrySave: () => void;` to `TasksContextValue`;
- inside `TasksProvider`, add below the other state/refs:
```tsx
  const [failedSaves, setFailedSaves] = useState(0);
  const latestTasksRef = useRef(tasks);
  useEffect(() => {
    latestTasksRef.current = tasks;
  }, [tasks]);

  // Writes stay in dispatch order. A failed write never blocks the chain; it is
  // counted, so the app can offer "Try again" (§30), and a later success clears it.
  const enqueueSave = useCallback((list: Task[]) => {
    writeQueueRef.current = writeQueueRef.current
      .then(() => saveAllTasks(list))
      .then(
        () => setFailedSaves(0),
        () => setFailedSaves((count) => count + 1)
      );
  }, []);
  const retrySave = useCallback(() => enqueueSave(latestTasksRef.current), [enqueueSave]);
```
- replace the body of the save `useEffect` after its guard with `enqueueSave(tasks);` (keep the "never write back what was just loaded" comment and guard; add `enqueueSave` to its deps);
- add `failedSaves, retrySave` to the provider `value`.

In `src/context/ProjectsContext.tsx`, make the same change with `projects`, `saveAllProjects`, `latestProjectsRef`, and add `failedSaves` / `retrySave` to `ProjectsContextValue` and the provider value.

- [ ] **Step 4: Watch for failures**

Create `src/components/SaveErrorWatcher.tsx`:
```tsx
import { useEffect } from "react";
import { useProjects } from "../hooks/useProjects";
import { useTasks } from "../hooks/useTasks";
import { useToast } from "../hooks/useToast";

// Turns a store's failed saves into a sticky "Try again" toast (§30). Each new
// failure shows it again; a successful save takes it away.
export function SaveErrorWatcher() {
  const { failedSaves: failedTaskSaves, retrySave: retryTasks } = useTasks();
  const { failedSaves: failedProjectSaves, retrySave: retryProjects } = useProjects();
  const { showToast, hideToast } = useToast();

  useEffect(() => {
    if (failedTaskSaves === 0) return;
    const id = showToast({
      message: "Couldn't save your tasks.",
      kind: "error",
      sticky: true,
      action: { label: "Try again", onPress: retryTasks },
    });
    return () => hideToast(id);
  }, [failedTaskSaves, retryTasks, showToast, hideToast]);

  useEffect(() => {
    if (failedProjectSaves === 0) return;
    const id = showToast({
      message: "Couldn't save your projects.",
      kind: "error",
      sticky: true,
      action: { label: "Try again", onPress: retryProjects },
    });
    return () => hideToast(id);
  }, [failedProjectSaves, retryProjects, showToast, hideToast]);

  return null;
}
```

Render `<SaveErrorWatcher />` after `<ToastHost />` in `app/_layout.tsx` (import from `../src/components/SaveErrorWatcher`) and after `<ToastHost />` in `renderWithProviders`'s `Providers` (import from `../components/SaveErrorWatcher`).

- [ ] **Step 5: Run the tests**

Run: `npx jest src/context src/components/SaveErrorWatcher`
Expected: PASS — TasksContext 20, ProjectsContext 11, SaveErrorWatcher 1.

Run: `npm test -- --watchAll=false`
Expected: PASS — every suite green.

- [ ] **Step 6: Commit**

```bash
git add src/context src/components/SaveErrorWatcher.tsx src/components/SaveErrorWatcher.test.tsx app/_layout.tsx src/test-utils/renderWithProviders.tsx
git commit -m "feat: offer Try again when saving fails"
```

---

### Task 13: Loading Skeletons

**Files:**
- Create: `src/components/ui/Skeleton.tsx`
- Test: `src/components/ui/Skeleton.test.tsx`
- Modify: `app/(tabs)/index.tsx`, `app/(tabs)/tasks.tsx`, `app/(tabs)/stats.tsx`, `app/(tabs)/settings.tsx`, `app/quick-add.tsx`, `app/task/[id].tsx`, `app/project/new.tsx`, `app/project/[id].tsx`
- Modify tests: `src/__tests__/routes/today-tab.test.tsx`, `settings.test.tsx`

**Interfaces:**
- Produces: `SKELETON_DELAY_MS = 150`; `useDelayedFlag(delayMs): boolean`; `Skeleton({ children, testID = "skeleton" })` (appears after the delay; accessible label "Loading"); `SkeletonBlock({ className?, style? })`; presets `TaskListSkeleton({ rows?: number })`, `FormSkeleton()`, `StatsSkeleton()`, `RowsSkeleton({ rows?: number })`. Task 14 uses `FormSkeleton`.

- [ ] **Step 1: Write the failing tests**

Create `src/components/ui/Skeleton.test.tsx`:
```tsx
import { act, render, screen } from "@testing-library/react-native";
import { SKELETON_DELAY_MS, TaskListSkeleton } from "./Skeleton";

describe("Skeleton", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("stays hidden during a quick load and appears once loading takes longer than 150ms", async () => {
    await render(<TaskListSkeleton rows={3} />);
    await act(async () => jest.advanceTimersByTime(SKELETON_DELAY_MS - 1));
    expect(screen.queryByTestId("skeleton")).toBeNull();

    await act(async () => jest.advanceTimersByTime(1));

    expect(screen.getByTestId("skeleton").props.accessibilityLabel).toBe("Loading");
  });
});
```

Append to `src/__tests__/routes/today-tab.test.tsx` (inside the `describe`; add `act` to the RNTL import):
```tsx
  it("shows a skeleton instead of a blank screen while tasks take a while to load", async () => {
    const getItem = AsyncStorage.getItem as jest.Mock;
    const original = getItem.getMockImplementation()!;
    getItem.mockImplementation((key: string) => (key === "tasks" ? new Promise(() => {}) : original(key)));
    jest.useFakeTimers();
    try {
      await renderWithProviders(<TodayScreen />);
      await act(async () => jest.advanceTimersByTime(200));
      expect(screen.getByTestId("skeleton")).toBeTruthy();
      expect(screen.queryByText("Nothing due today.")).toBeNull();
    } finally {
      jest.useRealTimers();
      getItem.mockImplementation(original);
    }
  });
```

Append to `src/__tests__/routes/settings.test.tsx` (inside the `describe`; add `act`):
```tsx
  it("doesn't show '0 tasks' while tasks are still loading", async () => {
    const getItem = AsyncStorage.getItem as jest.Mock;
    const original = getItem.getMockImplementation()!;
    getItem.mockImplementation((key: string) => (key === "tasks" ? new Promise(() => {}) : original(key)));
    jest.useFakeTimers();
    try {
      await renderSettings();
      await act(async () => jest.advanceTimersByTime(200));
      expect(screen.queryByText("0 tasks")).toBeNull();
      expect(screen.getByTestId("skeleton")).toBeTruthy();
    } finally {
      jest.useRealTimers();
      getItem.mockImplementation(original);
    }
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/components/ui/Skeleton src/__tests__/routes/today-tab src/__tests__/routes/settings`
Expected: FAIL — no Skeleton module; the screens render nothing (Today) or "0 tasks" rows (Settings) while loading.

- [ ] **Step 3: Write the skeletons**

Create `src/components/ui/Skeleton.tsx`:
```tsx
import { useEffect, useState, type ReactNode } from "react";
import { View, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";

export const SKELETON_DELAY_MS = 150;

export function useDelayedFlag(delayMs: number): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setOn(true), delayMs);
    return () => clearTimeout(timer);
  }, [delayMs]);
  return on;
}

// Only appears when loading takes longer than 150ms, so quick loads don't flicker (§29).
export function Skeleton({ children, testID = "skeleton" }: { children: ReactNode; testID?: string }) {
  const visible = useDelayedFlag(SKELETON_DELAY_MS);
  if (!visible) return null;
  return (
    <View accessible accessibilityLabel="Loading" testID={testID}>
      {children}
    </View>
  );
}

// A grey bar with a slow pulse — still when Reduce Motion is on (§15).
export function SkeletonBlock({ className = "", style }: { className?: string; style?: ViewStyle }) {
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(1);
  useEffect(() => {
    if (!reduceMotion) opacity.value = withRepeat(withTiming(0.5, { duration: 800 }), -1, true);
  }, [reduceMotion, opacity]);
  const pulse = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View style={[pulse, style]}>
      <View className={`rounded-sm bg-border dark:bg-border-dark ${className}`} />
    </Animated.View>
  );
}

export function TaskListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <Skeleton>
      {Array.from({ length: rows }, (_, index) => (
        <View key={index} className="flex-row items-start gap-3 border-b border-border py-3 dark:border-border-dark">
          <SkeletonBlock className="h-6 w-6" />
          <View className="flex-1 gap-2">
            <SkeletonBlock className="h-4 w-2/3" />
            <SkeletonBlock className="h-3 w-1/3" />
          </View>
        </View>
      ))}
    </Skeleton>
  );
}

export function RowsSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <Skeleton>
      <View className="gap-3">
        {Array.from({ length: rows }, (_, index) => (
          <SkeletonBlock key={index} className="h-11 w-full" />
        ))}
      </View>
    </Skeleton>
  );
}

export function FormSkeleton() {
  return (
    <Skeleton>
      <View className="gap-5 px-4 pt-4">
        {Array.from({ length: 4 }, (_, index) => (
          <View key={index} className="gap-2">
            <SkeletonBlock className="h-3 w-24" />
            <SkeletonBlock className="h-11 w-full" />
          </View>
        ))}
      </View>
    </Skeleton>
  );
}

export function StatsSkeleton() {
  return (
    <Skeleton>
      <View className="gap-4">
        <SkeletonBlock className="h-40 w-full" />
        <View className="flex-row gap-2">
          <SkeletonBlock className="h-24 flex-1" style={{ flex: 1 }} />
          <SkeletonBlock className="h-24 flex-1" style={{ flex: 1 }} />
          <SkeletonBlock className="h-24 flex-1" style={{ flex: 1 }} />
        </View>
      </View>
    </Skeleton>
  );
}
```

- [ ] **Step 4: Use them while loading**

In each screen, replace the loading branch (`: null` after the `isLoaded` check) and wait for both stores:
- `app/(tabs)/index.tsx`: take `isLoaded: projectsLoaded` from `useProjects()`; change `isLoaded ? (` to `isLoaded && projectsLoaded ? (` and its `: null` to `: <TaskListSkeleton rows={3} />`.
- `app/(tabs)/tasks.tsx`: change `isLoaded ? (` to `isLoaded && projectsLoaded ? (` and its `: null` to `: <TaskListSkeleton />`.
- `app/(tabs)/stats.tsx`: take `isLoaded: projectsLoaded` from `useProjects()`; `isLoaded && projectsLoaded ? (` … `: <StatsSkeleton />`.
- `app/(tabs)/settings.tsx`: take `isLoaded: tasksLoaded` from `useTasks()`; show the projects block only when `isLoaded && tasksLoaded`, otherwise `<RowsSkeleton />` (the error branch stays first).
- `app/quick-add.tsx`, `app/task/[id].tsx`, `app/project/new.tsx`, `app/project/[id].tsx`: return `<FormSkeleton />` where they currently return `null` while loading (the `closing` early return in the task and project editors stays `null`).

Import the presets from `../../src/components/ui/Skeleton` (tabs, `task/`, `project/`) or `../src/components/ui/Skeleton` (`quick-add`).

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx jest src/components/ui/Skeleton src/__tests__/routes`
Expected: PASS — Skeleton 1, today-tab 9, settings 6, every other route suite unchanged.

- [ ] **Step 6: Commit**

```bash
git add src/components/ui/Skeleton.tsx src/components/ui/Skeleton.test.tsx app src/__tests__/routes
git commit -m "feat: show loading skeletons and wait for both tasks and projects"
```

---

### Task 14: `TaskEditor`

**Files:**
- Create: `src/components/tasks/TaskEditor.tsx`
- Modify: `app/task/[id].tsx` (thin wrapper)
- Test: `src/components/tasks/TaskEditor.test.tsx`

**Interfaces:**
- Consumes: `useTaskActions` (Task 11), `FormSkeleton` (Task 13), `TaskForm`, `ConfirmDialog`, `LoadErrorMessage`.
- Produces: `TaskEditor({ taskId: string; afterSave: "close" | "stay"; onClose(): void })` — testIDs from `TaskForm`, `task-delete`, `not-found-back`. Task 16 consumes it.

- [ ] **Step 1: Write the failing test**

Create `src/components/tasks/TaskEditor.test.tsx`:
```tsx
import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Task } from "../../types/task";
import { renderWithProviders } from "../../test-utils/renderWithProviders";
import { TaskEditor } from "./TaskEditor";

const task: Task = {
  id: "t1",
  title: "Design dashboard",
  completed: false,
  priority: "high",
  projectId: "coding",
  createdAt: "2026-09-20T01:00:00.000Z",
  completedAt: null,
};

async function storedTitle() {
  return JSON.parse((await AsyncStorage.getItem("tasks")) as string)[0].title;
}

describe("TaskEditor", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await AsyncStorage.setItem("tasks", JSON.stringify([task]));
  });

  it("stays open after saving in the tablet pane, and can save again", async () => {
    const onClose = jest.fn();
    await renderWithProviders(<TaskEditor taskId="t1" afterSave="stay" onClose={onClose} />);

    await fireEvent.changeText(await screen.findByDisplayValue("Design dashboard"), "Design dashboard v2");
    await fireEvent.press(screen.getByTestId("task-submit"));
    await waitFor(async () => expect(await storedTitle()).toBe("Design dashboard v2"));
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByDisplayValue("Design dashboard v2")).toBeTruthy();

    await fireEvent.changeText(screen.getByTestId("task-title-input"), "Design dashboard v3");
    await fireEvent.press(screen.getByTestId("task-submit"));
    await waitFor(async () => expect(await storedTitle()).toBe("Design dashboard v3"));
  });

  it("closes after saving when used as the phone modal", async () => {
    const onClose = jest.fn();
    await renderWithProviders(<TaskEditor taskId="t1" afterSave="close" onClose={onClose} />);
    await fireEvent.press(await screen.findByTestId("task-submit"));
    expect(onClose).toHaveBeenCalled();
  });

  it("closes after a confirmed delete", async () => {
    const onClose = jest.fn();
    await renderWithProviders(<TaskEditor taskId="t1" afterSave="stay" onClose={onClose} />);
    await fireEvent.press(await screen.findByTestId("task-delete"));
    await fireEvent.press(screen.getByTestId("confirm-dialog-confirm"));
    expect(onClose).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/components/tasks/TaskEditor`
Expected: FAIL with "Cannot find module './TaskEditor'"

- [ ] **Step 3: Write the editor**

Create `src/components/tasks/TaskEditor.tsx` by moving the body of `app/task/[id].tsx` into it:
```tsx
import { useState } from "react";
import { View } from "react-native";
import { useProjects } from "../../hooks/useProjects";
import { useTaskActions } from "../../hooks/useTaskActions";
import { useTasks } from "../../hooks/useTasks";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { LoadErrorMessage } from "../ui/LoadErrorMessage";
import { FormSkeleton } from "../ui/Skeleton";
import { Text } from "../ui/Text";
import { Touchable } from "../ui/Touchable";
import { TaskForm } from "./TaskForm";

interface TaskEditorProps {
  taskId: string;
  // "close": the phone modal closes after saving. "stay": the tablet pane keeps the task open (§12).
  afterSave: "close" | "stay";
  onClose: () => void;
}

export function TaskEditor({ taskId, afterSave, onClose }: TaskEditorProps) {
  const { tasks, isLoaded: tasksLoaded, loadError: tasksError } = useTasks();
  const { projects, isLoaded: projectsLoaded, loadError: projectsError } = useProjects();
  const { saveTask, removeTask } = useTaskActions();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  // Hides the body once a delete is confirmed, so the closing modal doesn't
  // flash the not-found state while it animates away.
  const [closing, setClosing] = useState(false);
  // Bumped after each save in the pane: a fresh form, since TaskForm submits once per mount.
  const [savedCount, setSavedCount] = useState(0);
  const loadError = tasksError ?? projectsError;
  const task = tasks.find((candidate) => candidate.id === taskId);

  function renderBody() {
    if (closing) return null;
    if (loadError) return <LoadErrorMessage />;
    if (!tasksLoaded || !projectsLoaded) return <FormSkeleton />;
    if (!task) {
      return (
        <View className="items-center px-6 py-12">
          <Text className="text-base text-text-primary dark:text-text-primary-dark">This task no longer exists.</Text>
          <Touchable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={onClose}
            className="mt-4 min-h-11 justify-center rounded-lg border border-border px-4 dark:border-border-dark"
            testID="not-found-back"
          >
            <Text className="font-medium text-text-primary dark:text-text-primary-dark">Go back</Text>
          </Touchable>
        </View>
      );
    }
    return (
      <TaskForm
        key={`${task.id}-${savedCount}`}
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
          saveTask(task.id, values);
          if (afterSave === "close") onClose();
          else setSavedCount((count) => count + 1);
        }}
        footer={
          <Touchable
            accessibilityRole="button"
            accessibilityLabel="Delete task"
            onPress={() => setConfirmingDelete(true)}
            className="min-h-11 items-center justify-center rounded-lg border border-red-600 dark:border-red-400"
            testID="task-delete"
          >
            <Text className="text-base font-medium text-red-600 dark:text-red-400">Delete Task</Text>
          </Touchable>
        }
      />
    );
  }

  return (
    <View className="flex-1">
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
          removeTask(task.id);
          onClose();
        }}
      />
    </View>
  );
}
```

Replace `app/task/[id].tsx`:
```tsx
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ModalHeader } from "../../src/components/layout/ModalHeader";
import { TaskEditor } from "../../src/components/tasks/TaskEditor";

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  return (
    <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-bg dark:bg-bg-dark">
      <ModalHeader title="Edit Task" onClose={() => router.back()} />
      <TaskEditor taskId={id} afterSave="close" onClose={() => router.back()} />
    </SafeAreaView>
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest src/components/tasks/TaskEditor src/__tests__/routes/task-detail`
Expected: PASS — TaskEditor 3, task-detail 9 (unchanged behavior).

- [ ] **Step 5: Commit**

```bash
git add src/components/tasks/TaskEditor.tsx src/components/tasks/TaskEditor.test.tsx "app/task/[id].tsx"
git commit -m "refactor: extract the task editor for the modal and the tablet pane"
```

---

### Task 15: Opening Tasks — `isTwoPane`, `useOpenTask`, Guarded Navigation

**Files:**
- Modify: `src/hooks/useBreakpoint.ts`, `src/hooks/useBreakpoint.test.tsx`
- Create: `src/hooks/useOpenTask.ts`
- Test: `src/hooks/useOpenTask.test.tsx`
- Modify: `app/(tabs)/index.tsx`, `app/(tabs)/tasks.tsx`, `app/(tabs)/settings.tsx`, `src/components/layout/AppTabBar.tsx`

**Interfaces:**
- Produces: `TWO_PANE_MIN_WIDTH = 1000`; `Breakpoint.isTwoPane: boolean`; `REPEAT_TAP_MS = 600`; `useGuardedNavigation(): (navigate: () => void) => void`; `useOpenTask(): (id: string) => void`. Task 16 consumes `isTwoPane` and `useOpenTask`.

- [ ] **Step 1: Write the failing tests**

Append to `src/hooks/useBreakpoint.test.tsx` (inside the `describe`):
```tsx
  it("reports two-pane from 1000pt wide", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 999, height: 800 });
    const narrow = await renderHook(() => useBreakpoint());
    expect(narrow.result.current.isTwoPane).toBe(false);

    mockedUseWindowDimensions.mockReturnValue({ width: 1000, height: 800 });
    const wide = await renderHook(() => useBreakpoint());
    expect(wide.result.current.isTwoPane).toBe(true);
  });
```
(use the file's existing `mockedUseWindowDimensions` name for the mocked `useWindowDimensions`).

Create `src/hooks/useOpenTask.test.tsx`:
```tsx
import { renderHook } from "@testing-library/react-native";
import { useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { useOpenTask } from "./useOpenTask";

jest.mock("expo-router", () => ({ useRouter: jest.fn() }));
jest.mock("react-native/Libraries/Utilities/useWindowDimensions");

const mockedUseWindowDimensions = useWindowDimensions as jest.Mock;
const push = jest.fn();
const navigate = jest.fn();

describe("useOpenTask", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ push, navigate });
  });

  it("opens the editor modal on phones", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    const { result } = await renderHook(() => useOpenTask());
    result.current("t1");
    expect(push).toHaveBeenCalledWith("/task/t1");
  });

  it("keeps the modal on a tablet too narrow for two panes", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 900, height: 1200 });
    const { result } = await renderHook(() => useOpenTask());
    result.current("t1");
    expect(push).toHaveBeenCalledWith("/task/t1");
  });

  it("opens the Tasks tab with the task in its pane on a wide tablet", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 1200, height: 800 });
    const { result } = await renderHook(() => useOpenTask());
    result.current("t1");
    expect(navigate).toHaveBeenCalledWith({ pathname: "/tasks", params: { task: "t1", at: expect.any(String) } });
    expect(push).not.toHaveBeenCalled();
  });

  it("ignores a second tap within 600ms, so a double tap opens one editor", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    const clock = jest.spyOn(Date, "now");
    try {
      const { result } = await renderHook(() => useOpenTask());
      clock.mockReturnValue(10_000);
      result.current("t1");
      clock.mockReturnValue(10_300);
      result.current("t1");
      clock.mockReturnValue(10_700);
      result.current("t2");
      expect(push.mock.calls).toEqual([["/task/t1"], ["/task/t2"]]);
    } finally {
      clock.mockRestore();
    }
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/hooks/useBreakpoint src/hooks/useOpenTask`
Expected: FAIL — `isTwoPane` is undefined; "Cannot find module './useOpenTask'".

- [ ] **Step 3: Write the implementation**

In `src/hooks/useBreakpoint.ts`: add `export const TWO_PANE_MIN_WIDTH = 1000;`, add `isTwoPane: boolean;` to `Breakpoint` (comment: `// wide enough for the Tasks list plus the editor pane (§12)`), and return `{ width, isTablet: width >= TABLET_BREAKPOINT, isTwoPane: width >= TWO_PANE_MIN_WIDTH }`.

Create `src/hooks/useOpenTask.ts`:
```ts
import { useCallback, useRef } from "react";
import { useRouter } from "expo-router";
import { useBreakpoint } from "./useBreakpoint";

// A second tap this soon after the first counts as the same tap (§34).
export const REPEAT_TAP_MS = 600;

export function useGuardedNavigation(): (navigate: () => void) => void {
  const lastTapRef = useRef(0);
  return useCallback((navigate: () => void) => {
    const now = Date.now();
    if (now - lastTapRef.current < REPEAT_TAP_MS) return;
    lastTapRef.current = now;
    navigate();
  }, []);
}

// Phones and narrow tablets: the editor modal. Wide tablets: the Tasks tab with
// the task open in its right-hand pane (§12, §23). `at` makes a repeat tap re-open it.
export function useOpenTask(): (id: string) => void {
  const router = useRouter();
  const { isTwoPane } = useBreakpoint();
  const guarded = useGuardedNavigation();
  return useCallback(
    (id: string) =>
      guarded(() => {
        if (isTwoPane) router.navigate({ pathname: "/tasks", params: { task: id, at: String(Date.now()) } });
        else router.push(`/task/${id}`);
      }),
    [router, isTwoPane, guarded]
  );
}
```

- [ ] **Step 4: Use them**

- `app/(tabs)/index.tsx`: import `useOpenTask` (`../../src/hooks/useOpenTask`); `const openTask = useOpenTask();`; pass `onPressTask={openTask}` to both `TaskList` and `UpcomingList`.
- `app/(tabs)/tasks.tsx`: `const openTask = useOpenTask();`; pass `onPressTask={openTask}` to `TaskList` (Task 16 adds the pane).
- `app/(tabs)/settings.tsx`: import `useGuardedNavigation` (same module); `const guarded = useGuardedNavigation();`; wrap both pushes: `onPress={() => guarded(() => router.push(`/project/${project.id}`))}` and `onPress={() => guarded(() => router.push("/project/new"))}`.
- Quick Add: in `src/components/layout/AppTabBar.tsx` (`const guarded = useGuardedNavigation();`, `onQuickAdd={() => guarded(() => router.push("/quick-add"))}`) and in the "Add Task" empty-state actions of `app/(tabs)/index.tsx` and `app/(tabs)/tasks.tsx` (`onAction={() => guarded(() => router.push("/quick-add"))}`, with `const guarded = useGuardedNavigation();` in each screen).

- [ ] **Step 5: Run the tests**

Run: `npx jest src/hooks src/__tests__/routes`
Expected: PASS — useBreakpoint 6, useOpenTask 4, route suites unchanged.

- [ ] **Step 6: Commit**

```bash
git add src/hooks/useBreakpoint.ts src/hooks/useBreakpoint.test.tsx src/hooks/useOpenTask.ts src/hooks/useOpenTask.test.tsx app
git commit -m "feat: open tasks in the right place and ignore double taps"
```

---

### Task 16: Two-Pane Tasks on Wide Tablets

**Files:**
- Modify: `src/components/tasks/TaskItem.tsx`, `src/components/tasks/TaskItem.test.tsx` (`selected`)
- Modify: `src/components/tasks/TaskList.tsx` (`selectedId`)
- Modify: `app/(tabs)/tasks.tsx` (replace)
- Modify: `src/__tests__/routes/tasks-tab.test.tsx`

**Interfaces:**
- Consumes: `TaskEditor` (Task 14), `useBreakpoint().isTwoPane`, `useOpenTask` (Task 15), `useTaskActions` (Task 11), `TaskListSkeleton` (Task 13), `ModalHeader`.
- Produces: `TaskItem` gains `selected?: boolean`; `TaskList` gains `selectedId?: string | null`; Tasks screen reads the `task` route param; testIDs `task-pane`, `task-pane-empty`.

- [ ] **Step 1: Write the failing tests**

Append to `src/components/tasks/TaskItem.test.tsx`:
```tsx
  it("marks the row selected when it is open in the tablet pane", async () => {
    await render(<TaskItem task={buildTask()} project={project} onToggle={jest.fn()} onPress={jest.fn()} selected />);
    expect(screen.getByTestId("task-open-t1").props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByTestId("task-item-t1").props.className).toContain("bg-accent/10");
  });
```

In `src/__tests__/routes/tasks-tab.test.tsx`:
- add `import { useWindowDimensions } from "react-native";`, `jest.mock("react-native/Libraries/Utilities/useWindowDimensions");`, `const mockedUseWindowDimensions = useWindowDimensions as jest.Mock;`
- in the top-level `beforeEach` add `mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });`
- append a new `describe` at the end of the file:
```tsx
describe("Tasks tab on a wide tablet", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    (useNow as jest.Mock).mockImplementation(() => new Date());
    (useRouter as jest.Mock).mockReturnValue({ push: mockPush, back: jest.fn(), navigate: jest.fn() });
    (useLocalSearchParams as jest.Mock).mockReturnValue({});
    mockedUseWindowDimensions.mockReturnValue({ width: 1200, height: 800 });
    await AsyncStorage.setItem("tasks", JSON.stringify(seededTasks()));
  });

  it("shows an empty pane until a task is tapped, then opens it beside the list", async () => {
    await renderWithProviders(<TasksScreen />);
    await screen.findByText("Buy milk");
    expect(screen.getByText("Select a task to see its details.")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("task-open-t2"));

    expect(screen.getByDisplayValue("Buy milk")).toBeTruthy();
    expect(screen.getByTestId("task-open-t2").props.accessibilityState).toMatchObject({ selected: true });
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("keeps the task open after saving, so it can be edited again", async () => {
    await renderWithProviders(<TasksScreen />);
    await fireEvent.press(await screen.findByTestId("task-open-t2"));
    await fireEvent.changeText(screen.getByTestId("task-title-input"), "Buy oat milk");
    await fireEvent.press(screen.getByTestId("task-submit"));

    expect(screen.getByText("Task updated")).toBeTruthy();
    expect(screen.getByDisplayValue("Buy oat milk")).toBeTruthy();
  });

  it("clears the pane after deleting the task", async () => {
    await renderWithProviders(<TasksScreen />);
    await fireEvent.press(await screen.findByTestId("task-open-t2"));
    await fireEvent.press(screen.getByTestId("task-delete"));
    await fireEvent.press(screen.getByTestId("confirm-dialog-confirm"));

    expect(screen.getByText("Task deleted")).toBeTruthy();
    expect(screen.getByText("Select a task to see its details.")).toBeTruthy();
    expect(screen.queryByTestId("task-item-t2")).toBeNull();
  });

  it("closes the pane with its close button", async () => {
    await renderWithProviders(<TasksScreen />);
    await fireEvent.press(await screen.findByTestId("task-open-t2"));
    await fireEvent.press(screen.getByTestId("modal-close"));
    expect(screen.getByText("Select a task to see its details.")).toBeTruthy();
  });

  it("opens a task sent from another screen", async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ task: "t3", at: "1" });
    await renderWithProviders(<TasksScreen />);
    expect(await screen.findByDisplayValue("Essay draft")).toBeTruthy();
  });

  it("drops the pane when the window narrows and brings the same task back when it widens", async () => {
    const { rerender } = await renderWithProviders(<TasksScreen />);
    await fireEvent.press(await screen.findByTestId("task-open-t2"));

    mockedUseWindowDimensions.mockReturnValue({ width: 900, height: 1200 });
    await rerender(<TasksScreen />);
    expect(screen.queryByTestId("task-pane")).toBeNull();

    mockedUseWindowDimensions.mockReturnValue({ width: 1200, height: 800 });
    await rerender(<TasksScreen />);
    expect(screen.getByDisplayValue("Buy milk")).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/components/tasks/TaskItem src/__tests__/routes/tasks-tab`
Expected: FAIL — no `selected` state and no pane.

- [ ] **Step 3: Selected rows**

In `src/components/tasks/TaskItem.tsx`: add `selected?: boolean;` to `TaskItemProps` and destructure `selected = false`; change the row container `className` to ``className={`flex-row items-start gap-3 border-b border-border py-3 dark:border-border-dark ${selected ? "bg-accent/10 dark:bg-accent-dark/20" : ""}`}``; add `accessibilityState={{ selected }}` to the `task-open-…` `Touchable`.

In `src/components/tasks/TaskList.tsx`: add `selectedId?: string | null;` to `TaskListProps`, destructure it, and pass `selected={item.id === selectedId}` to `TaskItem`.

- [ ] **Step 4: The two-pane screen**

Replace `app/(tabs)/tasks.tsx`:
```tsx
import { useEffect, useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import Animated, { FadeIn } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { ModalHeader } from "../../src/components/layout/ModalHeader";
import { TaskEditor } from "../../src/components/tasks/TaskEditor";
import { TaskFilterBar } from "../../src/components/tasks/TaskFilterBar";
import { TaskList } from "../../src/components/tasks/TaskList";
import { EmptyState } from "../../src/components/ui/EmptyState";
import { LoadErrorMessage } from "../../src/components/ui/LoadErrorMessage";
import { SearchBar } from "../../src/components/ui/SearchBar";
import { SegmentedControl } from "../../src/components/ui/SegmentedControl";
import { TaskListSkeleton } from "../../src/components/ui/Skeleton";
import { Text } from "../../src/components/ui/Text";
import { useBreakpoint } from "../../src/hooks/useBreakpoint";
import { useNow } from "../../src/hooks/useNow";
import { useOpenTask } from "../../src/hooks/useOpenTask";
import { useProjects } from "../../src/hooks/useProjects";
import { useTaskActions } from "../../src/hooks/useTaskActions";
import { useTasks } from "../../src/hooks/useTasks";
import {
  DEFAULT_TASK_QUERY,
  applyTaskQuery,
  clearAllFilters,
  pruneMissingProjects,
  type StatusFilter,
  type TaskQuery,
} from "../../src/utils/taskQuery";

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "overdue", label: "Overdue" },
];

// The list column's width beside the editor pane on wide tablets (§12).
const LIST_PANE_WIDTH = 380;

export default function TasksScreen() {
  const router = useRouter();
  const openTask = useOpenTask();
  const { tasks, isLoaded, loadError } = useTasks();
  const { toggleTask } = useTaskActions();
  const { projects, isLoaded: projectsLoaded } = useProjects();
  const now = useNow();
  const { isTwoPane } = useBreakpoint();
  // Kept while switching tabs (tab screens stay mounted); reset on restart (§5).
  const [query, setQuery] = useState<TaskQuery>(DEFAULT_TASK_QUERY);
  // The task open in the right-hand pane on wide tablets (§12). Kept across a
  // rotation to one pane, so widening again shows the same task.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { project: projectParam, task: taskParam, at } = useLocalSearchParams<{
    project?: string;
    task?: string;
    at?: string;
  }>();
  // Set by the tablet sidebar's project list; `at` changes on every tap, so
  // tapping the same project again re-applies it (§12).
  useEffect(() => {
    if (!projectParam) return;
    setQuery((current) => ({ ...clearAllFilters(current), projectIds: [projectParam] }));
  }, [projectParam, at]);
  // A task opened from Today or Upcoming on a wide tablet (§12).
  useEffect(() => {
    if (taskParam) setSelectedId(taskParam);
  }, [taskParam, at]);
  // A chosen project that has since been deleted no longer filters anything (§3.7).
  const effectiveQuery = projectsLoaded ? pruneMissingProjects(query, projects) : query;
  const visibleTasks = applyTaskQuery(tasks, projects, effectiveQuery, now);

  const listColumn = (
    <>
      <Text accessibilityRole="header" className="text-2xl font-semibold text-text-primary dark:text-text-primary-dark">
        Tasks
      </Text>
      <View className="mt-3 gap-3">
        <SearchBar value={effectiveQuery.search} onChangeText={(search) => setQuery((current) => ({ ...current, search }))} />
        <SegmentedControl
          options={STATUS_OPTIONS}
          value={effectiveQuery.status}
          onChange={(status) => setQuery((current) => ({ ...current, status }))}
          accessibilityLabel="Task status"
          testID="status"
        />
      </View>
      <TaskFilterBar query={effectiveQuery} projects={projects} onChange={setQuery} />
      <View className="flex-1">
        {loadError ? (
          <LoadErrorMessage />
        ) : isLoaded && projectsLoaded ? (
          <TaskList
            tasks={visibleTasks}
            projects={projects}
            now={now}
            onToggle={toggleTask}
            onPressTask={isTwoPane ? setSelectedId : openTask}
            selectedId={isTwoPane ? selectedId : null}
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
        ) : (
          <TaskListSkeleton />
        )}
      </View>
    </>
  );

  // One tree for both layouts, so crossing the 1000pt line keeps the list (and its scroll) mounted.
  return (
    <SafeAreaView edges={["top"]} className="flex-1 flex-row bg-bg dark:bg-bg-dark">
      <View className="px-4 pt-4" style={isTwoPane ? { width: LIST_PANE_WIDTH } : { flex: 1 }}>
        {listColumn}
      </View>
      {isTwoPane ? (
      <View className="flex-1 border-l border-border dark:border-border-dark" testID="task-pane">
        {selectedId ? (
          <>
            <ModalHeader title="Edit Task" onClose={() => setSelectedId(null)} />
            {/* A quick crossfade when another task is opened (§15). */}
            <Animated.View key={selectedId} entering={FadeIn.duration(150)} style={{ flex: 1 }}>
              <TaskEditor taskId={selectedId} afterSave="stay" onClose={() => setSelectedId(null)} />
            </Animated.View>
          </>
        ) : tasks.length > 0 ? (
          <View className="flex-1 items-center justify-center px-6" testID="task-pane-empty">
            <Text className="text-base text-text-secondary dark:text-text-secondary-dark">
              Select a task to see its details.
            </Text>
          </View>
        ) : null}
      </View>
      ) : null}
    </SafeAreaView>
  );
}
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx jest src/components/tasks src/__tests__/routes/tasks-tab`
Expected: PASS — TaskItem 11, tasks-tab 20 (14 + 6), other task suites unchanged.

- [ ] **Step 6: Commit**

```bash
git add src/components/tasks/TaskItem.tsx src/components/tasks/TaskItem.test.tsx src/components/tasks/TaskList.tsx "app/(tabs)/tasks.tsx" src/__tests__/routes/tasks-tab.test.tsx
git commit -m "feat: two-pane Tasks on wide tablets"
```

---

### Task 17: Motion — Checkbox and Bottom Sheet

**Files:**
- Modify: `src/components/ui/Checkbox.tsx`, `src/components/ui/Checkbox.test.tsx`
- Modify: `src/components/ui/Sheet.tsx`, `src/components/ui/Sheet.test.tsx`

**Interfaces:**
- Produces: the check mark fades in (testID `${testID}-check`); the sheet panel slides up (testID `${testID}-panel`, which now carries the 70% max height).

- [ ] **Step 1: Write the failing tests**

Append to `src/components/ui/Checkbox.test.tsx` (inside the `describe`):
```tsx
  it("fades the check mark in when checked", async () => {
    await render(<Checkbox checked onChange={jest.fn()} accessibilityLabel="Done" testID="box" />);
    expect(screen.getByTestId("box-check").props.entering).toBeDefined();
  });
```
Append to `src/components/ui/Sheet.test.tsx`:
```tsx
  it("slides its panel up from the bottom", async () => {
    await render(
      <Sheet visible title="Priority" onClose={jest.fn()}>
        <Text>Body</Text>
      </Sheet>
    );
    const panel = screen.getByTestId("sheet-panel");
    expect(panel.props.entering).toBeDefined();
    expect(StyleSheet.flatten(panel.props.style).maxHeight).toBe("70%");
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/components/ui/Checkbox src/components/ui/Sheet`
Expected: FAIL — `box-check` and `sheet-panel` don't exist.

- [ ] **Step 3: Write the motion**

In `src/components/ui/Checkbox.tsx`: add `import Animated, { FadeIn } from "react-native-reanimated";` and replace the check icon line with:
```tsx
          {checked ? (
            <Animated.View entering={FadeIn.duration(150)} testID={testID ? `${testID}-check` : undefined}>
              <Check size={16} color="#FFFFFF" strokeWidth={3} />
            </Animated.View>
          ) : null}
```

In `src/components/ui/Sheet.tsx`: add `import Animated, { SlideInDown } from "react-native-reanimated";`, wrap the inner sheet `<View … testID={testID}>…</View>` in:
```tsx
        <Animated.View entering={SlideInDown.duration(220)} style={{ maxHeight: "70%" }} testID={`${testID}-panel`}>
          …
        </Animated.View>
```
remove `max-h-[70%] ` from the inner View's `className` (the wrapper now limits the height), and add `flexShrink: 1` to the inner View's `style` (next to `paddingBottom`) so it — and the ScrollView inside it — shrinks to the wrapper instead of overflowing it. Only inline styles go on the `Animated.View`: NativeWind doesn't process `className` on Reanimated components.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest src/components/ui/Checkbox src/components/ui/Sheet src/components/ui/Dropdown src/components/tasks/TaskFilterBar`
Expected: PASS — Checkbox 6, Sheet 6, Dropdown and TaskFilterBar unchanged.

- [ ] **Step 5: Commit**

```bash
git add src/components/ui/Checkbox.tsx src/components/ui/Checkbox.test.tsx src/components/ui/Sheet.tsx src/components/ui/Sheet.test.tsx
git commit -m "feat: fade in check marks and slide sheets up"
```

---

### Task 18: Motion — Task Rows Appear and Leave

**Files:**
- Modify: `src/components/tasks/TaskList.tsx`, `src/components/tasks/TaskList.test.tsx`

**Interfaces:**
- Produces: rows wrapped in `Animated.View` (testID `task-row-<id>`) with `entering` only for tasks created after the list appeared and `exiting` on every row; the list is `Animated.FlatList` with `itemLayoutAnimation`.

- [ ] **Step 1: Write the failing test**

Append to `src/components/tasks/TaskList.test.tsx` (inside the `describe`):
```tsx
  it("fades in only tasks created after the list appeared, and fades rows out when they leave", async () => {
    const older = [buildTask({ id: "a", title: "Buy milk" }), buildTask({ id: "b", title: "Fix bug" })];
    const props = { projects: defaultProjects, onToggle: jest.fn(), onPressTask: jest.fn(), emptyState: <Text>Nothing here</Text> };
    const { rerender } = await render(<TaskList tasks={older} {...props} />);
    expect(screen.getByTestId("task-row-a").props.entering).toBeUndefined();
    expect(screen.getByTestId("task-row-a").props.exiting).toBeDefined();

    // A filter hides a task and shows it again: it isn't new, so it doesn't fade in.
    await rerender(<TaskList tasks={[older[0]]} {...props} />);
    await rerender(<TaskList tasks={older} {...props} />);
    expect(screen.getByTestId("task-row-b").props.entering).toBeUndefined();

    const created = buildTask({ id: "c", title: "Call mom", createdAt: new Date(Date.now() + 1000).toISOString() });
    await rerender(<TaskList tasks={[...older, created]} {...props} />);
    expect(screen.getByTestId("task-row-c").props.entering).toBeDefined();
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/components/tasks/TaskList.test`
Expected: FAIL — "Unable to find an element with testID: task-row-a".

- [ ] **Step 3: Write the implementation**

In `src/components/tasks/TaskList.tsx`:
- add `useState` to the React import, remove the `FlatList` import from `react-native` (drop the whole line if nothing else is imported), and add `import Animated, { FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";`
- add above the component:
```tsx
const ROW_ENTER = FadeIn.duration(200);
const ROW_EXIT = FadeOut.duration(150);
const ROW_MOVE = LinearTransition.duration(200);
```
- inside the component, before `return`:
```tsx
  // Only tasks created after the list appeared fade in. Rows there from the
  // start, reached by scrolling, or shown again by a filter change appear
  // without animation (§15).
  const [shownAt] = useState(() => Date.now());
```
- replace `<FlatList` with `<Animated.FlatList` (and its closing tag; if the FlatList carries a `className`/`contentContainerClassName`, move it to an inline `style`/`contentContainerStyle`, since NativeWind doesn't process Reanimated components), add `itemLayoutAnimation={ROW_MOVE}`, and wrap the rendered `TaskItem`:
```tsx
      renderItem={({ item }) => (
        <Animated.View
          entering={Date.parse(item.createdAt) > shownAt ? ROW_ENTER : undefined}
          exiting={ROW_EXIT}
          testID={`task-row-${item.id}`}
        >
          <TaskItem
            task={item}
            project={projectsById.get(item.projectId)}
            onToggle={onToggle}
            onPress={onPressTask}
            now={now}
            selected={item.id === selectedId}
          />
        </Animated.View>
      )}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest src/components/tasks src/__tests__/routes`
Expected: PASS — TaskList 8, every route suite unchanged.

- [ ] **Step 5: Commit**

```bash
git add src/components/tasks/TaskList.tsx src/components/tasks/TaskList.test.tsx
git commit -m "feat: fade tasks in and out of lists"
```

---

### Task 19: Repair Tasks Whose Project Is Gone

**Files:**
- Modify: `src/storage/projectStorage.ts`, `src/storage/projectStorage.test.ts`
- Modify: `src/context/ProjectsContext.tsx`, `src/context/ProjectsContext.test.tsx`
- Create: `src/components/ProjectIntegrity.tsx`
- Modify: `app/_layout.tsx`
- Test: `src/components/ProjectIntegrity.test.tsx`

**Interfaces:**
- Produces: `loadProjects(): Promise<{ projects: Project[]; recovered: boolean }>` (`getAllProjects` stays, returning `.projects`); `ProjectsContextValue.recoveredFromCorruption: boolean`; `ProjectIntegrity()`.

- [ ] **Step 1: Write the failing tests**

Append to `src/storage/projectStorage.test.ts` (add `loadProjects` to the import):
```ts
  it("says when the list was rebuilt from the defaults after corruption", async () => {
    expect((await loadProjects()).recovered).toBe(false);
    await AsyncStorage.setItem("projects", "not valid json{{{");
    expect(await loadProjects()).toEqual({ projects: defaultProjects, recovered: true });
  });
```
Append inside `describe("ProjectsProvider", …)` in `src/context/ProjectsContext.test.tsx`:
```tsx
  it("tells whether the list was just recovered from corrupt data", async () => {
    await AsyncStorage.setItem("projects", "not valid json{{{");
    const { result } = await renderLoaded();
    expect(result.current.recoveredFromCorruption).toBe(true);
  });
```
Create `src/components/ProjectIntegrity.test.tsx`:
```tsx
import { waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Task } from "../types/task";
import { renderWithProviders } from "../test-utils/renderWithProviders";
import { ProjectIntegrity } from "./ProjectIntegrity";

function buildTask(id: string, projectId: string): Task {
  return {
    id,
    title: id,
    completed: false,
    priority: "medium",
    projectId,
    createdAt: "2026-09-20T01:00:00.000Z",
    completedAt: null,
  };
}

async function storedProjectIds(): Promise<string[]> {
  return JSON.parse((await AsyncStorage.getItem("tasks")) as string).map((task: Task) => task.projectId);
}

function settle(ms = 30) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

describe("ProjectIntegrity", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("moves tasks whose project no longer exists to the first project", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify([buildTask("t1", "gone"), buildTask("t2", "coding")]));
    await renderWithProviders(<ProjectIntegrity />);
    await waitFor(async () => expect(await storedProjectIds()).toEqual(["personal", "coding"]));
  });

  it("leaves tasks alone right after a corrupt project list was replaced by the defaults", async () => {
    await AsyncStorage.setItem("projects", "not valid json{{{");
    await AsyncStorage.setItem("tasks", JSON.stringify([buildTask("t1", "custom")]));
    await renderWithProviders(<ProjectIntegrity />);
    await settle();
    expect(await storedProjectIds()).toEqual(["custom"]);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/storage/projectStorage src/context/ProjectsContext src/components/ProjectIntegrity`
Expected: FAIL — `loadProjects` is not a function; `recoveredFromCorruption` undefined; no ProjectIntegrity module.

- [ ] **Step 3: Write the implementation**

In `src/storage/projectStorage.ts`, replace `getAllProjects` with:
```ts
export async function loadProjects(): Promise<{ projects: Project[]; recovered: boolean }> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(defaultProjects));
    return { projects: defaultProjects, recovered: false };
  }
  try {
    return { projects: JSON.parse(raw) as Project[], recovered: false };
  } catch {
    // Projects can be edited now, so the next save would overwrite the
    // unreadable value — keep a copy first, as taskStorage does.
    await AsyncStorage.setItem(CORRUPT_BACKUP_KEY, raw);
    return { projects: defaultProjects, recovered: true };
  }
}

export async function getAllProjects(): Promise<Project[]> {
  return (await loadProjects()).projects;
}
```

In `src/context/ProjectsContext.tsx`: import `loadProjects` instead of `getAllProjects`; add `const [recoveredFromCorruption, setRecoveredFromCorruption] = useState(false);`; in the load effect use `loadProjects().then(({ projects: loaded, recovered }) => { … setRecoveredFromCorruption(recovered); … })`; add `recoveredFromCorruption: boolean;` to `ProjectsContextValue` and to the provider value.

Create `src/components/ProjectIntegrity.tsx`:
```tsx
import { useEffect } from "react";
import { useProjects } from "../hooks/useProjects";
import { useTasks } from "../hooks/useTasks";

// Moves tasks whose project no longer exists (a save that failed mid-delete,
// §34) to the first project — except right after a corrupt project list was
// replaced by the defaults, when the tasks keep their link to the projects in
// the backup.
export function ProjectIntegrity() {
  const { projects, isLoaded: projectsLoaded, loadError: projectsError, recoveredFromCorruption } = useProjects();
  const { tasks, isLoaded: tasksLoaded, loadError: tasksError, moveTasksToProject } = useTasks();

  useEffect(() => {
    if (!projectsLoaded || !tasksLoaded || projectsError || tasksError) return;
    if (recoveredFromCorruption || projects.length === 0) return;
    const known = new Set(projects.map((project) => project.id));
    const missing = new Set(tasks.filter((task) => !known.has(task.projectId)).map((task) => task.projectId));
    for (const projectId of missing) moveTasksToProject(projectId, projects[0].id);
  }, [projectsLoaded, tasksLoaded, projectsError, tasksError, recoveredFromCorruption, projects, tasks, moveTasksToProject]);

  return null;
}
```

Render `<ProjectIntegrity />` after `<SaveErrorWatcher />` in `app/_layout.tsx` (import from `../src/components/ProjectIntegrity`).

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest src/storage src/context src/components/ProjectIntegrity`
Expected: PASS — projectStorage 6, ProjectsContext 12, ProjectIntegrity 2, TasksContext unchanged.

- [ ] **Step 5: Commit**

```bash
git add src/storage/projectStorage.ts src/storage/projectStorage.test.ts src/context/ProjectsContext.tsx src/context/ProjectsContext.test.tsx src/components/ProjectIntegrity.tsx src/components/ProjectIntegrity.test.tsx app/_layout.tsx
git commit -m "fix: move tasks whose project is gone to the first project"
```

---

### Task 20: Date Picker API and Closing the Time Picker

**Files:**
- Modify: `__mocks__/@react-native-community/datetimepicker.js`
- Modify: `src/components/ui/DateTimeField.tsx`
- Modify: `src/components/tasks/TaskForm.test.tsx`

**Interfaces:**
- Produces: `DateTimeField` uses `onValueChange` / `onDismiss` (no deprecated `onChange`) and closes its picker when it becomes disabled.

- [ ] **Step 1: Write the failing tests**

Replace the handlers in `__mocks__/@react-native-community/datetimepicker.js` so the fake only speaks the current API:
```js
    onPress: () => props.onValueChange({ type: "set" }, new Date(2026, 8, 30, 20, 5)),
    onLongPress: () => props.onDismiss(),
```
(and update the header comment: "Pressing the fake picks Sep 30 2026, 20:05 via onValueChange; long-pressing it dismisses it via onDismiss — the component must not rely on the deprecated onChange.")

Append to `src/components/tasks/TaskForm.test.tsx`:
```tsx
  it("closes the time picker when the date is cleared", async () => {
    await renderForm({ initialValues: { dueDate: "2026-09-30" } });
    await fireEvent.press(screen.getByTestId("task-due-time"));
    expect(screen.getByTestId("task-due-time-picker")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("task-due-date-clear"));

    expect(screen.queryByTestId("task-due-time-picker")).toBeNull();
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/components/ui/DateTimeField src/components/tasks/TaskForm`
Expected: FAIL — the picker tests throw "props.onValueChange is not a function" (the component still passes `onChange`), and the time picker stays open.

- [ ] **Step 3: Write the implementation**

In `src/components/ui/DateTimeField.tsx`:
- change the React import to `import { useEffect, useState } from "react";` and the datetimepicker import to `import DateTimePicker from "@react-native-community/datetimepicker";`
- replace `handlePickerChange` with:
```tsx
  function handleValueChange(_event: unknown, selected: Date) {
    // Android shows a one-shot dialog; iOS keeps the inline spinner until Done.
    if (Platform.OS === "android") setDraft(null);
    else setDraft(selected);
    onChange(toKey(selected));
  }

  function handleDismiss() {
    setDraft(null);
  }

  // A field that becomes disabled (the time, once the date is cleared) closes its picker.
  useEffect(() => {
    if (disabled) setDraft(null);
  }, [disabled]);
```
- on `<DateTimePicker`, replace `onChange={handlePickerChange}` with `onValueChange={handleValueChange}` and `onDismiss={handleDismiss}`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest src/components/ui/DateTimeField src/components/tasks src/__tests__/routes`
Expected: PASS — DateTimeField 12, TaskForm 15, routes unchanged.

- [ ] **Step 5: Commit**

```bash
git add __mocks__/@react-native-community/datetimepicker.js src/components/ui/DateTimeField.tsx src/components/tasks/TaskForm.test.tsx
git commit -m "fix: use the current date picker API and close the time picker with its date"
```

---

### Task 21: Cleanups — Dead Code, Icon Type, Sidebar Data

**Files:**
- Modify: `src/utils/taskQuery.ts`, `src/utils/taskQuery.filter.test.ts` (remove `isFiltering`)
- Create: `src/types/icon.ts`; Modify: `src/theme/projectCatalog.ts`, `src/components/ui/Badge.tsx`, `src/components/ui/OptionList.tsx`, `src/components/layout/types.ts`
- Modify: `src/components/layout/AppTabBar.tsx`, `src/components/layout/TabletSidebar.tsx`, `src/components/layout/AppTabBar.test.tsx`

**Interfaces:**
- Produces: `IconComponent` lives in `src/types/icon.ts`; `SidebarProject.openCount: number | null` (null until tasks load).

- [ ] **Step 1: Write the failing test**

Append to `src/components/layout/AppTabBar.test.tsx` (inside the `describe`):
```tsx
  it("shows project counts in the sidebar only once tasks have loaded", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 900, height: 1200 });
    const getItem = AsyncStorage.getItem as jest.Mock;
    const original = getItem.getMockImplementation()!;
    getItem.mockImplementation((key: string) => (key === "tasks" ? new Promise(() => {}) : original(key)));
    try {
      await renderWithProviders(<AppTabBar {...buildProps(0, jest.fn())} />);
      const coding = await screen.findByTestId("sidebar-project-coding");
      expect(coding.props.accessibilityLabel).toBe("Coding");
    } finally {
      getItem.mockImplementation(original);
    }
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/components/layout/AppTabBar`
Expected: FAIL — the label reads "Coding, 0 open tasks".

- [ ] **Step 3: Sidebar counts after load, memoized**

In `src/components/layout/types.ts`: import `IconComponent` from `../../types/icon` and use it for `NavItem.icon` and `SidebarProject.icon`; change `openCount: number;` to `openCount: number | null; // null until tasks have loaded`.

In `src/components/layout/AppTabBar.tsx`: import `useMemo`; take `isLoaded: tasksLoaded` from `useTasks()`; build the list with
```tsx
  const sidebarProjects = useMemo<SidebarProject[]>(() => {
    const openCounts = countOpenTasksByProject(tasks);
    return projects.map((project) => ({
      id: project.id,
      name: project.name,
      color: project.color,
      icon: getProjectIcon(project.icon),
      openCount: tasksLoaded ? openCounts.get(project.id) ?? 0 : null,
    }));
  }, [projects, tasks, tasksLoaded]);
```

In `src/components/layout/TabletSidebar.tsx` `SidebarProjectButton`:
```tsx
  const countText =
    project.openCount === null ? null : `${project.openCount} open ${project.openCount === 1 ? "task" : "tasks"}`;
```
use `accessibilityLabel={countText ? `${project.name}, ${countText}` : project.name}` and render the count `<Text>` only when `project.openCount !== null`.

- [ ] **Step 4: Move the icon type and remove dead code**

Create `src/types/icon.ts`:
```ts
import type { ComponentType } from "react";
import type { LucideProps } from "lucide-react-native";

export type IconComponent = ComponentType<LucideProps>;
```
In `src/theme/projectCatalog.ts`, delete the local `IconComponent` type (and the now-unused `ComponentType` / `LucideProps` imports) and `import type { IconComponent } from "../types/icon";`. In `src/components/ui/Badge.tsx` and `src/components/ui/OptionList.tsx`, import `IconComponent` from `../../types/icon`.

In `src/utils/taskQuery.ts`, delete `isFiltering`; in `src/utils/taskQuery.filter.test.ts`, delete the `it("isFiltering is true only when something can hide tasks", …)` test and `isFiltering` from the import.

- [ ] **Step 5: Run the tests**

Run: `npx jest src/components/layout src/utils src/theme src/components/ui`
Expected: PASS — AppTabBar 6, AppShell 9, taskQuery.filter 23, others unchanged.

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add src/types/icon.ts src/theme/projectCatalog.ts src/components src/utils/taskQuery.ts src/utils/taskQuery.filter.test.ts
git commit -m "refactor: sidebar counts after load, shared icon type, drop dead code"
```

---

### Task 22: Cleanups — Chip Dark Tint, Unknown Icon, Completion Rate, Clear-Filters Sort

**Files:**
- Modify: `src/components/ui/Chip.tsx`, `src/components/ui/Chip.test.tsx`
- Modify: `src/components/projects/IconPicker.tsx`, `src/components/projects/IconPicker.test.tsx`
- Modify: `src/utils/statsHelpers.ts`, `src/utils/statsHelpers.summary.test.ts`
- Modify: `src/__tests__/routes/tasks-tab.test.tsx`

**Interfaces:**
- Produces: behavior only (see Global Constraints).

- [ ] **Step 1: Write the failing tests**

Append to `src/components/ui/Chip.test.tsx`:
```tsx
  it("tints an active chip in both themes", async () => {
    await render(<Chip label="High" active onPress={jest.fn()} accessibilityLabel="Priority filter" testID="chip" />);
    expect(screen.getByTestId("chip-frame").props.className).toContain("dark:bg-accent-dark/20");
  });
```
Append to `src/components/projects/IconPicker.test.tsx`:
```tsx
  it("marks the Folder icon for a stored icon it doesn't know, matching what the app shows", async () => {
    await render(<IconPicker value="Mystery" color="#22C55E" onChange={jest.fn()} />);
    expect(screen.getByTestId("icon-option-Folder").props.accessibilityState).toMatchObject({ checked: true });
  });
```
Append inside `describe("allTimeSummary", …)` in `src/utils/statsHelpers.summary.test.ts`:
```ts
  it("leaves finished tasks without a completion time out of the rate entirely", () => {
    const tasks = [
      doneOn("a", "coding", new Date(2026, 8, 27, 9)),
      task({ id: "legacy", completed: true, completedAt: null }),
      task({ id: "open" }),
    ];
    expect(allTimeSummary(tasks, buildDailyCounts(tasks), now).completionRate).toBe(50);
  });
```
Append to the first `describe` in `src/__tests__/routes/tasks-tab.test.tsx`:
```tsx
  it("keeps the chosen sort when Clear filters brings every task back", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify(seededTasks()));
    await renderWithProviders(<TasksScreen />);
    await screen.findByText("Buy milk");
    await fireEvent.press(screen.getByTestId("filter-sort"));
    await fireEvent.press(screen.getByTestId("sort-field-title"));
    await fireEvent.press(screen.getByTestId("sort-direction-desc"));
    await fireEvent.press(screen.getByTestId("filter-sheet-done"));
    await fireEvent.changeText(screen.getByTestId("search"), "zzz");

    await fireEvent.press(screen.getByTestId("empty-state-action"));

    expect(rowIds()).toEqual(["task-item-t3", "task-item-t1", "task-item-t2", "task-item-t4"]);
    expect(screen.getByText("Sort: Z–A")).toBeTruthy();
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest src/components/ui/Chip src/components/projects/IconPicker src/utils/statsHelpers.summary src/__tests__/routes/tasks-tab`
Expected: FAIL — no `chip-frame`; nothing checked for an unknown icon; the rate is 67 instead of 50. The Clear-filters sort test passes already — it pins behavior the reviewer asked to cover.

- [ ] **Step 3: Write the fixes**

- `src/components/ui/Chip.tsx`: add `testID={`${testID}-frame`}` to the outer `View`, and change its active classes `"border-accent bg-accent/10 dark:border-accent-dark"` to `"border-accent bg-accent/10 dark:border-accent-dark dark:bg-accent-dark/20"`.
- `src/components/projects/IconPicker.tsx`: import `DEFAULT_PROJECT_ICON`; before `return` add
```tsx
  // An icon name the catalog doesn't know is shown as Folder (§3.7), so Folder is the one marked.
  const selectedName = PROJECT_ICONS.some((option) => option.name === value) ? value : DEFAULT_PROJECT_ICON;
```
  and compare `name === selectedName`.
- `src/utils/statsHelpers.ts` `allTimeSummary`: replace the `completed` line and the rate with
```ts
  // Finished tasks without a valid completion time are ignored everywhere (§7),
  // so they count in neither part of the rate.
  const counted = tasks.filter((task) => !task.completed || completionDate(task) !== null);
  const completed = counted.filter((task) => task.completed).length;
```
  and `completionRate: counted.length === 0 ? null : Math.round((completed / counted.length) * 100),`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest src/components/ui/Chip src/components/projects src/utils/statsHelpers src/__tests__/routes/tasks-tab`
Expected: PASS — Chip 5, IconPicker 4, statsHelpers.summary 6, tasks-tab 21.

- [ ] **Step 5: Commit**

```bash
git add src/components/ui/Chip.tsx src/components/ui/Chip.test.tsx src/components/projects/IconPicker.tsx src/components/projects/IconPicker.test.tsx src/utils/statsHelpers.ts src/utils/statsHelpers.summary.test.ts src/__tests__/routes/tasks-tab.test.tsx
git commit -m "fix: chip dark tint, unknown icons, completion rate and a clear-filters test"
```

---

### Task 23: Final Verification

**Files:** none (verification only)

- [ ] **Step 1: Types and unused code**

Run: `npx tsc --noEmit`
Expected: no errors.

Run: `npx tsc --noEmit --noUnusedLocals --noUnusedParameters 2>&1 | grep -v node_modules`
Expected: no errors reported for `app/` or `src/`.

- [ ] **Step 2: Full suite without warnings**

Run: `npm test -- --watchAll=false > <workspace>/full.log 2>&1; grep -cE "console\.(error|warn)" <workspace>/full.log`
Expected: every suite passes; the count is 0.

- [ ] **Step 3: The bundle, with the 16px scale**

Run: `npx expo export --platform android --no-bytecode` (then delete `dist/`)
Expected: the bundle exports. Before deleting `dist/`, check that NativeWind compiled `min-h-11` to 44: `grep -o "min-h-11[^}]\{0,80\}" -r dist | head -3` should show a 44 value (if the compiled format hides it, note that and rely on the device check).

- [ ] **Step 4: Manual device check (needs a person with a phone, tablet or simulator)**

`npx expo start`, light and dark mode, on a phone (ideally a small one) and a tablet:
- Text is Inter everywhere (titles semibold, labels medium), and nothing is cut off or overflowing at 320–360pt with the default and a large system font size.
- Every button reacts to a press; with an external keyboard (Android, or iPad Full Keyboard Access) focus is visible.
- Create, edit, complete, delete tasks and projects: each shows its small toast above the tab bar; turn airplane mode on? (storage can't be forced to fail on device — skip) — the Try again toast is covered by tests.
- Cold-start the app: skeletons don't flicker on a fast load.
- On a landscape tablet: tap tasks in the list (right pane), save, delete, close; open a task from Today; rotate to portrait (pane goes away) and back (same task returns).
- Motion: checkbox ticks, sheets slide up, new tasks fade in, deleted ones fade out, the list doesn't animate on first open or while scrolling; with Reduce Motion on, all of it is still.
- The Stats grid fits on a small phone; the Year grid keeps M/W/F visible while scrolling.

---

## Out of Scope for This Plan

- Undo on toasts and a collapsible sidebar (user decisions: no).
- Search shortcut (Cmd/Ctrl+K) and browsing earlier stats periods (not in the spec's Phase 5 decisions).
- Redirecting `/task/<id>` links into the Tasks pane on wide tablets — in-app taps go there through `useOpenTask`; a deep link still opens the modal.
