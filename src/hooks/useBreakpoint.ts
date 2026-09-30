import { useWindowDimensions } from "react-native";

export const TABLET_BREAKPOINT = 768;
export const TWO_PANE_MIN_WIDTH = 1000;

export interface Breakpoint {
  width: number;
  isTablet: boolean;
  // wide enough for the Tasks list plus the editor pane (§12)
  isTwoPane: boolean;
}

export function useBreakpoint(): Breakpoint {
  const { width } = useWindowDimensions();
  return { width, isTablet: width >= TABLET_BREAKPOINT, isTwoPane: width >= TWO_PANE_MIN_WIDTH };
}
