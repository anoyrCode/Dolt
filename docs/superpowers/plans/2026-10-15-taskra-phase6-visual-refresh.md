# Taskra — Phase 6: Visual Refresh Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bring the app back to the original mockup's look — bold page titles, soft-blue active states, lighter chips and fields, a shared primary button — and add the Taskra header, Today's summary cards and Today's All / To Do / Completed tabs.

**Architecture:** Tokens first: new color tokens live in both `tailwind.config.js` (NativeWind classes with `dark:` pairs) and `src/theme/colors.ts` (JS colors), kept in step by a test; Inter Bold joins the `Text` weight mapping. Shared pieces then carry the look to every screen: `ScreenHeader` (brand + page title), `SectionTitle`, `TextField` + `inputStyles`, `Button`, and restyled `SegmentedControl` / `Chip` / `Checkbox`. Today gets pure selectors (`summarizeToday` with `overdue`, `filterTodayTasks`), a `TodaySummary` component, and a `TaskList` header slot so its top block scrolls with the list.

**Tech Stack:** Expo SDK 57, Expo Router, NativeWind 4 (`inlineRem: 16`), `@expo-google-fonts/inter`, lucide-react-native, Jest + `@testing-library/react-native` 14 (async `render`; `fireEvent` returns a promise — await it).

**Spec:** [docs/superpowers/specs/2026-10-15-visual-refresh-design.md](../specs/2026-10-15-visual-refresh-design.md) — binding; where this plan and the spec disagree, the spec wins. [prd.md](../../../prd.md) §11, §12, §16–§21, §32 stay binding except where the spec changes them.

**Builds on (current code — use these exact names):**
- `src/components/ui/Text.tsx`: the only `Text`; weight comes from `font-medium` / `font-semibold` via `weightFromClassName` in `src/theme/fonts.ts`; without loaded fonts it falls back to `fontWeight` (tests run without fonts, so weight shows as `fontWeight: "500"` etc.).
- `src/components/ui/Touchable.tsx`: the only pressable; `accessibilityRole` + `accessibilityLabel` required; 44pt minimum.
- `src/hooks/useBreakpoint.ts`: `useBreakpoint(): { width, isTablet, isTwoPane }`, `TABLET_BREAKPOINT = 768`.
- `src/utils/taskSelectors.ts`: `selectTodayTasks`, `selectUpcomingTasks`, `summarizeToday`, `getGreeting`; `src/utils/dateHelpers.ts`: `isOverdue(dueDate?, dueTime?, referenceDate)`, `formatTodayHeading`.
- `src/components/tasks/TaskList.tsx` props: `tasks, projects, onToggle, onPressTask, emptyState, now?, footer?, selectedId?`.
- `src/test-utils/contrast.ts`: `contrastRatio(a, b)`.
- `src/test-utils/renderWithProviders.tsx`: `renderWithProviders(ui)`.
- Tests mock window size with `jest.mock("react-native/Libraries/Utilities/useWindowDimensions")` and `(useWindowDimensions as jest.Mock).mockReturnValue({ width, height, scale, fontScale })`. Unmocked, Jest's window is 750×1334 with `fontScale: 2` (a phone).
- lucide icons render `aria-hidden`: look them up with `{ includeHiddenElements: true }`.
- In Jest, NativeWind leaves `className` on host views, so tests may assert class names (existing tests do).

## Global Constraints

- Font: Inter only. Weights 400 / 500 / 600, plus **700 only for page titles, big numbers and the "Taskra" wordmark**; weight comes from `font-medium` / `font-semibold` / `font-bold` in the class list (Tailwind's `fontWeight` plugin stays off).
- Type scale: page title `text-3xl font-bold tracking-title` (30px, −0.6); big numbers `font-bold tracking-number` (−0.5); wordmark `text-lg font-bold tracking-brand` (18px, −0.3); section/card title `text-base font-semibold` primary, sentence case, never `uppercase`; task title `text-base font-medium`; metadata `text-[13px]`.
- Colors (light / dark): `bg` #F7F8FA / #0F0F10; `muted` #F1F3F6 / #1F1F23; `text-on-muted` #52525B / #A1A1AA; `accent-soft` #E0EAFF / #1C3360; `accent-soft-fg` #1D4ED8 / #93C5FD; `success` #15803D / #4ADE80; `success-soft` #E8F7EE / #12261A; `danger` #DC2626 / #F87171; `danger-soft` #FDECEC / #2A1515. Primary button `bg-accent` (#2563EB) in **both** themes.
- Every new tint class has its `dark:` pair in the same file (enforced by a codebase rule from Task 1).
- Radius: cards `rounded-lg` (12px); fields, buttons, chips, segmented track `rounded` (10px); segment and logo `rounded-sm` (8px); checkbox `rounded-md` (6px). No shadow except the phone add button (opacity 0.15, radius 8).
- Fields: `min-h-12` (48pt), white `bg-surface`, border turns `border-accent dark:border-accent-dark` while a text input is focused.
- Touch targets stay ≥ 44pt; every control keeps its role, label and existing testID.
- Copy: "Taskra"; summary labels "task today" / "tasks today", "completed", "overdue"; tabs "All (N)", "To Do (N)", "Completed (N)"; empty To Do "All done for today." / "Completed tasks are under Completed."; empty Completed "Nothing completed yet today." / "Tasks you finish today show up here."
- Carried over: NativeWind classes with `dark:` counterparts; JS colors from `colors[scheme]`; no `Text` / `Pressable` from `react-native` outside `Text.tsx` / `Touchable.tsx`; no unused imports; tests run in `Asia/Jakarta`.
- Verification per stage: `npm test` green, `npx expo export --platform android --output-dir "$TEMP/taskra-export"` succeeds, then the user checks on the phone with `npx expo start --tunnel` (light and dark). No web build — `react-native-web` / `react-dom` are not installed.

## Review Focus

- **Completing the last open task while on "To Do"** — the list must switch to "All done for today.", not go blank or keep a stale row (Task 12 test).
- **320pt phones and large system text** — the three summary tiles must stack their icon above the number instead of overflowing (Task 11 tests at width 320 and `fontScale` 1.5).
- **Dark mode on new tints** — a tint class without its `dark:` pair would paint a light patch in dark mode (Task 1 codebase rule).
- **Rotation between phone and tablet** — the Taskra mark must move from the tab header to the sidebar without showing twice (Task 9 rerender test).
- **A task due today whose time has passed** — it counts in both "tasks today" and "overdue"; a finished one counts in neither overdue nor To Do (Task 10 tests).

---

## Stage 1 — Foundation

### Task 1: Color tokens

**Files:**
- Modify: `tailwind.config.js`
- Modify: `src/theme/colors.ts`
- Test: `src/theme/colors.test.ts`
- Test: `src/__tests__/codebaseRules.test.ts`

**Interfaces:**
- Produces: Tailwind color tokens `bg` (changed), `muted`, `text-on-muted`, `accent-soft`, `accent-soft-fg`, `success`, `success-soft`, `danger`, `danger-soft` — each `{ DEFAULT, dark }`, giving classes like `bg-accent-soft` / `dark:bg-accent-soft-dark`. JS colors `colors[scheme].{ background, surface, border, muted, textPrimary, textSecondary, textOnMuted, accent, accentSoft, accentSoftFg, success, successSoft, danger, dangerSoft }`.

- [ ] **Step 1: Write the failing tests**

In `src/theme/colors.test.ts`, change the background assertion and add the tint checks. Replace the first `it(...)` block with:

```ts
  it("defines a light and dark background, and dark is not pure black", () => {
    expect(colors.light.background).toBe("#F7F8FA");
    expect(colors.dark.background).toBe("#0F0F10");
    expect(colors.dark.background).not.toBe("#000000");
  });
```

Append after the `contribution shades` describe:

```ts
describe("tints", () => {
  it.each(["light", "dark"] as const)("keep text and icons readable on the new surfaces (%s)", (scheme) => {
    const c = colors[scheme];
    expect(contrastRatio(c.textSecondary, c.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(c.accentSoftFg, c.accentSoft)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(c.textOnMuted, c.muted)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(c.success, c.successSoft)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(c.danger, c.dangerSoft)).toBeGreaterThanOrEqual(3);
  });

  it.each(["light", "dark"] as const)("make the active tint stand apart from the muted track and the surface (%s)", (scheme) => {
    const c = colors[scheme];
    const minimum = scheme === "light" ? 1.08 : 1.3;
    expect(contrastRatio(c.accentSoft, c.muted)).toBeGreaterThanOrEqual(minimum);
    expect(contrastRatio(c.accentSoft, c.surface)).toBeGreaterThanOrEqual(1.2);
  });

  it("keeps white button text readable on the button fill used in both themes", () => {
    expect(contrastRatio("#FFFFFF", colors.light.accent)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("Tailwind tokens", () => {
  const tailwindColors = require("../../tailwind.config.js").theme.extend.colors;
  const pairs: [string, keyof typeof colors.light][] = [
    ["bg", "background"],
    ["surface", "surface"],
    ["border", "border"],
    ["muted", "muted"],
    ["text-primary", "textPrimary"],
    ["text-secondary", "textSecondary"],
    ["text-on-muted", "textOnMuted"],
    ["accent", "accent"],
    ["accent-soft", "accentSoft"],
    ["accent-soft-fg", "accentSoftFg"],
    ["success", "success"],
    ["success-soft", "successSoft"],
    ["danger", "danger"],
    ["danger-soft", "dangerSoft"],
  ];

  it.each(pairs)("keeps the %s class in step with colors.%s", (token, key) => {
    expect(tailwindColors[token]).toEqual({ DEFAULT: colors.light[key], dark: colors.dark[key] });
  });
});
```

In `src/__tests__/codebaseRules.test.ts`, add inside `describe("codebase rules", ...)`:

```ts
  it("pairs every tint class with its dark-mode class (§21)", () => {
    const pairs = [
      ["bg-muted", "dark:bg-muted-dark"],
      ["bg-accent-soft", "dark:bg-accent-soft-dark"],
      ["text-accent-soft-fg", "dark:text-accent-soft-fg-dark"],
      ["text-text-on-muted", "dark:text-text-on-muted-dark"],
      ["bg-success-soft", "dark:bg-success-soft-dark"],
      ["bg-danger-soft", "dark:bg-danger-soft-dark"],
    ];
    const count = (source: string, className: string) =>
      source.match(new RegExp(`(^|[\\s"'\`])${className.replace(/[:]/g, "\\:")}(?=[\\s"'\`]|$)`, "g"))?.length ?? 0;
    const offenders = files.flatMap((file) => {
      const source = readFileSync(file, "utf8");
      return pairs
        .filter(([light, dark]) => count(source, light) !== count(source, dark))
        .map(([light]) => `${relative(ROOT, file)}: ${light}`);
    });
    expect(offenders).toEqual([]);
  });
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx jest src/theme/colors.test.ts src/__tests__/codebaseRules.test.ts`
Expected: FAIL — background is `#FAFAFA`, `colors.light.accentSoft` is undefined, Tailwind has no `muted` token. (The codebase rule passes already — nothing uses the tints yet.)

- [ ] **Step 3: Add the tokens**

`tailwind.config.js` — replace the `colors` object (the `letterSpacing` tokens come in Task 2):

```js
      colors: {
        bg: { DEFAULT: "#F7F8FA", dark: "#0F0F10" },
        surface: { DEFAULT: "#FFFFFF", dark: "#171719" },
        border: { DEFAULT: "#E5E7EB", dark: "#27272A" },
        muted: { DEFAULT: "#F1F3F6", dark: "#1F1F23" },
        "text-primary": { DEFAULT: "#18181B", dark: "#FAFAFA" },
        "text-secondary": { DEFAULT: "#71717A", dark: "#A1A1AA" },
        "text-on-muted": { DEFAULT: "#52525B", dark: "#A1A1AA" },
        accent: { DEFAULT: "#2563EB", dark: "#3B82F6" },
        "accent-soft": { DEFAULT: "#E0EAFF", dark: "#1C3360" },
        "accent-soft-fg": { DEFAULT: "#1D4ED8", dark: "#93C5FD" },
        success: { DEFAULT: "#15803D", dark: "#4ADE80" },
        "success-soft": { DEFAULT: "#E8F7EE", dark: "#12261A" },
        danger: { DEFAULT: "#DC2626", dark: "#F87171" },
        "danger-soft": { DEFAULT: "#FDECEC", dark: "#2A1515" },
      },
```

`src/theme/colors.ts` — replace `colors`:

```ts
// Mirrored by the Tailwind tokens in tailwind.config.js (kept in step by colors.test.ts).
export const colors = {
  light: {
    background: "#F7F8FA",
    surface: "#FFFFFF",
    border: "#E5E7EB",
    muted: "#F1F3F6",
    textPrimary: "#18181B",
    textSecondary: "#71717A",
    textOnMuted: "#52525B",
    accent: "#2563EB",
    accentSoft: "#E0EAFF",
    accentSoftFg: "#1D4ED8",
    success: "#15803D",
    successSoft: "#E8F7EE",
    danger: "#DC2626",
    dangerSoft: "#FDECEC",
  },
  dark: {
    background: "#0F0F10",
    surface: "#171719",
    border: "#27272A",
    muted: "#1F1F23",
    textPrimary: "#FAFAFA",
    textSecondary: "#A1A1AA",
    textOnMuted: "#A1A1AA",
    accent: "#3B82F6",
    accentSoft: "#1C3360",
    accentSoftFg: "#93C5FD",
    success: "#4ADE80",
    successSoft: "#12261A",
    danger: "#F87171",
    dangerSoft: "#2A1515",
  },
} as const;
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx jest src/theme/colors.test.ts src/__tests__/codebaseRules.test.ts`
Expected: PASS.

- [ ] **Step 5: Run the whole suite**

Run: `npm test`
Expected: PASS (only the page background shade changed).

- [ ] **Step 6: Commit**

```bash
git add tailwind.config.js src/theme/colors.ts src/theme/colors.test.ts src/__tests__/codebaseRules.test.ts
git commit -m "feat: add the soft tint, muted and status color tokens"
```

---

### Task 2: Inter Bold and letter-spacing tokens

**Files:**
- Modify: `src/theme/fonts.ts`
- Modify: `src/components/AppFontsGate.tsx`
- Modify: `tailwind.config.js`
- Test: `src/components/ui/Text.test.tsx`
- Test: `src/components/AppFontsGate.test.tsx`

**Interfaces:**
- Produces: `FontWeightName = "regular" | "medium" | "semibold" | "bold"`; `INTER_FAMILIES.bold === "Inter_700Bold"`; `weightFromClassName` returns `"bold"` for `font-bold`. Tailwind classes `tracking-title` (−0.6px), `tracking-number` (−0.5px), `tracking-brand` (−0.3px).

- [ ] **Step 1: Write the failing tests**

`src/components/ui/Text.test.tsx` — in the first test add a bold line and assertion:

```tsx
  it("uses Inter at the weight its class names once the fonts are ready", async () => {
    await render(
      <FontsReadyContext.Provider value={true}>
        <Text className="text-3xl font-bold">Bold</Text>
        <Text className="text-base font-semibold">Semibold</Text>
        <Text className="text-sm font-medium">Medium</Text>
        <Text className="text-sm">Regular</Text>
      </FontsReadyContext.Provider>
    );
    expect(flatStyle("Bold").fontFamily).toBe("Inter_700Bold");
    expect(flatStyle("Semibold").fontFamily).toBe("Inter_600SemiBold");
    expect(flatStyle("Medium").fontFamily).toBe("Inter_500Medium");
    expect(flatStyle("Regular").fontFamily).toBe("Inter_400Regular");
    expect(flatStyle("Semibold").fontWeight).toBeUndefined();
  });
```

Add a fallback test and extend the class-name test:

```tsx
  it("falls back to a 700 system weight for bold while Inter isn't available", async () => {
    await render(<Text className="font-bold">Bold</Text>);
    expect(flatStyle("Bold")).toMatchObject({ fontWeight: "700" });
  });
```

```tsx
  it("reads the weight from whole class names only", () => {
    expect(weightFromClassName("text-3xl font-bold")).toBe("bold");
    expect(weightFromClassName("font-semibold text-xs")).toBe("semibold");
    expect(weightFromClassName("text-xs font-medium")).toBe("medium");
    expect(weightFromClassName("text-font-boldish")).toBe("regular");
    expect(weightFromClassName("text-font-mediumish")).toBe("regular");
    expect(weightFromClassName(undefined)).toBe("regular");
  });
```

`src/components/AppFontsGate.test.tsx` — add `Inter_700Bold: "inter-700.ttf",` to the `jest.mock` factory, and change the first test to:

```tsx
  it("loads the four Inter weights under the names the app uses", async () => {
    mockedUseFonts.mockReturnValue([false, null]);
    await renderGate();
    expect(mockedUseFonts).toHaveBeenCalledWith({
      Inter_400Regular: "inter-400.ttf",
      Inter_500Medium: "inter-500.ttf",
      Inter_600SemiBold: "inter-600.ttf",
      Inter_700Bold: "inter-700.ttf",
    });
  });
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx jest src/components/ui/Text.test.tsx src/components/AppFontsGate.test.tsx`
Expected: FAIL — "Bold" resolves to `Inter_400Regular`; `useFonts` called without `Inter_700Bold`.

- [ ] **Step 3: Implement**

`src/theme/fonts.ts`:

```ts
export type FontWeightName = "regular" | "medium" | "semibold" | "bold";

// The names Inter is registered under when it loads (AppFontsGate, §19). Bold
// is only for page titles, big numbers and the Taskra wordmark.
export const INTER_FAMILIES: Record<FontWeightName, string> = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
};

const FALLBACK_WEIGHTS: Record<FontWeightName, TextStyle["fontWeight"]> = {
  regular: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
};
```

and in `weightFromClassName`, add as the first check:

```ts
  if (className && /(^|\s)font-bold(\s|$)/.test(className)) return "bold";
```

`src/components/AppFontsGate.tsx`:

```tsx
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, useFonts } from "@expo-google-fonts/inter";
```

```tsx
  const [loaded, error] = useFonts({
    [INTER_FAMILIES.regular]: Inter_400Regular,
    [INTER_FAMILIES.medium]: Inter_500Medium,
    [INTER_FAMILIES.semibold]: Inter_600SemiBold,
    [INTER_FAMILIES.bold]: Inter_700Bold,
  });
```

`tailwind.config.js` — inside `theme.extend`, after `borderRadius`:

```js
      // Tightened tracking for Inter at display sizes (visual refresh §4.1).
      letterSpacing: {
        title: "-0.6px",
        number: "-0.5px",
        brand: "-0.3px",
      },
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx jest src/components/ui/Text.test.tsx src/components/AppFontsGate.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/theme/fonts.ts src/components/AppFontsGate.tsx tailwind.config.js src/components/ui/Text.test.tsx src/components/AppFontsGate.test.tsx
git commit -m "feat: load Inter Bold for titles and big numbers"
```

---

### Task 3: Screen and section titles

**Files:**
- Create: `src/components/layout/ScreenHeader.tsx`
- Create: `src/components/ui/SectionTitle.tsx`
- Modify: `app/(tabs)/index.tsx`, `app/(tabs)/tasks.tsx`, `app/(tabs)/stats.tsx`, `app/(tabs)/settings.tsx`
- Modify: `src/components/tasks/UpcomingList.tsx`, `src/components/layout/TabletSidebar.tsx`, `src/components/ui/Sheet.tsx`, `src/components/tasks/TaskFilterBar.tsx`, `src/components/stats/StatsCard.tsx`
- Test: `src/components/layout/ScreenHeader.test.tsx`, `src/components/ui/SectionTitle.test.tsx`, `src/__tests__/codebaseRules.test.ts`

**Interfaces:**
- Consumes: `font-bold`, `tracking-title` (Task 2).
- Produces: `ScreenHeader({ title: string; subtitle?: string })` (testID `screen-header`, title has `accessibilityRole="header"`); `SectionTitle({ children: string; className?: string })` (header role).

- [ ] **Step 1: Write the failing tests**

`src/components/layout/ScreenHeader.test.tsx`:

```tsx
import { StyleSheet } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { ScreenHeader } from "./ScreenHeader";

describe("ScreenHeader", () => {
  it("marks the page title as the screen's header and draws it bold", async () => {
    await render(<ScreenHeader title="Tasks" />);
    const title = screen.getByRole("header", { name: "Tasks" });
    expect(StyleSheet.flatten(title.props.style)).toMatchObject({ fontWeight: "700" });
    expect(title.props.className).toContain("text-3xl");
    expect(title.props.className).toContain("tracking-title");
  });

  it("shows the line under the title only when given one", async () => {
    const { rerender } = await render(<ScreenHeader title="Productivity" subtitle="Track your progress and stay consistent." />);
    expect(screen.getByText("Track your progress and stay consistent.")).toBeTruthy();
    await rerender(<ScreenHeader title="Settings" />);
    expect(screen.queryByText("Track your progress and stay consistent.")).toBeNull();
  });
});
```

`src/components/ui/SectionTitle.test.tsx`:

```tsx
import { StyleSheet } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { SectionTitle } from "./SectionTitle";

describe("SectionTitle", () => {
  it("is a semibold header in sentence case", async () => {
    await render(<SectionTitle className="mt-6">Appearance</SectionTitle>);
    const title = screen.getByRole("header", { name: "Appearance" });
    expect(StyleSheet.flatten(title.props.style)).toMatchObject({ fontWeight: "600" });
    expect(title.props.className).not.toContain("uppercase");
    expect(title.props.className).toContain("mt-6");
  });
});
```

`src/__tests__/codebaseRules.test.ts` — add:

```ts
  it("never shouts a label in capitals (visual refresh §4.1)", () => {
    const offenders = files
      .filter((file) => /(^|[\s"'`])uppercase(?=[\s"'`]|$)/.test(readFileSync(file, "utf8")))
      .map((file) => relative(ROOT, file));
    expect(offenders).toEqual([]);
  });
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx jest src/components/layout/ScreenHeader.test.tsx src/components/ui/SectionTitle.test.tsx src/__tests__/codebaseRules.test.ts`
Expected: FAIL — modules not found; the uppercase rule lists `app/(tabs)/index.tsx`, `app/(tabs)/settings.tsx`, `TabletSidebar.tsx`, `UpcomingList.tsx`, `TaskFilterBar.tsx`, `Sheet.tsx`.

- [ ] **Step 3: Create the components**

`src/components/layout/ScreenHeader.tsx`:

```tsx
import { View } from "react-native";
import { Text } from "../ui/Text";

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
}

// Every tab's title block: a bold 30px page title with tightened tracking and
// an optional line under it (visual refresh §4.1).
export function ScreenHeader({ title, subtitle }: ScreenHeaderProps) {
  return (
    <View testID="screen-header">
      <Text accessibilityRole="header" className="text-3xl font-bold tracking-title text-text-primary dark:text-text-primary-dark">
        {title}
      </Text>
      {subtitle ? (
        <Text className="mt-1 text-base text-text-secondary dark:text-text-secondary-dark">{subtitle}</Text>
      ) : null}
    </View>
  );
}
```

`src/components/ui/SectionTitle.tsx`:

```tsx
import { Text } from "./Text";

interface SectionTitleProps {
  children: string;
  // Spacing only, e.g. "mt-6" or "px-4 py-3".
  className?: string;
}

// A section or card heading: 16px semibold in sentence case (visual refresh §4.1).
export function SectionTitle({ children, className = "" }: SectionTitleProps) {
  return (
    <Text
      accessibilityRole="header"
      className={`text-base font-semibold text-text-primary dark:text-text-primary-dark ${className}`}
    >
      {children}
    </Text>
  );
}
```

- [ ] **Step 4: Adopt them**

`app/(tabs)/index.tsx` — import `ScreenHeader` from `../../src/components/layout/ScreenHeader` and `SectionTitle` from `../../src/components/ui/SectionTitle`; replace the greeting and date `Text`s with:

```tsx
      <ScreenHeader title={getGreeting(now)} subtitle={formatTodayHeading(now)} />
```

and the uppercase "Today" label with:

```tsx
          <SectionTitle className="mt-6">Today</SectionTitle>
```

`app/(tabs)/tasks.tsx` — import `ScreenHeader`; replace the "Tasks" `Text` with `<ScreenHeader title="Tasks" />`.

`app/(tabs)/stats.tsx` — import `ScreenHeader`; replace the "Productivity" `Text` and the subtitle `Text` with:

```tsx
          <ScreenHeader title="Productivity" subtitle="Track your progress and stay consistent." />
```

`app/(tabs)/settings.tsx` — delete the local `SectionHeader` and the `ReactNode` import; import `ScreenHeader` and `SectionTitle`; move the title inside the scroll view so it scrolls with the page:

```tsx
    <SafeAreaView edges={["top"]} className="flex-1 bg-bg dark:bg-bg-dark">
      <ScrollView contentContainerClassName="px-4 pb-8 pt-4">
        <ScreenHeader title="Settings" />
        <SectionTitle className="mb-2 mt-6">Appearance</SectionTitle>
```

and `<SectionTitle className="mb-2 mt-6">Projects</SectionTitle>` for the second header.

`src/components/tasks/UpcomingList.tsx` — import `SectionTitle` from `../ui/SectionTitle`; replace the "Upcoming" `Text` with `<SectionTitle>Upcoming</SectionTitle>`.

`src/components/layout/TabletSidebar.tsx` — import `SectionTitle` from `../ui/SectionTitle`; replace the "Projects" `Text` with `<SectionTitle className="mb-1 mt-6 px-3">Projects</SectionTitle>`.

`src/components/ui/Sheet.tsx` — import `SectionTitle` from `./SectionTitle`; replace the title `Text` with `<SectionTitle className="px-4 py-3">{title}</SectionTitle>`; drop the `Text` import if nothing else uses it.

`src/components/tasks/TaskFilterBar.tsx` — import `SectionTitle` from `../ui/SectionTitle`; replace the "Order" `Text` with `<SectionTitle className="px-4 pb-1 pt-4">Order</SectionTitle>`; drop the `Text` import if unused.

`src/components/stats/StatsCard.tsx` — import `SectionTitle` from `../ui/SectionTitle`; replace the title `Text` with `<SectionTitle>{title}</SectionTitle>`.

- [ ] **Step 5: Run the tests**

Run: `npm test`
Expected: PASS. If a route test queried a removed uppercase label by role and now finds two headers with the same name, narrow it with `{ name: ... }` rather than removing the header role.

- [ ] **Step 6: Commit**

```bash
git add src/components/layout/ScreenHeader.tsx src/components/layout/ScreenHeader.test.tsx src/components/ui/SectionTitle.tsx src/components/ui/SectionTitle.test.tsx src/__tests__/codebaseRules.test.ts "app/(tabs)" src/components/tasks/UpcomingList.tsx src/components/layout/TabletSidebar.tsx src/components/ui/Sheet.tsx src/components/tasks/TaskFilterBar.tsx src/components/stats/StatsCard.tsx
git commit -m "feat: bold page titles and sentence-case section titles"
```

---

### Task 4: Numbers, task titles and metadata

**Files:**
- Modify: `src/components/stats/StatCard.tsx`, `src/components/stats/StreaksPanel.tsx`, `src/components/stats/SummaryGrid.tsx`, `src/components/stats/InsightsPanel.tsx`
- Modify: `src/components/tasks/TaskItem.tsx`, `src/components/ui/Badge.tsx`
- Test: `src/components/stats/StatCard.test.tsx`, `src/components/tasks/TaskItem.test.tsx`, `src/components/ui/Badge.test.tsx`

**Interfaces:**
- Consumes: `font-bold`, `tracking-number` (Task 2).

- [ ] **Step 1: Write the failing tests**

`src/components/stats/StatCard.test.tsx` — add `import { StyleSheet } from "react-native";` and inside `describe("StatCard", ...)`:

```tsx
  it("draws the count bold with tightened tracking", async () => {
    await render(<StatCard label="Today" period="day" stat={{ count: 3, change: { kind: "none" } }} testID="stat" />);
    const count = screen.getByText("3");
    expect(StyleSheet.flatten(count.props.style)).toMatchObject({ fontWeight: "700" });
    expect(count.props.className).toContain("tracking-number");
  });
```

`src/components/tasks/TaskItem.test.tsx` — add `import { StyleSheet } from "react-native";` (if not imported) and:

```tsx
  it("draws an open task's title at medium weight and a done one at regular", async () => {
    const { rerender } = await render(<TaskItem task={buildTask()} project={project} onToggle={jest.fn()} onPress={jest.fn()} />);
    expect(StyleSheet.flatten(screen.getByText("Design dashboard").props.style)).toMatchObject({ fontWeight: "500" });
    await rerender(
      <TaskItem task={buildTask({ completed: true, completedAt: "2026-09-28T01:00:00.000Z" })} project={project} onToggle={jest.fn()} onPress={jest.fn()} />
    );
    expect(StyleSheet.flatten(screen.getByText("Design dashboard").props.style)).toMatchObject({ fontWeight: "400" });
  });
```

`src/components/ui/Badge.test.tsx`:

```tsx
  it("sets its label at the 13px metadata size", async () => {
    await render(<Badge label="High" color="#F43F5E" testID="badge" />);
    expect(screen.getByText("High").props.className).toContain("text-[13px]");
  });
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx jest src/components/stats/StatCard.test.tsx src/components/tasks/TaskItem.test.tsx src/components/ui/Badge.test.tsx`
Expected: FAIL — count weight "600", title weight "400", badge class `text-xs`.

- [ ] **Step 3: Implement**

- `StatCard.tsx`: count `Text` → `className="mt-1 text-2xl font-bold tracking-number text-text-primary dark:text-text-primary-dark"`.
- `StreaksPanel.tsx`: current → `text-4xl font-bold tracking-number …`; longest → `text-2xl font-bold tracking-number …` (keep the color classes).
- `SummaryGrid.tsx`: value → `text-xl font-bold tracking-number …`.
- `InsightsPanel.tsx`: `day-total` → `text-3xl font-bold tracking-number …`.
- `TaskItem.tsx`: open title → `"text-base font-medium text-text-primary dark:text-text-primary-dark"` (done title unchanged); the `completedText` and `dueText` `Text`s change `text-xs` → `text-[13px]` (overdue keeps `font-medium text-red-600 dark:text-red-400`).
- `Badge.tsx`: label `text-xs` → `text-[13px]`.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/stats src/components/tasks/TaskItem.tsx src/components/tasks/TaskItem.test.tsx src/components/ui/Badge.tsx src/components/ui/Badge.test.tsx
git commit -m "feat: bold stat numbers, medium task titles, 13px metadata"
```

**Stage 1 check:** run the export command from Global Constraints, then ask the user to look at Today, Stats and Settings on the phone.

---

## Stage 2 — Shared components

### Task 5: Soft-blue active states

**Files:**
- Modify: `src/components/ui/SegmentedControl.tsx`, `src/components/ui/Chip.tsx`, `src/components/tasks/TaskItem.tsx`, `src/components/layout/TabletSidebar.tsx`, `src/components/tasks/TaskForm.tsx`
- Test: `src/components/ui/SegmentedControl.test.tsx`, `src/components/ui/Chip.test.tsx`, `src/components/tasks/TaskItem.test.tsx`, `src/components/tasks/TaskForm.test.tsx`

**Interfaces:**
- Consumes: `bg-muted`, `bg-accent-soft`, `text-accent-soft-fg`, `text-text-on-muted` and `colors[scheme].accentSoftFg` (Task 1).
- Produces: `SegmentedControl` track testID `${testID}-track`.

- [ ] **Step 1: Write the failing tests**

`SegmentedControl.test.tsx`:

```tsx
  it("tints the chosen segment on a muted track in both themes", async () => {
    await render(
      <SegmentedControl options={options} value="active" onChange={jest.fn()} accessibilityLabel="Status" testID="status" />
    );
    expect(screen.getByTestId("status-track").props.className).toContain("dark:bg-muted-dark");
    expect(screen.getByText("Active").props.className).toContain("dark:text-accent-soft-fg-dark");
    expect(screen.getByText("All").props.className).toContain("dark:text-text-on-muted-dark");
  });
```

`Chip.test.tsx` — change the last test's expectation to:

```tsx
    expect(screen.getByTestId("chip-frame").props.className).toContain("dark:bg-accent-soft-dark");
```

and add:

```tsx
  it("sits on the surface with a dark label while inactive", async () => {
    await render(<Chip label="Priority" active={false} onPress={jest.fn()} accessibilityLabel="Priority filter" testID="chip" />);
    expect(screen.getByTestId("chip-frame").props.className).toContain("dark:bg-surface-dark");
    expect(screen.getByText("Priority").props.className).toContain("text-text-primary");
  });
```

`TaskItem.test.tsx` — in "marks the row selected…" change `toContain("bg-accent/10")` to `toContain("dark:bg-accent-soft-dark")`.

`TaskForm.test.tsx` — add (the file's `renderForm()` helper renders with priority defaulting to Medium):

```tsx
  it("tints the chosen priority with the soft accent", async () => {
    await renderForm();
    expect(screen.getByText("Medium").props.className).toContain("dark:text-accent-soft-fg-dark");
    expect(screen.getByText("Low").props.className).not.toContain("accent-soft");
  });
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx jest src/components/ui/SegmentedControl.test.tsx src/components/ui/Chip.test.tsx src/components/tasks/TaskItem.test.tsx src/components/tasks/TaskForm.test.tsx`
Expected: FAIL on the new class assertions.

- [ ] **Step 3: Implement**

`SegmentedControl.tsx` — track and segments:

```tsx
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      className="flex-row rounded bg-muted p-1 dark:bg-muted-dark"
      testID={`${testID}-track`}
    >
```

```tsx
            className={`min-h-11 flex-1 items-center justify-center rounded-sm ${
              selected ? "bg-accent-soft dark:bg-accent-soft-dark" : ""
            }`}
```

```tsx
              className={
                selected
                  ? "text-sm font-semibold text-accent-soft-fg dark:text-accent-soft-fg-dark"
                  : "text-sm text-text-on-muted dark:text-text-on-muted-dark"
              }
```

`Chip.tsx` — frame, label and clear icon:

```tsx
      className={`min-h-11 flex-row items-center rounded border ${
        active
          ? "border-transparent bg-accent-soft dark:bg-accent-soft-dark"
          : "border-border bg-surface dark:border-border-dark dark:bg-surface-dark"
      }`}
```

```tsx
          className={
            active
              ? "text-sm font-medium text-accent-soft-fg dark:text-accent-soft-fg-dark"
              : "text-sm text-text-primary dark:text-text-primary-dark"
          }
```

```tsx
          <X size={14} color={palette.accentSoftFg} />
```

`TaskItem.tsx` — selected row: `selected ? "bg-accent-soft dark:bg-accent-soft-dark" : ""`.

`TabletSidebar.tsx` — `SidebarButton`:

```tsx
      className={`mb-1 min-h-11 flex-row items-center gap-3 rounded-lg px-3 py-2 ${
        active ? "bg-accent-soft dark:bg-accent-soft-dark" : ""
      }`}
```

```tsx
      <Icon size={18} color={active ? palette.accentSoftFg : palette.textSecondary} />
      <Text
        className={
          active
            ? "font-medium text-accent-soft-fg dark:text-accent-soft-fg-dark"
            : "text-text-primary dark:text-text-primary-dark"
        }
      >
```

`TaskForm.tsx` — priority choice:

```tsx
                  className={`min-h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded border ${
                    selected
                      ? "border-accent bg-accent-soft dark:border-accent-dark dark:bg-accent-soft-dark"
                      : "border-border bg-surface dark:border-border-dark dark:bg-surface-dark"
                  }`}
```

```tsx
                    className={
                      selected
                        ? "text-sm font-semibold text-accent-soft-fg dark:text-accent-soft-fg-dark"
                        : "text-sm text-text-secondary dark:text-text-secondary-dark"
                    }
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test`
Expected: PASS (includes the Task 1 dark-pair rule).

- [ ] **Step 5: Commit**

```bash
git add src/components/ui/SegmentedControl.tsx src/components/ui/SegmentedControl.test.tsx src/components/ui/Chip.tsx src/components/ui/Chip.test.tsx src/components/tasks/TaskItem.tsx src/components/tasks/TaskItem.test.tsx src/components/layout/TabletSidebar.tsx src/components/tasks/TaskForm.tsx src/components/tasks/TaskForm.test.tsx
git commit -m "feat: soft-blue active states for segments, chips and selections"
```

---

### Task 6: Form fields with a focus border

**Files:**
- Create: `src/components/ui/inputStyles.ts`
- Create: `src/components/ui/TextField.tsx`
- Modify: `src/components/tasks/TaskForm.tsx`, `src/components/projects/ProjectForm.tsx`, `src/components/ui/SearchBar.tsx`, `src/components/ui/Dropdown.tsx`, `src/components/ui/DateTimeField.tsx`
- Test: `src/components/ui/TextField.test.tsx`, `src/components/ui/SearchBar.test.tsx`

**Interfaces:**
- Produces: `FIELD_FRAME: string` (`"rounded border bg-surface dark:bg-surface-dark"`); `fieldBorder(focused: boolean): string`; `TextField(props: Omit<TextInputProps, "placeholderTextColor" | "style"> & { className?: string })`; `SearchBar` frame testID `${testID}-frame`.

- [ ] **Step 1: Write the failing tests**

`src/components/ui/TextField.test.tsx`:

```tsx
import { fireEvent, render, screen } from "@testing-library/react-native";
import { TextField } from "./TextField";

describe("TextField", () => {
  it("turns its border accent while focused and back when blurred", async () => {
    await render(<TextField accessibilityLabel="Title" testID="field" />);
    const field = () => screen.getByTestId("field");
    expect(field().props.className).toContain("dark:border-border-dark");
    await fireEvent(field(), "focus");
    expect(field().props.className).toContain("dark:border-accent-dark");
    expect(field().props.className).not.toContain("border-border");
    await fireEvent(field(), "blur");
    expect(field().props.className).toContain("dark:border-border-dark");
  });

  it("still reports focus and blur to the caller", async () => {
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    await render(<TextField accessibilityLabel="Title" onFocus={onFocus} onBlur={onBlur} testID="field" />);
    await fireEvent(screen.getByTestId("field"), "focus");
    await fireEvent(screen.getByTestId("field"), "blur");
    expect(onFocus).toHaveBeenCalled();
    expect(onBlur).toHaveBeenCalled();
  });

  it("is 48pt tall on one line and a taller box when multiline", async () => {
    const { rerender } = await render(<TextField accessibilityLabel="Title" testID="field" />);
    expect(screen.getByTestId("field").props.className).toContain("min-h-12");
    await rerender(<TextField accessibilityLabel="Description" multiline testID="field" />);
    expect(screen.getByTestId("field").props.className).toContain("min-h-24");
    expect(screen.getByTestId("field").props.className).not.toContain("min-h-12");
  });
});
```

`src/components/ui/SearchBar.test.tsx` — add:

```tsx
  it("outlines its frame in the accent while the search is being typed", async () => {
    await render(<SearchBar value="" onChangeText={jest.fn()} />);
    await fireEvent(screen.getByTestId("search"), "focus");
    expect(screen.getByTestId("search-frame").props.className).toContain("dark:border-accent-dark");
    await fireEvent(screen.getByTestId("search"), "blur");
    expect(screen.getByTestId("search-frame").props.className).toContain("dark:border-border-dark");
  });
```

(Import `fireEvent` in that file if it is not already imported.)

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx jest src/components/ui/TextField.test.tsx src/components/ui/SearchBar.test.tsx`
Expected: FAIL — `TextField` not found; no `search-frame`.

- [ ] **Step 3: Create the shared field styles and TextField**

`src/components/ui/inputStyles.ts`:

```ts
// The frame every form field shares (visual refresh §5): white, 10px corners.
// Heights are added by each field (min-h-12 for one line).
export const FIELD_FRAME = "rounded border bg-surface dark:bg-surface-dark";

// Accent while a text field has the keyboard, neutral otherwise.
export function fieldBorder(focused: boolean): string {
  return focused ? "border-accent dark:border-accent-dark" : "border-border dark:border-border-dark";
}
```

`src/components/ui/TextField.tsx`:

```tsx
import { useState } from "react";
import { TextInput, type TextInputProps } from "react-native";
import { useColorScheme } from "nativewind";
import { colors } from "../../theme/colors";
import { useFontStyle } from "../../theme/fonts";
import { FIELD_FRAME, fieldBorder } from "./inputStyles";

interface TextFieldProps extends Omit<TextInputProps, "placeholderTextColor" | "style"> {
  // Extra layout classes, e.g. "py-2".
  className?: string;
}

// A form text input on Inter whose border turns accent while it is being typed in.
export function TextField({ className = "", multiline, onFocus, onBlur, ...rest }: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  const fontStyle = useFontStyle();
  return (
    <TextInput
      {...rest}
      multiline={multiline}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      placeholderTextColor={palette.textSecondary}
      className={`${multiline ? "min-h-24 py-2" : "min-h-12"} ${FIELD_FRAME} ${fieldBorder(focused)} px-3 text-base text-text-primary dark:text-text-primary-dark ${className}`}
      style={fontStyle}
    />
  );
}
```

- [ ] **Step 4: Adopt it**

`TaskForm.tsx` — import `TextField` from `../ui/TextField`; replace the title `TextInput` with:

```tsx
          <TextField
            value={title}
            onChangeText={(text) => {
              setTitle(text);
              if (titleError) setTitleError(null);
            }}
            placeholder="What needs to be done?"
            autoFocus={autoFocusTitle}
            returnKeyType="done"
            onSubmitEditing={handleSubmit}
            accessibilityLabel="Title"
            testID="task-title-input"
          />
```

and the description `TextInput` with:

```tsx
          <TextField
            value={description}
            onChangeText={setDescription}
            placeholder="Add more details (optional)"
            multiline
            textAlignVertical="top"
            accessibilityLabel="Description"
            testID="task-description-input"
          />
```

Delete `inputClass`, `fontStyle`, `palette`, and the now-unused imports (`TextInput`, `useColorScheme`, `colors`, `useFontStyle`); keep `priorityColors` (import it alone from `../../theme/colors`).

`ProjectForm.tsx` — import `TextField` from `../ui/TextField`; replace the name `TextInput` with:

```tsx
          <TextField
            value={name}
            onChangeText={(text) => {
              setName(text);
              if (nameError) setNameError(null);
            }}
            placeholder="Project name"
            maxLength={PROJECT_NAME_MAX_LENGTH}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={handleSubmit}
            accessibilityLabel="Name"
            testID="project-name-input"
          />
```

Delete `fontStyle`, `palette` and the unused imports (`TextInput`, `useColorScheme`, `colors`, `useFontStyle`).

`SearchBar.tsx` — add `useState` and the field styles; the frame becomes:

```tsx
  const [focused, setFocused] = useState(false);
```

```tsx
    <View
      className={`min-h-12 flex-row items-center gap-2 pl-3 ${FIELD_FRAME} ${fieldBorder(focused)}`}
      testID={`${testID}-frame`}
    >
```

and on its `TextInput` add `onFocus={() => setFocused(true)}` and `onBlur={() => setFocused(false)}`.

`Dropdown.tsx` — import `FIELD_FRAME, fieldBorder` from `./inputStyles`; the trigger's class becomes:

```tsx
        className={`min-h-12 flex-row items-center gap-2 px-3 ${FIELD_FRAME} ${fieldBorder(false)}`}
```

`DateTimeField.tsx` — same import; the trigger's class becomes:

```tsx
          className={`min-h-12 flex-1 flex-row items-center gap-2 px-3 ${FIELD_FRAME} ${fieldBorder(false)} ${
            disabled ? "opacity-50" : ""
          }`}
```

- [ ] **Step 5: Run the tests**

Run: `npm test`
Expected: PASS — form tests still find `task-title-input`, `task-description-input`, `project-name-input` and `search`.

- [ ] **Step 6: Commit**

```bash
git add src/components/ui/inputStyles.ts src/components/ui/TextField.tsx src/components/ui/TextField.test.tsx src/components/ui/SearchBar.tsx src/components/ui/SearchBar.test.tsx src/components/ui/Dropdown.tsx src/components/ui/DateTimeField.tsx src/components/tasks/TaskForm.tsx src/components/projects/ProjectForm.tsx
git commit -m "feat: white 48pt fields with an accent border while typing"
```

---

### Task 7: Shared primary Button

**Files:**
- Create: `src/components/ui/Button.tsx`
- Modify: `src/components/tasks/TaskForm.tsx`, `src/components/projects/ProjectForm.tsx`, `src/components/ui/EmptyState.tsx`, `src/components/layout/TabletSidebar.tsx`
- Test: `src/components/ui/Button.test.tsx`

**Interfaces:**
- Produces: `Button({ label: string; onPress: () => void; icon?: IconComponent; disabled?: boolean; accessibilityLabel?: string; className?: string; testID?: string })`.

- [ ] **Step 1: Write the failing test**

`src/components/ui/Button.test.tsx`:

```tsx
import { StyleSheet } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Plus } from "lucide-react-native";
import { Button } from "./Button";

describe("Button", () => {
  it("shows a semibold label and runs its action", async () => {
    const onPress = jest.fn();
    await render(<Button label="Create Task" onPress={onPress} testID="submit" />);
    expect(StyleSheet.flatten(screen.getByText("Create Task").props.style)).toMatchObject({ fontWeight: "600" });
    await fireEvent.press(screen.getByTestId("submit"));
    expect(onPress).toHaveBeenCalled();
  });

  it("is named by its label unless given a spoken label", async () => {
    const { rerender } = await render(<Button label="Create Task" onPress={jest.fn()} />);
    expect(screen.getByRole("button", { name: "Create Task" })).toBeTruthy();
    await rerender(<Button label="Add task" accessibilityLabel="Quick add task" onPress={jest.fn()} />);
    expect(screen.getByRole("button", { name: "Quick add task" })).toBeTruthy();
  });

  it("ignores presses and says so while disabled", async () => {
    const onPress = jest.fn();
    await render(<Button label="Save" onPress={onPress} disabled testID="save" />);
    await fireEvent.press(screen.getByTestId("save"));
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByTestId("save").props.accessibilityState).toMatchObject({ disabled: true });
  });

  it("draws an optional icon before the label", async () => {
    await render(<Button label="Add task" icon={Plus} onPress={jest.fn()} />);
    expect(screen.getByTestId("button-icon", { includeHiddenElements: true })).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx jest src/components/ui/Button.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement**

`src/components/ui/Button.tsx`:

```tsx
import type { IconComponent } from "../../types/icon";
import { Text } from "./Text";
import { Touchable } from "./Touchable";

interface ButtonProps {
  label: string;
  onPress: () => void;
  icon?: IconComponent;
  disabled?: boolean;
  // When the spoken name should differ from the visible label.
  accessibilityLabel?: string;
  // Spacing only, e.g. "mt-4" — never colors.
  className?: string;
  testID?: string;
}

// The app's primary action (visual refresh §5): #2563EB in both themes (white
// on the dark accent #3B82F6 is only 3.68:1), 48pt tall, semibold label.
export function Button({ label, onPress, icon: Icon, disabled = false, accessibilityLabel, className = "", testID }: ButtonProps) {
  return (
    <Touchable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-12 flex-row items-center justify-center gap-2 rounded bg-accent px-4 ${disabled ? "opacity-50" : ""} ${className}`}
      testID={testID}
    >
      {Icon ? <Icon size={18} color="#FFFFFF" testID="button-icon" /> : null}
      <Text className="text-base font-semibold text-white">{label}</Text>
    </Touchable>
  );
}
```

- [ ] **Step 4: Adopt it**

Each file imports `Button` from its relative path (`../ui/Button` in `tasks/`, `projects/`, `layout/`; `./Button` in `ui/`).

- `TaskForm.tsx`: replace the submit `Touchable` with `<Button label={submitLabel} onPress={handleSubmit} testID="task-submit" />`; drop the `Touchable` import only if nothing else uses it (the priority choices still do — keep it).
- `ProjectForm.tsx`: replace the submit `Touchable` with `<Button label={submitLabel} onPress={handleSubmit} disabled={unchanged} testID="project-submit" />`; drop the `Touchable` import if unused.
- `EmptyState.tsx`: replace the action `Touchable` with `<Button label={actionLabel} onPress={onAction} className="mt-4" testID="empty-state-action" />`; drop the `Touchable` import.
- `TabletSidebar.tsx`: replace the "Add task" `Touchable` with:

```tsx
      <Button label="Add task" accessibilityLabel="Quick add task" icon={Plus} onPress={onQuickAdd} className="mb-4" testID="quick-add-button" />
```

- [ ] **Step 5: Run the tests**

Run: `npm test`
Expected: PASS — `task-submit`, `project-submit`, `empty-state-action` and `quick-add-button` keep their testIDs.

- [ ] **Step 6: Commit**

```bash
git add src/components/ui/Button.tsx src/components/ui/Button.test.tsx src/components/tasks/TaskForm.tsx src/components/projects/ProjectForm.tsx src/components/ui/EmptyState.tsx src/components/layout/TabletSidebar.tsx
git commit -m "feat: one 48pt primary Button for every main action"
```

---

### Task 8: Checkbox and phone tab bar

**Files:**
- Modify: `src/components/ui/Checkbox.tsx`, `src/components/layout/PhoneTabBar.tsx`
- Test: `src/components/ui/Checkbox.test.tsx`, `src/components/layout/AppShell.test.tsx`

- [ ] **Step 1: Write the failing tests**

`Checkbox.test.tsx` — extend "draws the unchecked box…":

```tsx
  it("draws the unchecked box with a border that stays visible in both themes", async () => {
    await render(<Checkbox checked={false} accessibilityLabel="Mark done" onChange={jest.fn()} testID="cb" />);
    const boxClass = screen.getByTestId("cb-box").props.className;
    expect(boxClass).toContain("border-text-secondary");
    expect(boxClass).toContain("dark:border-text-secondary-dark");
    expect(boxClass).toContain("rounded-md");
    expect(boxClass).toContain("border-[1.5px]");
  });
```

`AppShell.test.tsx` — add `import { StyleSheet } from "react-native";` (merge with the existing `react-native` import) and:

```tsx
  it("raises the phone's add button into a 52pt circle with a faint shadow", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    await render(
      <AppShell items={items} activeKey="index" onNavigate={jest.fn()} onQuickAdd={jest.fn()} insets={zeroInsets} />
    );
    const style = StyleSheet.flatten(screen.getByTestId("quick-add-button").props.style);
    expect(style).toMatchObject({ shadowOpacity: 0.15, shadowRadius: 8 });
    expect(StyleSheet.flatten(screen.getByText("Today").props.style)).toMatchObject({ fontWeight: "500" });
  });
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx jest src/components/ui/Checkbox.test.tsx src/components/layout/AppShell.test.tsx`
Expected: FAIL — `rounded-sm border-2`; no shadow; active label weight "400".

- [ ] **Step 3: Implement**

`Checkbox.tsx`:

```tsx
          className={
            checked
              ? "h-[22px] w-[22px] items-center justify-center rounded-md bg-accent"
              : "h-[22px] w-[22px] rounded-md border-[1.5px] border-text-secondary dark:border-text-secondary-dark"
          }
```

and the check mark `size={14}`.

`PhoneTabBar.tsx` — above the component:

```tsx
// The one raised element in the app (visual refresh §4.4).
const ADD_BUTTON_SHADOW = {
  shadowColor: "#2563EB",
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.15,
  shadowRadius: 8,
  elevation: 3,
};
```

the add button:

```tsx
      <Touchable
        accessibilityRole="button"
        accessibilityLabel="Quick add task"
        onPress={onQuickAdd}
        className="h-[52px] w-[52px] items-center justify-center rounded-full bg-accent"
        style={ADD_BUTTON_SHADOW}
        testID="quick-add-button"
      >
        <Plus color="#FFFFFF" size={24} />
      </Touchable>
```

and the active tab label: `active ? "text-xs font-medium text-accent dark:text-accent-dark" : …`.

The bar grows from 60pt to 68pt (8pt padding top and bottom around the 52pt button) — still under `PHONE_TAB_BAR_CLEARANCE = 72` in `src/components/ui/ToastHost.tsx`, so leave that constant.

- [ ] **Step 4: Run the tests**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/ui/Checkbox.tsx src/components/ui/Checkbox.test.tsx src/components/layout/PhoneTabBar.tsx src/components/layout/AppShell.test.tsx
git commit -m "feat: softer checkbox and a raised 52pt add button"
```

**Stage 2 check:** export, then the user opens Add Task, Tasks (filters, search) and Stats on the phone in light and dark.

---

## Stage 3 — Taskra header

### Task 9: BrandMark on phone tabs and the tablet sidebar

**Files:**
- Create: `src/components/layout/BrandMark.tsx`
- Modify: `src/components/layout/ScreenHeader.tsx`, `src/components/layout/TabletSidebar.tsx`, `app.json`
- Test: `src/components/layout/BrandMark.test.tsx`, `src/components/layout/ScreenHeader.test.tsx`, `src/components/layout/AppShell.test.tsx`

**Interfaces:**
- Consumes: `ScreenHeader` (Task 3), `useBreakpoint`.
- Produces: `BrandMark()` (testID `brand-mark`, accessible label "Taskra").

- [ ] **Step 1: Write the failing tests**

`src/components/layout/BrandMark.test.tsx`:

```tsx
import { StyleSheet } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { BrandMark } from "./BrandMark";

describe("BrandMark", () => {
  it("reads as Taskra and is not a control", async () => {
    await render(<BrandMark />);
    expect(screen.getByTestId("brand-mark").props.accessibilityLabel).toBe("Taskra");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("sets the wordmark bold", async () => {
    await render(<BrandMark />);
    expect(StyleSheet.flatten(screen.getByText("Taskra").props.style)).toMatchObject({ fontWeight: "700" });
  });
});
```

`ScreenHeader.test.tsx` — add at the top:

```tsx
import { useWindowDimensions } from "react-native";

jest.mock("react-native/Libraries/Utilities/useWindowDimensions");
const mockedUseWindowDimensions = useWindowDimensions as jest.Mock;

beforeEach(() => mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900, scale: 2, fontScale: 1 }));
```

(merge `useWindowDimensions` into the existing `react-native` import) and add:

```tsx
  it("shows the Taskra mark above the title on a phone", async () => {
    await render(<ScreenHeader title="Tasks" />);
    expect(screen.getByTestId("brand-mark")).toBeTruthy();
  });

  it("leaves the mark to the sidebar on a tablet, also after rotating", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 900, height: 1200, scale: 2, fontScale: 1 });
    const { rerender } = await render(<ScreenHeader title="Tasks" />);
    expect(screen.queryByTestId("brand-mark")).toBeNull();
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900, scale: 2, fontScale: 1 });
    await rerender(<ScreenHeader title="Tasks" />);
    expect(screen.getAllByTestId("brand-mark")).toHaveLength(1);
  });
```

`AppShell.test.tsx` — add:

```tsx
  it("puts the Taskra mark at the top of the tablet sidebar only", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 900, height: 1200 });
    const { rerender } = await render(
      <AppShell items={items} activeKey="index" onNavigate={jest.fn()} onQuickAdd={jest.fn()} insets={zeroInsets} />
    );
    expect(screen.getByTestId("brand-mark")).toBeTruthy();
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    await rerender(<AppShell items={items} activeKey="index" onNavigate={jest.fn()} onQuickAdd={jest.fn()} insets={zeroInsets} />);
    expect(screen.queryByTestId("brand-mark")).toBeNull();
  });
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx jest src/components/layout`
Expected: FAIL — `BrandMark` not found; no `brand-mark` in header or sidebar.

- [ ] **Step 3: Implement**

`src/components/layout/BrandMark.tsx`:

```tsx
import { View } from "react-native";
import { Check } from "lucide-react-native";
import { Text } from "../ui/Text";

// The Taskra logo and wordmark (visual refresh §6.1): above every phone tab and
// at the top of the tablet sidebar. Decoration with a name, not a control.
export function BrandMark() {
  return (
    <View accessible accessibilityLabel="Taskra" className="min-h-11 flex-row items-center gap-2" testID="brand-mark">
      <View className="h-7 w-7 items-center justify-center rounded-sm bg-accent">
        <Check size={18} color="#FFFFFF" strokeWidth={3} />
      </View>
      <Text className="text-lg font-bold tracking-brand text-text-primary dark:text-text-primary-dark">Taskra</Text>
    </View>
  );
}
```

`ScreenHeader.tsx`:

```tsx
import { View } from "react-native";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { Text } from "../ui/Text";
import { BrandMark } from "./BrandMark";
```

```tsx
export function ScreenHeader({ title, subtitle }: ScreenHeaderProps) {
  // On tablets the sidebar carries the mark (§6.1), so it never shows twice.
  const { isTablet } = useBreakpoint();
  return (
    <View testID="screen-header">
      {isTablet ? null : (
        <View className="mb-3">
          <BrandMark />
        </View>
      )}
      <Text accessibilityRole="header" className="text-3xl font-bold tracking-title text-text-primary dark:text-text-primary-dark">
        {title}
      </Text>
      {subtitle ? (
        <Text className="mt-1 text-base text-text-secondary dark:text-text-secondary-dark">{subtitle}</Text>
      ) : null}
    </View>
  );
}
```

`TabletSidebar.tsx` — import `BrandMark` from `./BrandMark`; insert above the `Button`:

```tsx
      <View className="mb-4 px-3">
        <BrandMark />
      </View>
```

`app.json` — `"name": "Taskra"` (leave `"slug": "todo-app"`).

- [ ] **Step 4: Run the tests**

Run: `npm test`
Expected: PASS. Route tests render at Jest's default 750pt width (a phone), so "Taskra" now appears on every tab screen; no existing test should depend on its absence.

- [ ] **Step 5: Commit**

```bash
git add src/components/layout/BrandMark.tsx src/components/layout/BrandMark.test.tsx src/components/layout/ScreenHeader.tsx src/components/layout/ScreenHeader.test.tsx src/components/layout/TabletSidebar.tsx src/components/layout/AppShell.test.tsx app.json
git commit -m "feat: Taskra mark above phone tabs and atop the tablet sidebar"
```

**Stage 3 check:** export, then the user checks every tab on the phone.

---

## Stage 4 — Today

### Task 10: Today selectors

**Files:**
- Modify: `src/utils/taskSelectors.ts`
- Test: `src/utils/taskSelectors.test.ts`

**Interfaces:**
- Produces: `summarizeToday(tasks, now?): { dueToday: number; completedToday: number; overdue: number }`; `type TodayFilter = "all" | "todo" | "completed"`; `filterTodayTasks(todayTasks: Task[], filter: TodayFilter): Task[]`.

- [ ] **Step 1: Write the failing tests**

In `src/utils/taskSelectors.test.ts`, import `filterTodayTasks`; replace the `summarizeToday` describe with:

```ts
describe("summarizeToday", () => {
  it("counts tasks due today, how many are done, and every open overdue task", () => {
    const tasks = [
      task({ id: "a", dueDate: "2026-09-28" }),
      task({ id: "b", dueDate: "2026-09-28", completed: true, completedAt: doneAt }),
      task({ id: "late", dueDate: "2026-09-20" }),
      task({ id: "tomorrow", dueDate: "2026-09-29" }),
    ];
    expect(summarizeToday(tasks, now)).toEqual({ dueToday: 2, completedToday: 1, overdue: 1 });
  });

  it("counts a task due earlier today as both due today and overdue", () => {
    const tasks = [task({ id: "morning", dueDate: "2026-09-28", dueTime: "10:00" })];
    expect(summarizeToday(tasks, now)).toEqual({ dueToday: 1, completedToday: 0, overdue: 1 });
  });

  it("never counts finished or undated tasks as overdue", () => {
    const tasks = [
      task({ id: "doneLate", dueDate: "2026-09-20", completed: true, completedAt: doneAt }),
      task({ id: "undated" }),
    ];
    expect(summarizeToday(tasks, now).overdue).toBe(0);
  });
});

describe("filterTodayTasks", () => {
  const list = [
    task({ id: "late", dueDate: "2026-09-20" }),
    task({ id: "open", dueDate: "2026-09-28" }),
    task({ id: "done", dueDate: "2026-09-28", completed: true, completedAt: doneAt }),
  ];

  it("keeps the whole list, in order, for All", () => {
    expect(ids(filterTodayTasks(list, "all"))).toEqual(["late", "open", "done"]);
  });

  it("keeps only open tasks for To Do and only done ones for Completed", () => {
    expect(ids(filterTodayTasks(list, "todo"))).toEqual(["late", "open"]);
    expect(ids(filterTodayTasks(list, "completed"))).toEqual(["done"]);
  });
});
```

Move the line `const ids = (tasks: Task[]) => tasks.map((t) => t.id);` up to just below `const doneAt = …` so these tests can use it (remove the later copy).

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx jest src/utils/taskSelectors.test.ts`
Expected: FAIL — `overdue` missing; `filterTodayTasks` is not a function.

- [ ] **Step 3: Implement**

In `src/utils/taskSelectors.ts`, replace `summarizeToday` and add the filter:

```ts
export function summarizeToday(
  tasks: Task[],
  now: Date = new Date()
): { dueToday: number; completedToday: number; overdue: number } {
  const todayKey = toDateKey(now);
  const dueToday = tasks.filter((task) => task.dueDate === todayKey);
  return {
    dueToday: dueToday.length,
    completedToday: dueToday.filter((task) => task.completed).length,
    // Open tasks past their deadline — including today's whose time has passed (§6.2).
    overdue: tasks.filter((task) => !task.completed && isOverdue(task.dueDate, task.dueTime, now)).length,
  };
}

export type TodayFilter = "all" | "todo" | "completed";

// Today's list narrowed by its All / To Do / Completed tabs, keeping its order (§6.3).
export function filterTodayTasks(todayTasks: Task[], filter: TodayFilter): Task[] {
  if (filter === "todo") return todayTasks.filter((task) => !task.completed);
  if (filter === "completed") return todayTasks.filter((task) => task.completed);
  return todayTasks;
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx jest src/utils/taskSelectors.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/utils/taskSelectors.ts src/utils/taskSelectors.test.ts
git commit -m "feat: count overdue tasks and filter Today by status"
```

---

### Task 11: TodaySummary cards

**Files:**
- Create: `src/components/tasks/TodaySummary.tsx`
- Test: `src/components/tasks/TodaySummary.test.tsx`

**Interfaces:**
- Consumes: `colors[scheme].accentSoftFg | success | danger` and the tint classes (Task 1); `tracking-number` (Task 2).
- Produces: `TodaySummary({ dueToday: number; completedToday: number; overdue: number })`; testIDs `today-summary`, `today-summary-due`, `today-summary-completed`, `today-summary-overdue`, each tile's icon circle `${testID}-circle`.

- [ ] **Step 1: Write the failing test**

`src/components/tasks/TodaySummary.test.tsx`:

```tsx
import { useWindowDimensions } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { TodaySummary } from "./TodaySummary";

jest.mock("react-native/Libraries/Utilities/useWindowDimensions");
const mockedUseWindowDimensions = useWindowDimensions as jest.Mock;

beforeEach(() => mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900, scale: 2, fontScale: 1 }));

describe("TodaySummary", () => {
  it("reads each card as one short sentence", async () => {
    await render(<TodaySummary dueToday={8} completedToday={3} overdue={2} />);
    expect(screen.getByTestId("today-summary-due").props.accessibilityLabel).toBe("8 tasks today");
    expect(screen.getByTestId("today-summary-completed").props.accessibilityLabel).toBe("3 completed");
    expect(screen.getByTestId("today-summary-overdue").props.accessibilityLabel).toBe("2 overdue");
    expect(screen.getByText("8")).toBeTruthy();
  });

  it("says 'task today' for one task", async () => {
    await render(<TodaySummary dueToday={1} completedToday={0} overdue={0} />);
    expect(screen.getByText("task today")).toBeTruthy();
  });

  it("tints each icon circle in both themes", async () => {
    await render(<TodaySummary dueToday={0} completedToday={0} overdue={0} />);
    expect(screen.getByTestId("today-summary-due-circle").props.className).toContain("dark:bg-accent-soft-dark");
    expect(screen.getByTestId("today-summary-completed-circle").props.className).toContain("dark:bg-success-soft-dark");
    expect(screen.getByTestId("today-summary-overdue-circle").props.className).toContain("dark:bg-danger-soft-dark");
  });

  it("puts the icon beside the number on a regular phone", async () => {
    await render(<TodaySummary dueToday={0} completedToday={0} overdue={0} />);
    expect(screen.getByTestId("today-summary-due").props.className).toContain("flex-row");
  });

  it.each([
    ["a 320pt phone", { width: 320, height: 568, scale: 2, fontScale: 1 }],
    ["large system text", { width: 400, height: 900, scale: 2, fontScale: 1.5 }],
  ])("stacks the icon above the number on %s", async (_case, window) => {
    mockedUseWindowDimensions.mockReturnValue(window);
    await render(<TodaySummary dueToday={12} completedToday={10} overdue={2} />);
    expect(screen.getByTestId("today-summary-due").props.className).not.toContain("flex-row");
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx jest src/components/tasks/TodaySummary.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement**

`src/components/tasks/TodaySummary.tsx`:

```tsx
import { useWindowDimensions, View } from "react-native";
import { useColorScheme } from "nativewind";
import { Check, CircleAlert, ListTodo } from "lucide-react-native";
import type { IconComponent } from "../../types/icon";
import { colors } from "../../theme/colors";
import { Text } from "../ui/Text";

interface TodaySummaryProps {
  dueToday: number;
  completedToday: number;
  overdue: number;
}

// Below this width, or with system text this large, each tile stacks its icon
// above the number so the three still fit one row (visual refresh §6.2).
const STACK_BELOW_WIDTH = 360;
const STACK_ABOVE_FONT_SCALE = 1.3;

export function TodaySummary({ dueToday, completedToday, overdue }: TodaySummaryProps) {
  const { width, fontScale } = useWindowDimensions();
  const stacked = width < STACK_BELOW_WIDTH || fontScale > STACK_ABOVE_FONT_SCALE;
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;

  return (
    <View className="flex-row gap-2" testID="today-summary">
      <SummaryTile
        icon={ListTodo}
        iconColor={palette.accentSoftFg}
        circleClass="bg-accent-soft dark:bg-accent-soft-dark"
        count={dueToday}
        label={dueToday === 1 ? "task today" : "tasks today"}
        stacked={stacked}
        testID="today-summary-due"
      />
      <SummaryTile
        icon={Check}
        iconColor={palette.success}
        circleClass="bg-success-soft dark:bg-success-soft-dark"
        count={completedToday}
        label="completed"
        stacked={stacked}
        testID="today-summary-completed"
      />
      <SummaryTile
        icon={CircleAlert}
        iconColor={palette.danger}
        circleClass="bg-danger-soft dark:bg-danger-soft-dark"
        count={overdue}
        label="overdue"
        stacked={stacked}
        testID="today-summary-overdue"
      />
    </View>
  );
}

interface SummaryTileProps {
  icon: IconComponent;
  iconColor: string;
  circleClass: string;
  count: number;
  label: string;
  stacked: boolean;
  testID: string;
}

// Read-only: one accessible element per tile, never a control (§6.2).
function SummaryTile({ icon: Icon, iconColor, circleClass, count, label, stacked, testID }: SummaryTileProps) {
  return (
    <View
      accessible
      accessibilityLabel={`${count} ${label}`}
      className={`flex-1 rounded-lg border border-border bg-surface p-3 dark:border-border-dark dark:bg-surface-dark ${
        stacked ? "gap-2" : "flex-row items-center gap-2.5"
      }`}
      testID={testID}
    >
      <View className={`h-8 w-8 items-center justify-center rounded-full ${circleClass}`} testID={`${testID}-circle`}>
        <Icon size={16} color={iconColor} />
      </View>
      <View className={stacked ? "" : "flex-1"}>
        <Text className="text-2xl font-bold tracking-number text-text-primary dark:text-text-primary-dark">{count}</Text>
        <Text numberOfLines={2} className="text-[13px] text-text-secondary dark:text-text-secondary-dark">
          {label}
        </Text>
      </View>
    </View>
  );
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx jest src/components/tasks/TodaySummary.test.tsx src/__tests__/codebaseRules.test.ts`
Expected: PASS (the dark-pair rule sees each tint once in light and once in dark form).

- [ ] **Step 5: Commit**

```bash
git add src/components/tasks/TodaySummary.tsx src/components/tasks/TodaySummary.test.tsx
git commit -m "feat: Today summary cards for due, completed and overdue"
```

---

### Task 12: Today screen — cards, tabs and a scrolling header

**Files:**
- Modify: `src/components/tasks/TaskList.tsx`
- Modify: `app/(tabs)/index.tsx`
- Test: `src/components/tasks/TaskList.test.tsx`, `src/__tests__/routes/today-tab.test.tsx`

**Interfaces:**
- Consumes: `ScreenHeader` (Tasks 3, 9), `TodaySummary` (Task 11), `summarizeToday`, `filterTodayTasks`, `TodayFilter` (Task 10), `SegmentedControl` (Task 5).
- Produces: `TaskList` prop `header?: ReactElement` (rendered as `ListHeaderComponent`).

- [ ] **Step 1: Write the failing tests**

`TaskList.test.tsx` — add (the file already imports `Text` from `react-native`, `within`, and `defaultProjects`):

```tsx
  it("renders a header above the rows that scrolls with them", async () => {
    await render(
      <TaskList
        tasks={[]}
        projects={defaultProjects}
        onToggle={jest.fn()}
        onPressTask={jest.fn()}
        emptyState={<></>}
        header={<Text>List header</Text>}
      />
    );
    expect(within(screen.getByTestId("task-list")).getByText("List header")).toBeTruthy();
  });
```

`src/__tests__/routes/today-tab.test.tsx` — import `fireEvent` and `within` alongside `act` and `screen`. Replace the test "summarizes today's progress" with the tests below. The shared fixture gives a Today list of a (open, today), b (done, today), c (open, overdue since 2020): All (3), To Do (2), Completed (1); tasks today 2, completed 1, overdue 1.

```tsx
  it("summarizes today in three cards", async () => {
    await renderWithProviders(<TodayScreen />);
    await screen.findByText("Study Python");
    expect(screen.getByTestId("today-summary-due").props.accessibilityLabel).toBe("2 tasks today");
    expect(screen.getByTestId("today-summary-completed").props.accessibilityLabel).toBe("1 completed");
    expect(screen.getByTestId("today-summary-overdue").props.accessibilityLabel).toBe("1 overdue");
  });

  it("shows the Taskra mark, greeting and cards inside the scrolling list", async () => {
    await renderWithProviders(<TodayScreen />);
    await screen.findByText("Study Python");
    const list = within(screen.getByTestId("task-list"));
    expect(list.getByTestId("brand-mark")).toBeTruthy();
    expect(list.getByRole("header", { name: /^Good (morning|afternoon|evening)\.$/ })).toBeTruthy();
    expect(list.getByTestId("today-summary")).toBeTruthy();
    expect(screen.queryByRole("header", { name: "Today" })).toBeNull();
  });

  it("counts each tab and starts on All", async () => {
    await renderWithProviders(<TodayScreen />);
    await screen.findByText("Study Python");
    expect(screen.getByText("All (3)")).toBeTruthy();
    expect(screen.getByText("To Do (2)")).toBeTruthy();
    expect(screen.getByText("Completed (1)")).toBeTruthy();
    expect(screen.getByTestId("today-filter-all").props.accessibilityState).toMatchObject({ selected: true });
  });

  it("narrows the list to open tasks on To Do and done ones on Completed, hiding Upcoming there", async () => {
    await renderWithProviders(<TodayScreen />);
    await screen.findByText("Study Python");

    await fireEvent.press(screen.getByTestId("today-filter-todo"));
    expect(rowIds()).toEqual(["task-item-c", "task-item-a"]);
    expect(screen.getByTestId("upcoming-e")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("today-filter-completed"));
    expect(rowIds()).toEqual(["task-item-b"]);
    expect(screen.queryByTestId("upcoming")).toBeNull();
  });

  it("says so when Completed has nothing yet", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify([buildTask({ id: "a", title: "Study Python", dueDate: dayOffsetKey(0) })]));
    await renderWithProviders(<TodayScreen />);
    await screen.findByText("Study Python");
    await fireEvent.press(screen.getByTestId("today-filter-completed"));
    expect(screen.getByText("Nothing completed yet today.")).toBeTruthy();
    expect(screen.getByText("Tasks you finish today show up here.")).toBeTruthy();
  });

  it("switches To Do to 'All done for today.' when its last task is ticked", async () => {
    await AsyncStorage.setItem(
      "tasks",
      JSON.stringify([
        buildTask({ id: "a", title: "Study Python", dueDate: dayOffsetKey(0) }),
        buildTask({ id: "b", title: "Fix login bug", dueDate: dayOffsetKey(0), completed: true, completedAt: doneAt }),
      ])
    );
    await renderWithProviders(<TodayScreen />);
    await screen.findByText("Study Python");
    await fireEvent.press(screen.getByTestId("today-filter-todo"));

    await fireEvent.press(screen.getByTestId("task-checkbox-a"));

    expect(await screen.findByText("All done for today.")).toBeTruthy();
    expect(screen.getByText("Completed tasks are under Completed.")).toBeTruthy();
    expect(rowIds()).toEqual([]);
    expect(screen.getByText("Completed (2)")).toBeTruthy();
  });

  it("hides the tabs when nothing is due today", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify([buildTask({ id: "e", title: "Tomorrow task", dueDate: dayOffsetKey(1) })]));
    await renderWithProviders(<TodayScreen />);
    expect(await screen.findByText("Nothing due today.")).toBeTruthy();
    expect(screen.queryByTestId("today-filter-all")).toBeNull();
  });
```

Keep every other existing test in the file as is.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx jest src/components/tasks/TaskList.test.tsx src/__tests__/routes/today-tab.test.tsx`
Expected: FAIL — no `header` prop, no `today-summary`, no `today-filter-*`.

- [ ] **Step 3: Add the header slot to TaskList**

In `TaskList.tsx` add to `TaskListProps`:

```ts
  // Scrolls with the rows, e.g. Today's title, cards and tabs (visual refresh §6.4).
  header?: ReactElement;
```

destructure `header`, and on the `Animated.FlatList` add `ListHeaderComponent={header}` next to `ListFooterComponent`.

- [ ] **Step 4: Rebuild the Today screen**

Replace `app/(tabs)/index.tsx` with:

```tsx
import { useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ScreenHeader } from "../../src/components/layout/ScreenHeader";
import { TaskList } from "../../src/components/tasks/TaskList";
import { TodaySummary } from "../../src/components/tasks/TodaySummary";
import { UpcomingList } from "../../src/components/tasks/UpcomingList";
import { EmptyState } from "../../src/components/ui/EmptyState";
import { LoadErrorMessage } from "../../src/components/ui/LoadErrorMessage";
import { SegmentedControl } from "../../src/components/ui/SegmentedControl";
import { TaskListSkeleton } from "../../src/components/ui/Skeleton";
import { useProjects } from "../../src/hooks/useProjects";
import { useTaskActions } from "../../src/hooks/useTaskActions";
import { useNow } from "../../src/hooks/useNow";
import { useGuardedNavigation, useOpenTask } from "../../src/hooks/useOpenTask";
import { useTasks } from "../../src/hooks/useTasks";
import { formatTodayHeading } from "../../src/utils/dateHelpers";
import {
  filterTodayTasks,
  getGreeting,
  selectTodayTasks,
  selectUpcomingTasks,
  summarizeToday,
  type TodayFilter,
} from "../../src/utils/taskSelectors";

export default function TodayScreen() {
  const router = useRouter();
  const openTask = useOpenTask();
  const guarded = useGuardedNavigation();
  const { tasks, isLoaded, loadError } = useTasks();
  const { toggleTask } = useTaskActions();
  const { projects, isLoaded: projectsLoaded, loadError: projectsError } = useProjects();
  const now = useNow();
  // Kept while switching tabs (tab screens stay mounted); reset on restart (§6.3).
  const [filter, setFilter] = useState<TodayFilter>("all");

  const todayTasks = selectTodayTasks(tasks, now);
  const todoCount = filterTodayTasks(todayTasks, "todo").length;
  const filterOptions: { value: TodayFilter; label: string }[] = [
    { value: "all", label: `All (${todayTasks.length})` },
    { value: "todo", label: `To Do (${todoCount})` },
    { value: "completed", label: `Completed (${todayTasks.length - todoCount})` },
  ];
  const titleBlock = <ScreenHeader title={getGreeting(now)} subtitle={formatTodayHeading(now)} />;

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-bg px-4 dark:bg-bg-dark">
      {loadError || projectsError ? (
        <View className="pt-4">
          {titleBlock}
          <LoadErrorMessage />
        </View>
      ) : isLoaded && projectsLoaded ? (
        <TaskList
          tasks={filterTodayTasks(todayTasks, filter)}
          projects={projects}
          now={now}
          onToggle={toggleTask}
          onPressTask={openTask}
          header={
            <View className="pt-4">
              {titleBlock}
              <View className="mt-4">
                <TodaySummary {...summarizeToday(tasks, now)} />
              </View>
              {todayTasks.length > 0 ? (
                <View className="mb-1 mt-6">
                  <SegmentedControl
                    options={filterOptions}
                    value={filter}
                    onChange={setFilter}
                    accessibilityLabel="Today's tasks"
                    testID="today-filter"
                  />
                </View>
              ) : null}
            </View>
          }
          emptyState={
            todayTasks.length === 0 ? (
              <EmptyState
                title="Nothing due today."
                message="Tasks due today, and any that are overdue, show up here."
                actionLabel="Add Task"
                onAction={() => guarded(() => router.push("/quick-add"))}
              />
            ) : filter === "todo" ? (
              <EmptyState title="All done for today." message="Completed tasks are under Completed." />
            ) : (
              <EmptyState title="Nothing completed yet today." message="Tasks you finish today show up here." />
            )
          }
          // Upcoming lists open tasks, so it has no place on Completed (§6.3).
          footer={
            filter === "completed" ? undefined : (
              <UpcomingList tasks={selectUpcomingTasks(tasks, now)} projects={projects} now={now} onPressTask={openTask} />
            )
          }
        />
      ) : (
        <View className="pt-4">
          {titleBlock}
          <TaskListSkeleton rows={3} />
        </View>
      )}
    </SafeAreaView>
  );
}
```

- [ ] **Step 5: Run the tests**

Run: `npm test`
Expected: PASS — including the existing Today tests (header role, order, Upcoming, skeleton, date from `useNow`).

- [ ] **Step 6: Commit**

```bash
git add src/components/tasks/TaskList.tsx src/components/tasks/TaskList.test.tsx "app/(tabs)/index.tsx" src/__tests__/routes/today-tab.test.tsx
git commit -m "feat: Today summary cards and All / To Do / Completed tabs"
```

---

### Task 13: PRD notes and final verification

**Files:**
- Modify: `prd.md`

- [ ] **Step 1: Record the decisions in prd.md**

Insert after the "Keputusan Phase 3a" block of §11 (before the `---` that ends §11):

```markdown
### Keputusan Phase 6 (visual refresh)

- Di atas judul: logo + nama **Taskra** (di HP; di tablet pindah ke atas sidebar).
- Ringkasan berupa tiga kartu berikon: **tasks today** (jatuh tempo hari ini), **completed** (dari task hari ini), **overdue** (task belum selesai yang sudah lewat tenggat, termasuk task hari ini yang jamnya lewat).
- Di atas daftar ada tab **All (N) / To Do (N) / Completed (N)** menggantikan label "TODAY". Default All; bertahan saat pindah tab, kembali ke All saat app dibuka ulang. Tab tidak tampil kalau daftar Today kosong.
- Pesan kosong: To Do → "All done for today." / "Completed tasks are under Completed."; Completed → "Nothing completed yet today." / "Tasks you finish today show up here."
- Blok Upcoming disembunyikan di tab Completed.
- Judul, kartu, dan tab ikut ter-scroll bersama daftar.
- Rincian: `docs/superpowers/specs/2026-10-15-visual-refresh-design.md`.
```

Insert after the "Keputusan Phase 5" block of §19:

```markdown
### Keputusan Phase 6 (visual refresh)

- Inter **700** ditambahkan, **hanya** untuk judul halaman (30px, letter-spacing −0.6), angka besar (−0.5), dan wordmark "Taskra" (18px, −0.3).
- Judul section/kartu: 16px semibold, huruf biasa (tidak KAPITAL). Judul task: medium. Metadata: 13px.
```

Insert after the "Referensi warna dari mockup" block of §20:

```markdown
### Keputusan Phase 6 (visual refresh)

- Latar terang `#F7F8FA`. Token baru (terang / gelap): `muted` #F1F3F6 / #1F1F23, `accent-soft` #E0EAFF / #1C3360 dengan teks `#1D4ED8` / `#93C5FD`, `success-soft` #E8F7EE / #12261A (ikon #15803D / #4ADE80), `danger-soft` #FDECEC / #2A1515 (ikon #DC2626 / #F87171).
- Pilihan aktif (segmented control, chip, priority, sidebar, task terpilih) memakai latar biru muda + teks biru, bukan blok biru penuh.
- Tombol utama `#2563EB` di kedua mode.
```

Insert after the "Keputusan Phase 3b" block of §12:

```markdown
### Keputusan Phase 6 (visual refresh)

- Logo + nama **Taskra** di atas sidebar, di atas tombol "Add task".
```

- [ ] **Step 2: Run the whole suite**

Run: `npm test`
Expected: PASS, no console errors or warnings in the output.

- [ ] **Step 3: Build the Android bundle**

Run: `npx expo export --platform android --output-dir "$TEMP/taskra-export"`
Expected: ends with `Exported: …`; no errors. Remove the folder afterwards: `rm -rf "$TEMP/taskra-export"`.

- [ ] **Step 4: Commit**

```bash
git add prd.md
git commit -m "docs: record Phase 6 visual refresh decisions in prd.md"
```

- [ ] **Step 5: Hand over for the phone check**

Ask the user to run `npx expo start --tunnel`, open Taskra in Expo Go, and check Today (cards, tabs, ticking the last To Do task), Tasks, Add Task, Stats and Settings in light and dark mode.
