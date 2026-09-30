import type { Priority } from "../types/task";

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

export const priorityColors: Record<Priority, string> = {
  low: "#22C55E",
  medium: "#EAB308",
  high: "#F43F5E",
  urgent: "#DC2626",
};

export type ThemeMode = "light" | "dark";
export type ProjectKey = keyof typeof projectColors;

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
