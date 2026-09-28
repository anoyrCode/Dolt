import { Pressable, Text, View } from "react-native";
import { Plus } from "lucide-react-native";
import type { AppShellProps, NavItem } from "./types";

export function PhoneTabBar({ items, activeKey, onNavigate, onQuickAdd }: AppShellProps) {
  const firstHalf = items.slice(0, 2);
  const secondHalf = items.slice(2);

  return (
    <View
      className="flex-row items-center justify-between border-t border-border bg-surface px-2 py-2 dark:border-border-dark dark:bg-surface-dark"
      testID="phone-tab-bar"
    >
      {firstHalf.map((item) => (
        <TabButton key={item.key} item={item} active={item.key === activeKey} onPress={() => onNavigate(item.key)} />
      ))}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Quick add task"
        onPress={onQuickAdd}
        className="h-11 w-11 items-center justify-center rounded-full bg-accent dark:bg-accent-dark"
        testID="quick-add-button"
      >
        <Plus color="#FFFFFF" size={22} />
      </Pressable>
      {secondHalf.map((item) => (
        <TabButton key={item.key} item={item} active={item.key === activeKey} onPress={() => onNavigate(item.key)} />
      ))}
    </View>
  );
}

function TabButton({ item, active, onPress }: { item: NavItem; active: boolean; onPress: () => void }) {
  const Icon = item.icon;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.label}
      onPress={onPress}
      className="min-h-11 min-w-11 items-center justify-center px-2"
      testID={`tab-${item.key}`}
    >
      <Icon size={20} color={active ? "#2563EB" : "#71717A"} />
      <Text className={active ? "text-xs text-accent dark:text-accent-dark" : "text-xs text-text-secondary"}>
        {item.label}
      </Text>
    </Pressable>
  );
}
