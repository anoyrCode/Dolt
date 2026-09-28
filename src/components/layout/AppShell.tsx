import { useBreakpoint } from "../../hooks/useBreakpoint";
import { PhoneTabBar } from "./PhoneTabBar";
import { TabletSidebar } from "./TabletSidebar";
import type { AppShellProps } from "./types";

export function AppShell(props: AppShellProps) {
  const { isTablet } = useBreakpoint();
  return isTablet ? <TabletSidebar {...props} /> : <PhoneTabBar {...props} />;
}
