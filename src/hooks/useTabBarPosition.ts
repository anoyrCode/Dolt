import { useBreakpoint } from "./useBreakpoint";

export function useTabBarPosition(): "left" | "bottom" {
  const { isTablet } = useBreakpoint();
  return isTablet ? "left" : "bottom";
}
