import type { ComponentType } from "react";
import type { LucideProps } from "lucide-react-native";

export interface NavItem {
  key: string;
  label: string;
  icon: ComponentType<LucideProps>;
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
  icon: ComponentType<LucideProps>;
  openCount: number;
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
