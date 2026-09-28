# Todo App — Phase 1: Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up the Expo/TypeScript project with a fully wired, tested navigation shell that adapts between a phone bottom-tab layout and a tablet sidebar layout, with light/dark theming — no task data yet.

**Architecture:** Expo Router provides file-based routing for four tab screens plus two modal routes. A single presentational `AppShell` component picks between `PhoneTabBar` and `TabletSidebar` based on a `useBreakpoint` hook (width ≥768dp = tablet), and is wired into Expo Router's `Tabs` via a thin `AppTabBar` adapter so the presentational components stay unit-testable without a real navigation container. A `useAppTheme` hook computes light/dark `colorScheme` from the system plus an optional AsyncStorage-persisted override, and syncs it into NativeWind at the root layout.

**Tech Stack:** Expo (managed) + TypeScript, Expo Router, NativeWind (Tailwind for RN), `@react-native-async-storage/async-storage`, `lucide-react-native`, Jest (`jest-expo` preset) + `@testing-library/react-native`.

**Spec:** [prd.md](../../../prd.md) — this plan implements §2 (Tech Stack), §12 (Tablet Sidebar Navigation), §13 (Mobile Navigation), §14 (Quick Add entry point only, no form), §20–21 (Color System, Dark Mode), §22 (Responsive Design), §23 (Suggested Pages), and the relevant parts of §24 (Component Architecture) and §33 Phase 1.

## Global Constraints

- Platform: Expo managed workflow, iOS & Android, phone and tablet — no web/desktop target (§2).
- Language: TypeScript throughout (§2).
- Styling: NativeWind (Tailwind classes), not plain `StyleSheet` (§2).
- Icons: `lucide-react-native` only (§2, §3.7).
- State: React Hooks / Context + `useReducer` — no external state library (§2). (Not exercised until Phase 2; no state library may be added now either.)
- Persistence: `@react-native-async-storage/async-storage`, wrapped by a dedicated storage layer when task data arrives in Phase 2 (§2). Only the theme-override key is persisted in this phase.
- Border radius: 8–12px, never 20px+ (§18).
- Transition timing: 150–250ms when animation is introduced (§15) — not exercised in this phase.
- Dark mode background must never be pure `#000000`; use `#0F0F10` background / `#171719` surface / `#27272A` border (§21).
- Light mode: background `#FAFAFA`, surface `#FFFFFF`, border `#E5E7EB`, primary text `#18181B`, secondary text `#71717A` (§20).
- Exactly one accent color: `#2563EB` light / `#3B82F6` dark (§20, mockup reference).
- Tablet breakpoint: width **≥768dp**, detected reactively via `useWindowDimensions` (not `Platform.isPad`) (§22).
- Accessibility: every pressable has `accessibilityRole` and `accessibilityLabel`; minimum touch target 44×44pt (§32).
- No console errors, no unused imports, no dead code (§34).

## Review Focus

- **Breakpoint boundary exactly at 768dp** — spec says "≥768dp = tablet"; an off-by-one would misclassify an iPad Mini-width window as phone. Covered by `useBreakpoint` tests in Task 3.
- **Live rotation / split-view resize** — the layout must switch chrome without an app restart when width crosses 768dp at runtime, not just on first mount. Covered by the rerender test in Task 3.
- **Theme override survives app restart** — a user who picks dark mode manually must not silently revert to system theme next launch. Covered in Task 4.
- **Live system theme changes when no override is set** — if the user never overrides, the app must keep following OS theme changes, not freeze at the value read on first render. Covered in Task 4.
- **First launch with no stored theme key at all** (not just an invalid value) must not crash and must fall back to the system scheme. Covered in Task 4.

---

### Task 1: Project Scaffold & Tooling

**Files:**
- Create (via CLI + manual edits): `package.json`, `tsconfig.json`, `app.json`, `babel.config.js`, `metro.config.js`, `.gitignore`
- Create: `tailwind.config.js`, `global.css`, `nativewind-env.d.ts`
- Create: `jest.config.js`, `jest.setup.js`
- Create: `src/smoke.test.ts`
- Existing files `prd.md` and `mockup/` must be left untouched.

**Interfaces:**
- Produces: a working `npm test` command, NativeWind classes usable via `className`, Expo Router ready to receive routes under `app/`, AsyncStorage auto-mocked in every test file (later tasks rely on this).

- [ ] **Step 1: Scaffold the Expo TypeScript project in place**

```bash
npx create-expo-app@latest . --template blank-typescript
```

- [ ] **Step 2: Add Expo Router and its peer dependencies**

```bash
npx expo install expo-router react-native-safe-area-context react-native-screens expo-linking expo-constants expo-status-bar
```

- [ ] **Step 3: Point the app entry at Expo Router**

In `package.json`, set:
```json
"main": "expo-router/entry"
```
Delete the template's `App.tsx` and `index.ts` (or `index.js`) — Expo Router's entry replaces them. In `app.json`, add a `scheme` for deep linking:
```json
{
  "expo": {
    "scheme": "todoapp"
  }
}
```

- [ ] **Step 4: Install and configure NativeWind**

```bash
npm install nativewind
npm install -D tailwindcss@^3.4.0
npx tailwindcss init
```

Replace `tailwind.config.js` with:
```js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        bg: { DEFAULT: "#FAFAFA", dark: "#0F0F10" },
        surface: { DEFAULT: "#FFFFFF", dark: "#171719" },
        border: { DEFAULT: "#E5E7EB", dark: "#27272A" },
        "text-primary": { DEFAULT: "#18181B", dark: "#FAFAFA" },
        "text-secondary": { DEFAULT: "#71717A", dark: "#A1A1AA" },
        accent: { DEFAULT: "#2563EB", dark: "#3B82F6" },
      },
      borderRadius: {
        sm: "8px",
        DEFAULT: "10px",
        lg: "12px",
      },
    },
  },
  plugins: [],
};
```

Create `global.css`:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

Create `nativewind-env.d.ts`:
```ts
/// <reference types="nativewind/types" />
```

Replace `babel.config.js`:
```js
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ["babel-preset-expo", { jsxImportSource: "nativewind" }],
      "nativewind/babel",
    ],
  };
};
```

Replace `metro.config.js`:
```js
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, { input: "./global.css" });
```

- [ ] **Step 5: Install AsyncStorage and icons**

```bash
npx expo install @react-native-async-storage/async-storage react-native-svg
npm install lucide-react-native
```

- [ ] **Step 6: Install test tooling**

```bash
npx expo install jest-expo jest react-test-renderer
npm install -D @testing-library/react-native @types/jest
```

- [ ] **Step 7: Configure Jest**

Create `jest.config.js`:
```js
module.exports = {
  preset: "jest-expo",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.js"],
  transformIgnorePatterns: [
    "node_modules/(?!((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|nativewind|lucide-react-native)/)",
  ],
};
```

Create `jest.setup.js`:
```js
jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock")
);
```

Add to `package.json` scripts:
```json
"scripts": {
  "test": "jest"
}
```

- [ ] **Step 8: Write and run a smoke test**

Create `src/smoke.test.ts`:
```ts
describe("project scaffold", () => {
  it("runs a basic assertion", () => {
    expect(1 + 1).toBe(2);
  });
});
```

Run: `npm test -- --watchAll=false`
Expected: PASS, 1 test, 1 suite.

- [ ] **Step 9: Initialize git and commit**

```bash
git init
git add -A
git commit -m "chore: scaffold Expo Router + TypeScript + NativeWind + Jest"
```

---

### Task 2: Theme Tokens

**Files:**
- Create: `src/theme/colors.ts`
- Test: `src/theme/colors.test.ts`

**Interfaces:**
- Produces: `colors.light`, `colors.dark` (each with `background`, `surface`, `border`, `textPrimary`, `textSecondary`, `accent`), `projectColors` (keyed `personal`/`coding`/`kuliah`/`kerja`), `priorityColors` (keyed `low`/`medium`/`high`/`urgent`). Later tasks (project/priority UI in Phase 3) import these by name.

- [ ] **Step 1: Write the failing test**

Create `src/theme/colors.test.ts`:
```ts
import { colors, projectColors, priorityColors } from "./colors";

describe("theme colors", () => {
  it("defines a light and dark background, and dark is not pure black", () => {
    expect(colors.light.background).toBe("#FAFAFA");
    expect(colors.dark.background).toBe("#0F0F10");
    expect(colors.dark.background).not.toBe("#000000");
  });

  it("defines exactly one accent color per mode", () => {
    expect(colors.light.accent).toBe("#2563EB");
    expect(colors.dark.accent).toBe("#3B82F6");
  });

  it("defines a color for every default project", () => {
    expect(Object.keys(projectColors).sort()).toEqual(
      ["coding", "kerja", "kuliah", "personal"].sort()
    );
  });

  it("defines a color for every priority level", () => {
    expect(Object.keys(priorityColors).sort()).toEqual(
      ["high", "low", "medium", "urgent"].sort()
    );
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/theme/colors.test.ts`
Expected: FAIL with "Cannot find module './colors'"

- [ ] **Step 3: Write the implementation**

Create `src/theme/colors.ts`:
```ts
export const colors = {
  light: {
    background: "#FAFAFA",
    surface: "#FFFFFF",
    border: "#E5E7EB",
    textPrimary: "#18181B",
    textSecondary: "#71717A",
    accent: "#2563EB",
  },
  dark: {
    background: "#0F0F10",
    surface: "#171719",
    border: "#27272A",
    textPrimary: "#FAFAFA",
    textSecondary: "#A1A1AA",
    accent: "#3B82F6",
  },
} as const;

export const projectColors = {
  personal: "#22C55E",
  coding: "#3B82F6",
  kuliah: "#A855F7",
  kerja: "#F97316",
} as const;

export const priorityColors = {
  low: "#22C55E",
  medium: "#EAB308",
  high: "#F43F5E",
  urgent: "#DC2626",
} as const;

export type ThemeMode = "light" | "dark";
export type ProjectKey = keyof typeof projectColors;
export type PriorityKey = keyof typeof priorityColors;
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/theme/colors.test.ts`
Expected: PASS, 4 tests.

- [ ] **Step 5: Commit**

```bash
git add src/theme/colors.ts src/theme/colors.test.ts
git commit -m "feat: add theme color tokens"
```

---

### Task 3: `useBreakpoint` Hook

**Files:**
- Create: `src/hooks/useBreakpoint.ts`
- Test: `src/hooks/useBreakpoint.test.tsx`

**Interfaces:**
- Consumes: `useWindowDimensions` from `react-native`.
- Produces: `useBreakpoint(): { width: number; isTablet: boolean }` and `TABLET_BREAKPOINT = 768`. `AppShell` (Task 5) calls this directly.

- [ ] **Step 1: Write the failing test**

Create `src/hooks/useBreakpoint.test.tsx`:
```tsx
import { renderHook } from "@testing-library/react-native";
import { useWindowDimensions } from "react-native";
import { useBreakpoint, TABLET_BREAKPOINT } from "./useBreakpoint";

jest.mock("react-native", () => {
  const RN = jest.requireActual("react-native");
  return { ...RN, useWindowDimensions: jest.fn() };
});

const mockedUseWindowDimensions = useWindowDimensions as jest.Mock;

describe("useBreakpoint", () => {
  it("reports phone below the breakpoint", () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 500, height: 900 });
    const { result } = renderHook(() => useBreakpoint());
    expect(result.current.isTablet).toBe(false);
  });

  it("reports tablet exactly at the breakpoint", () => {
    mockedUseWindowDimensions.mockReturnValue({ width: TABLET_BREAKPOINT, height: 1024 });
    const { result } = renderHook(() => useBreakpoint());
    expect(result.current.isTablet).toBe(true);
  });

  it("reports tablet above the breakpoint", () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 1024, height: 768 });
    const { result } = renderHook(() => useBreakpoint());
    expect(result.current.isTablet).toBe(true);
  });

  it("switches class when dimensions change at runtime (e.g. rotation)", () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    const { result, rerender } = renderHook(() => useBreakpoint());
    expect(result.current.isTablet).toBe(false);

    mockedUseWindowDimensions.mockReturnValue({ width: 900, height: 400 });
    rerender({});
    expect(result.current.isTablet).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/hooks/useBreakpoint.test.tsx`
Expected: FAIL with "Cannot find module './useBreakpoint'"

- [ ] **Step 3: Write the implementation**

Create `src/hooks/useBreakpoint.ts`:
```ts
import { useWindowDimensions } from "react-native";

export const TABLET_BREAKPOINT = 768;

export interface Breakpoint {
  width: number;
  isTablet: boolean;
}

export function useBreakpoint(): Breakpoint {
  const { width } = useWindowDimensions();
  return { width, isTablet: width >= TABLET_BREAKPOINT };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/hooks/useBreakpoint.test.tsx`
Expected: PASS, 4 tests.

- [ ] **Step 5: Commit**

```bash
git add src/hooks/useBreakpoint.ts src/hooks/useBreakpoint.test.tsx
git commit -m "feat: add useBreakpoint hook for phone/tablet detection"
```

---

### Task 4: `useAppTheme` Hook

**Files:**
- Create: `src/hooks/useAppTheme.ts`
- Test: `src/hooks/useAppTheme.test.tsx`

**Interfaces:**
- Consumes: `useColorScheme` from `react-native`, `AsyncStorage` from `@react-native-async-storage/async-storage` (auto-mocked per Task 1's `jest.setup.js`).
- Produces: `useAppTheme(): { colorScheme: "light" | "dark"; override: "light" | "dark" | "system"; isLoaded: boolean; setOverride: (value: "light" | "dark" | "system") => Promise<void> }`. Task 6's root layout consumes `colorScheme` and `isLoaded`.

- [ ] **Step 1: Write the failing test**

Create `src/hooks/useAppTheme.test.tsx`:
```tsx
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAppTheme } from "./useAppTheme";

jest.mock("react-native", () => {
  const RN = jest.requireActual("react-native");
  return { ...RN, useColorScheme: jest.fn() };
});

const mockedUseColorScheme = useColorScheme as jest.Mock;

describe("useAppTheme", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    mockedUseColorScheme.mockReturnValue("light");
  });

  it("follows the system scheme when no override is stored", async () => {
    mockedUseColorScheme.mockReturnValue("dark");
    const { result } = renderHook(() => useAppTheme());
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    expect(result.current.colorScheme).toBe("dark");
    expect(result.current.override).toBe("system");
  });

  it("loads a previously saved override and applies it over the system scheme", async () => {
    await AsyncStorage.setItem("theme-override", "dark");
    mockedUseColorScheme.mockReturnValue("light");
    const { result } = renderHook(() => useAppTheme());
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    expect(result.current.colorScheme).toBe("dark");
    expect(result.current.override).toBe("dark");
  });

  it("persists a manual override so it survives the next app launch", async () => {
    const { result } = renderHook(() => useAppTheme());
    await waitFor(() => expect(result.current.isLoaded).toBe(true));

    await act(async () => {
      await result.current.setOverride("dark");
    });

    expect(result.current.colorScheme).toBe("dark");
    expect(await AsyncStorage.getItem("theme-override")).toBe("dark");
  });

  it("falls back to the system scheme on first launch when no key is stored yet", async () => {
    mockedUseColorScheme.mockReturnValue("dark");
    const { result } = renderHook(() => useAppTheme());
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    expect(result.current.colorScheme).toBe("dark");
    expect(result.current.override).toBe("system");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/hooks/useAppTheme.test.tsx`
Expected: FAIL with "Cannot find module './useAppTheme'"

- [ ] **Step 3: Write the implementation**

Create `src/hooks/useAppTheme.ts`:
```ts
import { useCallback, useEffect, useState } from "react";
import { useColorScheme as useSystemColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type ThemeOverride = "light" | "dark" | "system";
export type ColorScheme = "light" | "dark";

const STORAGE_KEY = "theme-override";

export interface AppTheme {
  colorScheme: ColorScheme;
  override: ThemeOverride;
  isLoaded: boolean;
  setOverride: (value: ThemeOverride) => Promise<void>;
}

export function useAppTheme(): AppTheme {
  const systemScheme = useSystemColorScheme();
  const [override, setOverrideState] = useState<ThemeOverride>("system");
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (cancelled) return;
        if (stored === "light" || stored === "dark" || stored === "system") {
          setOverrideState(stored);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const setOverride = useCallback(async (value: ThemeOverride) => {
    setOverrideState(value);
    await AsyncStorage.setItem(STORAGE_KEY, value);
  }, []);

  const colorScheme: ColorScheme =
    override === "system" ? (systemScheme === "dark" ? "dark" : "light") : override;

  return { colorScheme, override, isLoaded, setOverride };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/hooks/useAppTheme.test.tsx`
Expected: PASS, 4 tests.

- [ ] **Step 5: Commit**

```bash
git add src/hooks/useAppTheme.ts src/hooks/useAppTheme.test.tsx
git commit -m "feat: add useAppTheme hook with persisted override"
```

---

### Task 5: `AppShell`, `PhoneTabBar`, `TabletSidebar`

**Files:**
- Create: `src/components/layout/types.ts`
- Create: `src/components/layout/PhoneTabBar.tsx`
- Create: `src/components/layout/TabletSidebar.tsx`
- Create: `src/components/layout/AppShell.tsx`
- Test: `src/components/layout/AppShell.test.tsx`

**Interfaces:**
- Consumes: `useBreakpoint` (Task 3).
- Produces: `NavItem { key: string; label: string; icon: ComponentType<LucideProps> }`, `AppShellProps { items: NavItem[]; activeKey: string; onNavigate: (key: string) => void; onQuickAdd: () => void }`, and `AppShell(props: AppShellProps)`. Task 6's `AppTabBar` adapter consumes `AppShell` and both prop types by these exact names.
- Every pressable in both bar components carries `testID="tab-<key>"` / `testID="sidebar-<key>"` and `testID="quick-add-button"` — Task 6's tests rely on the same `testID` convention.

- [ ] **Step 1: Write the failing test**

Create `src/components/layout/AppShell.test.tsx`:
```tsx
import { render, screen, fireEvent } from "@testing-library/react-native";
import { useWindowDimensions } from "react-native";
import { Home } from "lucide-react-native";
import { AppShell } from "./AppShell";
import type { NavItem } from "./types";

jest.mock("react-native", () => {
  const RN = jest.requireActual("react-native");
  return { ...RN, useWindowDimensions: jest.fn() };
});

const mockedUseWindowDimensions = useWindowDimensions as jest.Mock;

const items: NavItem[] = [
  { key: "index", label: "Today", icon: Home },
  { key: "tasks", label: "Tasks", icon: Home },
  { key: "stats", label: "Stats", icon: Home },
  { key: "settings", label: "Settings", icon: Home },
];

describe("AppShell", () => {
  it("renders the phone tab bar below the tablet breakpoint", () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    render(<AppShell items={items} activeKey="index" onNavigate={jest.fn()} onQuickAdd={jest.fn()} />);
    expect(screen.getByTestId("phone-tab-bar")).toBeTruthy();
    expect(screen.queryByTestId("tablet-sidebar")).toBeNull();
  });

  it("renders the tablet sidebar at/above the tablet breakpoint", () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 900, height: 1200 });
    render(<AppShell items={items} activeKey="index" onNavigate={jest.fn()} onQuickAdd={jest.fn()} />);
    expect(screen.getByTestId("tablet-sidebar")).toBeTruthy();
    expect(screen.queryByTestId("phone-tab-bar")).toBeNull();
  });

  it("calls onNavigate with the pressed item's key", () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    const onNavigate = jest.fn();
    render(<AppShell items={items} activeKey="index" onNavigate={onNavigate} onQuickAdd={jest.fn()} />);
    fireEvent.press(screen.getByTestId("tab-tasks"));
    expect(onNavigate).toHaveBeenCalledWith("tasks");
  });

  it("calls onQuickAdd when the quick add button is pressed", () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    const onQuickAdd = jest.fn();
    render(<AppShell items={items} activeKey="index" onNavigate={jest.fn()} onQuickAdd={onQuickAdd} />);
    fireEvent.press(screen.getByTestId("quick-add-button"));
    expect(onQuickAdd).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/components/layout/AppShell.test.tsx`
Expected: FAIL with "Cannot find module './AppShell'"

- [ ] **Step 3: Write the implementation**

Create `src/components/layout/types.ts`:
```ts
import type { ComponentType } from "react";
import type { LucideProps } from "lucide-react-native";

export interface NavItem {
  key: string;
  label: string;
  icon: ComponentType<LucideProps>;
}

export interface AppShellProps {
  items: NavItem[];
  activeKey: string;
  onNavigate: (key: string) => void;
  onQuickAdd: () => void;
}
```

Create `src/components/layout/PhoneTabBar.tsx`:
```tsx
import { Pressable, Text, View } from "react-native";
import { Plus } from "lucide-react-native";
import type { AppShellProps, NavItem } from "./types";

export function PhoneTabBar({ items, activeKey, onNavigate, onQuickAdd }: AppShellProps) {
  const firstHalf = items.slice(0, 2);
  const secondHalf = items.slice(2);

  return (
    <View
      className="flex-row items-center justify-between border-t border-border bg-surface px-2 py-2 dark:border-border-dark dark:bg-surface-dark"
      testID="phone-tab-bar"
    >
      {firstHalf.map((item) => (
        <TabButton key={item.key} item={item} active={item.key === activeKey} onPress={() => onNavigate(item.key)} />
      ))}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Quick add task"
        onPress={onQuickAdd}
        className="h-11 w-11 items-center justify-center rounded-full bg-accent dark:bg-accent-dark"
        testID="quick-add-button"
      >
        <Plus color="#FFFFFF" size={22} />
      </Pressable>
      {secondHalf.map((item) => (
        <TabButton key={item.key} item={item} active={item.key === activeKey} onPress={() => onNavigate(item.key)} />
      ))}
    </View>
  );
}

function TabButton({ item, active, onPress }: { item: NavItem; active: boolean; onPress: () => void }) {
  const Icon = item.icon;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.label}
      onPress={onPress}
      className="min-h-11 min-w-11 items-center justify-center px-2"
      testID={`tab-${item.key}`}
    >
      <Icon size={20} color={active ? "#2563EB" : "#71717A"} />
      <Text className={active ? "text-xs text-accent dark:text-accent-dark" : "text-xs text-text-secondary"}>
        {item.label}
      </Text>
    </Pressable>
  );
}
```

Create `src/components/layout/TabletSidebar.tsx`:
```tsx
import { Pressable, ScrollView, Text, View } from "react-native";
import { Plus } from "lucide-react-native";
import type { AppShellProps, NavItem } from "./types";

export function TabletSidebar({ items, activeKey, onNavigate, onQuickAdd }: AppShellProps) {
  return (
    <View
      className="w-64 border-r border-border bg-surface px-3 py-4 dark:border-border-dark dark:bg-surface-dark"
      testID="tablet-sidebar"
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Quick add task"
        onPress={onQuickAdd}
        className="mb-4 min-h-11 flex-row items-center gap-2 rounded-lg bg-accent px-3 py-2 dark:bg-accent-dark"
        testID="quick-add-button"
      >
        <Plus color="#FFFFFF" size={18} />
        <Text className="font-medium text-white">Add task</Text>
      </Pressable>
      <ScrollView>
        {items.map((item) => (
          <SidebarButton key={item.key} item={item} active={item.key === activeKey} onPress={() => onNavigate(item.key)} />
        ))}
      </ScrollView>
    </View>
  );
}

function SidebarButton({ item, active, onPress }: { item: NavItem; active: boolean; onPress: () => void }) {
  const Icon = item.icon;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.label}
      onPress={onPress}
      className={`mb-1 min-h-11 flex-row items-center gap-3 rounded-lg px-3 py-2 ${active ? "bg-accent/10" : ""}`}
      testID={`sidebar-${item.key}`}
    >
      <Icon size={18} color={active ? "#2563EB" : "#71717A"} />
      <Text
        className={
          active
            ? "font-medium text-accent dark:text-accent-dark"
            : "text-text-primary dark:text-text-primary-dark"
        }
      >
        {item.label}
      </Text>
    </Pressable>
  );
}
```

Create `src/components/layout/AppShell.tsx`:
```tsx
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { PhoneTabBar } from "./PhoneTabBar";
import { TabletSidebar } from "./TabletSidebar";
import type { AppShellProps } from "./types";

export function AppShell(props: AppShellProps) {
  const { isTablet } = useBreakpoint();
  return isTablet ? <TabletSidebar {...props} /> : <PhoneTabBar {...props} />;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/components/layout/AppShell.test.tsx`
Expected: PASS, 4 tests.

- [ ] **Step 5: Commit**

```bash
git add src/components/layout/types.ts src/components/layout/PhoneTabBar.tsx src/components/layout/TabletSidebar.tsx src/components/layout/AppShell.tsx src/components/layout/AppShell.test.tsx
git commit -m "feat: add AppShell with phone tab bar and tablet sidebar"
```

---

### Task 6: Wire Into Expo Router

**Files:**
- Create: `src/components/layout/AppTabBar.tsx`
- Test: `src/components/layout/AppTabBar.test.tsx`
- Create: `app/(tabs)/_layout.tsx`
- Create: `app/(tabs)/index.tsx`
- Create: `app/(tabs)/tasks.tsx`
- Create: `app/(tabs)/stats.tsx`
- Create: `app/(tabs)/settings.tsx`
- Create: `app/task/[id].tsx`
- Create: `app/quick-add.tsx`
- Create: `app/_layout.tsx`

**Interfaces:**
- Consumes: `AppShell`, `NavItem` (Task 5), `useAppTheme` (Task 4), `useRouter`/`useLocalSearchParams` from `expo-router`, `BottomTabBarProps` from `@react-navigation/bottom-tabs` (installed transitively by `expo-router`/`@react-navigation/bottom-tabs`; run `npx expo install @react-navigation/bottom-tabs` if TypeScript cannot resolve the type).
- Produces: the four tab routes (`index`, `tasks`, `stats`, `settings`), plus modal routes `task/[id]` and `quick-add` that Phase 2+ plans will fill in.

- [ ] **Step 1: Write the failing test**

Create `src/components/layout/AppTabBar.test.tsx`:
```tsx
import { render, screen, fireEvent } from "@testing-library/react-native";
import { useRouter } from "expo-router";
import { AppTabBar } from "./AppTabBar";

jest.mock("expo-router", () => ({
  useRouter: jest.fn(),
}));

const mockedUseRouter = useRouter as jest.Mock;

function buildProps(activeIndex: number, navigate: jest.Mock) {
  const routes = [
    { key: "index", name: "index" },
    { key: "tasks", name: "tasks" },
    { key: "stats", name: "stats" },
    { key: "settings", name: "settings" },
  ];
  return {
    state: { routes, index: activeIndex } as any,
    navigation: { navigate } as any,
    descriptors: {} as any,
    insets: { top: 0, bottom: 0, left: 0, right: 0 } as any,
  };
}

describe("AppTabBar", () => {
  beforeEach(() => {
    mockedUseRouter.mockReturnValue({ push: jest.fn() });
  });

  it("maps route names to labelled nav items", () => {
    render(<AppTabBar {...buildProps(0, jest.fn())} />);
    expect(screen.getByText("Today")).toBeTruthy();
    expect(screen.getByText("Tasks")).toBeTruthy();
    expect(screen.getByText("Stats")).toBeTruthy();
    expect(screen.getByText("Settings")).toBeTruthy();
  });

  it("navigates using the route name when a tab is pressed", () => {
    const navigate = jest.fn();
    render(<AppTabBar {...buildProps(0, navigate)} />);
    fireEvent.press(screen.getByTestId("tab-tasks"));
    expect(navigate).toHaveBeenCalledWith("tasks");
  });

  it("pushes the quick-add route instead of navigating a tab", () => {
    const push = jest.fn();
    mockedUseRouter.mockReturnValue({ push });
    render(<AppTabBar {...buildProps(0, jest.fn())} />);
    fireEvent.press(screen.getByTestId("quick-add-button"));
    expect(push).toHaveBeenCalledWith("/quick-add");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/components/layout/AppTabBar.test.tsx`
Expected: FAIL with "Cannot find module './AppTabBar'"

- [ ] **Step 3: Write the adapter**

Create `src/components/layout/AppTabBar.tsx`:
```tsx
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useRouter } from "expo-router";
import { Home, ListTodo, BarChart3, Settings } from "lucide-react-native";
import { AppShell } from "./AppShell";
import type { NavItem } from "./types";

const ICONS: Record<string, NavItem["icon"]> = {
  index: Home,
  tasks: ListTodo,
  stats: BarChart3,
  settings: Settings,
};

const LABELS: Record<string, string> = {
  index: "Today",
  tasks: "Tasks",
  stats: "Stats",
  settings: "Settings",
};

export function AppTabBar({ state, navigation }: BottomTabBarProps) {
  const router = useRouter();

  const items: NavItem[] = state.routes.map((route) => ({
    key: route.name,
    label: LABELS[route.name] ?? route.name,
    icon: ICONS[route.name] ?? Home,
  }));

  const activeKey = state.routes[state.index].name;

  return (
    <AppShell
      items={items}
      activeKey={activeKey}
      onNavigate={(key) => navigation.navigate(key)}
      onQuickAdd={() => router.push("/quick-add")}
    />
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/components/layout/AppTabBar.test.tsx`
Expected: PASS, 3 tests.

- [ ] **Step 5: Wire the routes**

Create `app/(tabs)/_layout.tsx`:
```tsx
import { Tabs } from "expo-router";
import { AppTabBar } from "../../src/components/layout/AppTabBar";

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <AppTabBar {...props} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="tasks" />
      <Tabs.Screen name="stats" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}
```

Create `app/(tabs)/index.tsx`:
```tsx
import { Text, View } from "react-native";

export default function TodayScreen() {
  return (
    <View className="flex-1 bg-bg px-4 pt-4 dark:bg-bg-dark">
      <Text className="text-2xl font-semibold text-text-primary dark:text-text-primary-dark">Today</Text>
    </View>
  );
}
```

Create `app/(tabs)/tasks.tsx`:
```tsx
import { Text, View } from "react-native";

export default function TasksScreen() {
  return (
    <View className="flex-1 bg-bg px-4 pt-4 dark:bg-bg-dark">
      <Text className="text-2xl font-semibold text-text-primary dark:text-text-primary-dark">Tasks</Text>
    </View>
  );
}
```

Create `app/(tabs)/stats.tsx`:
```tsx
import { Text, View } from "react-native";

export default function StatsScreen() {
  return (
    <View className="flex-1 bg-bg px-4 pt-4 dark:bg-bg-dark">
      <Text className="text-2xl font-semibold text-text-primary dark:text-text-primary-dark">Productivity</Text>
    </View>
  );
}
```

Create `app/(tabs)/settings.tsx`:
```tsx
import { Text, View } from "react-native";

export default function SettingsScreen() {
  return (
    <View className="flex-1 bg-bg px-4 pt-4 dark:bg-bg-dark">
      <Text className="text-2xl font-semibold text-text-primary dark:text-text-primary-dark">Settings</Text>
    </View>
  );
}
```

Create `app/task/[id].tsx`:
```tsx
import { useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <View className="flex-1 bg-bg px-4 pt-4 dark:bg-bg-dark">
      <Text className="text-lg text-text-primary dark:text-text-primary-dark">Edit task {id}</Text>
    </View>
  );
}
```

Create `app/quick-add.tsx`:
```tsx
import { Text, View } from "react-native";

export default function QuickAddScreen() {
  return (
    <View className="flex-1 bg-bg px-4 pt-4 dark:bg-bg-dark">
      <Text className="text-lg text-text-primary dark:text-text-primary-dark">What needs to be done?</Text>
    </View>
  );
}
```

Create `app/_layout.tsx` (root layout — syncs `useAppTheme` into NativeWind's runtime color scheme):
```tsx
import "../global.css";
import { useEffect } from "react";
import { Stack } from "expo-router";
import { useColorScheme as useNativeWindColorScheme } from "nativewind";
import { useAppTheme } from "../src/hooks/useAppTheme";

export default function RootLayout() {
  const { colorScheme, isLoaded } = useAppTheme();
  const { setColorScheme } = useNativeWindColorScheme();

  useEffect(() => {
    if (isLoaded) {
      setColorScheme(colorScheme);
    }
  }, [isLoaded, colorScheme, setColorScheme]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="task/[id]" options={{ presentation: "modal" }} />
      <Stack.Screen name="quick-add" options={{ presentation: "modal" }} />
    </Stack>
  );
}
```

- [ ] **Step 6: Verify the whole project type-checks and all tests pass**

Run: `npx tsc --noEmit`
Expected: no errors. If `BottomTabBarProps` fails to resolve, run `npx expo install @react-navigation/bottom-tabs` and re-check.

Run: `npm test -- --watchAll=false`
Expected: PASS — all suites from Tasks 1–6 green (smoke, colors, useBreakpoint, useAppTheme, AppShell, AppTabBar).

- [ ] **Step 7: Manual smoke check**

Run: `npx expo start`, open the app on a phone-sized simulator/device and a tablet-sized one (or resize the web/dev-client window). Confirm: bottom tab bar on phone, left sidebar on tablet; tapping `+` opens the Quick Add modal; toggling the OS dark mode setting changes the app's background/text colors without restarting.

- [ ] **Step 8: Commit**

```bash
git add app src/components/layout/AppTabBar.tsx src/components/layout/AppTabBar.test.tsx
git commit -m "feat: wire AppShell into Expo Router tabs and modal routes"
```

---

## Out of Scope for This Plan

Task data, AsyncStorage-backed `storage/taskStorage.ts` / `storage/projectStorage.ts`, `TasksContext`/`ProjectsContext`, search/filter/sort, the Productivity tabs (Overview/Insights/Streaks), toasts, empty/loading states, and animation are **Phase 2–5** per prd.md §33, and will each get their own plan document once this foundation is reviewed and merged.
