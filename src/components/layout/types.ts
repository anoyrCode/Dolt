import type { IconComponent } from "../../types/icon";

export interface NavItem {
  key: string;
  label: string;
  icon: IconComponent;
}

export interface SafeAreaInsets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface SidebarProject {
  id: string;
  name: string;
  color: string;
  icon: IconComponent;
  // null until tasks have loaded, so the sidebar never shows a false 0 (§29)
  openCount: number | null;
}

export interface AppShellProps {
  items: NavItem[];
  activeKey: string;
  onNavigate: (key: string) => void;
  onQuickAdd: () => void;
  insets: SafeAreaInsets;
  projects?: SidebarProject[];
  onOpenProject?: (id: string) => void;
}
