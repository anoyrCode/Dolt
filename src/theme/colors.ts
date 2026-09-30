import type { Priority } from "../types/task";

export const colors = {
  light: {
    background: "#FAFAFA",
    surface: "#FFFFFF",
    border: "#E5E7EB",
    textPrimary: "#18181B",
    textSecondary: "#71717A",
    accent: "#2563EB",
    danger: "#DC2626",
  },
  dark: {
    background: "#0F0F10",
    surface: "#171719",
    border: "#27272A",
    textPrimary: "#FAFAFA",
    textSecondary: "#A1A1AA",
    accent: "#3B82F6",
    danger: "#F87171",
  },
} as const;

export const projectColors = {
  personal: "#22C55E",
  coding: "#3B82F6",
  kuliah: "#A855F7",
  kerja: "#F97316",
} as const;

export const priorityColors: Record<Priority, string> = {
  low: "#22C55E",
  medium: "#EAB308",
  high: "#F43F5E",
  urgent: "#DC2626",
};

export type ThemeMode = "light" | "dark";
export type ProjectKey = keyof typeof projectColors;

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
