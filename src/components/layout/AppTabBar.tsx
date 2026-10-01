import { useMemo } from "react";
import type { BottomTabBarProps } from "expo-router/tabs";
import { useRouter } from "expo-router";
import { Home, ListTodo, BarChart3, Settings } from "lucide-react-native";
import { useGuardedNavigation } from "../../hooks/useOpenTask";
import { useProjects } from "../../hooks/useProjects";
import { useTasks } from "../../hooks/useTasks";
import { getProjectIcon } from "../../theme/projectCatalog";
import { countOpenTasksByProject } from "../../utils/projectRules";
import { AppShell } from "./AppShell";
import type { NavItem, SidebarProject } from "./types";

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

export function AppTabBar({ state, navigation, insets }: BottomTabBarProps) {
  const router = useRouter();
  const guarded = useGuardedNavigation();

  const items: NavItem[] = state.routes.map((route) => ({
    key: route.name,
    label: LABELS[route.name] ?? route.name,
    icon: ICONS[route.name] ?? Home,
  }));

  const activeKey = state.routes[state.index].name;

  const { projects } = useProjects();
  const { tasks, isLoaded: tasksLoaded } = useTasks();
  // Rebuilt only when projects or tasks change, not on every navigation render.
  const sidebarProjects = useMemo<SidebarProject[]>(() => {
    const openCounts = countOpenTasksByProject(tasks);
    return projects.map((project) => ({
      id: project.id,
      name: project.name,
      color: project.color,
      icon: getProjectIcon(project.icon),
      openCount: tasksLoaded ? openCounts.get(project.id) ?? 0 : null,
    }));
  }, [projects, tasks, tasksLoaded]);

  return (
    <AppShell
      items={items}
      activeKey={activeKey}
      onNavigate={(key) => navigation.navigate(key)}
      onQuickAdd={() => guarded(() => router.push("/quick-add"))}
      insets={insets}
      projects={sidebarProjects}
      // `at` changes on every tap so the Tasks screen re-applies the project even if it is already chosen (§12).
      onOpenProject={(id) => navigation.navigate("tasks", { project: id, at: String(Date.now()) })}
    />
  );
}
