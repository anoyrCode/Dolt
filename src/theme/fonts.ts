import { createContext, useContext } from "react";
import type { TextStyle } from "react-native";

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

export const FontsReadyContext = createContext(false);

export function useFontsReady(): boolean {
  return useContext(FontsReadyContext);
}

// Tailwind's font-weight utilities are switched off (tailwind.config.js): the
// weight is read from the class name and mapped to the matching Inter file,
// so Android never draws a synthesized bold.
export function weightFromClassName(className?: string): FontWeightName {
  if (className && /(^|\s)font-bold(\s|$)/.test(className)) return "bold";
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
