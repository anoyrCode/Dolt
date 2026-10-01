import { ScrollView, View } from "react-native";
import { useColorScheme } from "nativewind";
import { Plus } from "lucide-react-native";
import { colors } from "../../theme/colors";
import { Text } from "../ui/Text";
import { Touchable } from "../ui/Touchable";
import type { AppShellProps, NavItem, SidebarProject } from "./types";

// Fixed, so the toast can centre beside it (§31).
export const SIDEBAR_WIDTH = 256;

export function TabletSidebar({
  items,
  activeKey,
  onNavigate,
  onQuickAdd,
  insets,
  projects = [],
  onOpenProject,
}: AppShellProps) {
  return (
    <View
      className="border-r border-border bg-surface px-3 py-4 dark:border-border-dark dark:bg-surface-dark"
      style={{ width: SIDEBAR_WIDTH, paddingTop: insets.top }}
      testID="tablet-sidebar"
    >
      <Touchable
        accessibilityRole="button"
        accessibilityLabel="Quick add task"
        onPress={onQuickAdd}
        className="mb-4 min-h-11 flex-row items-center gap-2 rounded-lg bg-accent px-3 py-2"
        testID="quick-add-button"
      >
        <Plus color="#FFFFFF" size={18} />
        <Text className="font-medium text-white">Add task</Text>
      </Touchable>
      <ScrollView>
        {items.map((item) => (
          <SidebarButton key={item.key} item={item} active={item.key === activeKey} onPress={() => onNavigate(item.key)} />
        ))}
        {projects.length > 0 ? (
          <>
            <Text
              accessibilityRole="header"
              className="mb-1 mt-6 px-3 text-xs font-medium uppercase tracking-wide text-text-secondary dark:text-text-secondary-dark"
            >
              Projects
            </Text>
            {projects.map((project) => (
              <SidebarProjectButton key={project.id} project={project} onPress={() => onOpenProject?.(project.id)} />
            ))}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

function SidebarButton({ item, active, onPress }: { item: NavItem; active: boolean; onPress: () => void }) {
  const Icon = item.icon;
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  return (
    <Touchable
      accessibilityRole="button"
      accessibilityLabel={item.label}
      onPress={onPress}
      className={`mb-1 min-h-11 flex-row items-center gap-3 rounded-lg px-3 py-2 ${active ? "bg-accent/10" : ""}`}
      testID={`sidebar-${item.key}`}
    >
      <Icon size={18} color={active ? palette.accent : palette.textSecondary} />
      <Text
        className={
          active
            ? "font-medium text-accent dark:text-accent-dark"
            : "text-text-primary dark:text-text-primary-dark"
        }
      >
        {item.label}
      </Text>
    </Touchable>
  );
}

function SidebarProjectButton({ project, onPress }: { project: SidebarProject; onPress: () => void }) {
  const Icon = project.icon;
  const countText =
    project.openCount === null ? null : `${project.openCount} open ${project.openCount === 1 ? "task" : "tasks"}`;
  return (
    <Touchable
      accessibilityRole="button"
      accessibilityLabel={countText ? `${project.name}, ${countText}` : project.name}
      accessibilityHint="Shows this project's tasks"
      onPress={onPress}
      className="mb-1 min-h-11 flex-row items-center gap-3 rounded-lg px-3 py-2"
      testID={`sidebar-project-${project.id}`}
    >
      <Icon size={18} color={project.color} />
      <Text numberOfLines={1} className="flex-1 text-text-primary dark:text-text-primary-dark">
        {project.name}
      </Text>
      {project.openCount === null ? null : (
        <Text className="text-xs text-text-secondary dark:text-text-secondary-dark">{project.openCount}</Text>
      )}
    </Touchable>
  );
}
