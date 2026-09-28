import { Pressable, ScrollView, Text, View } from "react-native";
import { useColorScheme } from "nativewind";
import { Plus } from "lucide-react-native";
import { colors } from "../../theme/colors";
import type { AppShellProps, NavItem } from "./types";

export function TabletSidebar({ items, activeKey, onNavigate, onQuickAdd, insets }: AppShellProps) {
  return (
    <View
      className="w-64 border-r border-border bg-surface px-3 py-4 dark:border-border-dark dark:bg-surface-dark"
      style={{ paddingTop: insets.top }}
      testID="tablet-sidebar"
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Quick add task"
        onPress={onQuickAdd}
        className="mb-4 min-h-11 flex-row items-center gap-2 rounded-lg bg-accent px-3 py-2"
        testID="quick-add-button"
      >
        <Plus color="#FFFFFF" size={18} />
        <Text className="font-medium text-white">Add task</Text>
      </Pressable>
      <ScrollView>
        {items.map((item) => (
          <SidebarButton key={item.key} item={item} active={item.key === activeKey} onPress={() => onNavigate(item.key)} />
        ))}
      </ScrollView>
    </View>
  );
}

function SidebarButton({ item, active, onPress }: { item: NavItem; active: boolean; onPress: () => void }) {
  const Icon = item.icon;
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  return (
    <Pressable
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
    </Pressable>
  );
}
