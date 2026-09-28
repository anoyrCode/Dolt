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
