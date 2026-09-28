import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useRouter } from "expo-router";
import { Home, ListTodo, BarChart3, Settings } from "lucide-react-native";
import { AppShell } from "./AppShell";
import type { NavItem } from "./types";

const ICONS: Record<string, NavItem["icon"]> = {
  index: Home,
  tasks: ListTodo,
  stats: BarChart3,
  settings: Settings,
};

const LABELS: Record<string, string> = {
  index: "Today",
  tasks: "Tasks",
  stats: "Stats",
  settings: "Settings",
};

export function AppTabBar({ state, navigation }: BottomTabBarProps) {
  const router = useRouter();

  const items: NavItem[] = state.routes.map((route: (typeof state.routes)[number]) => ({
    key: route.name,
    label: LABELS[route.name] ?? route.name,
    icon: ICONS[route.name] ?? Home,
  }));

  const activeKey = state.routes[state.index].name;

  return (
    <AppShell
      items={items}
      activeKey={activeKey}
      onNavigate={(key) => navigation.navigate(key)}
      onQuickAdd={() => router.push("/quick-add")}
    />
  );
}
