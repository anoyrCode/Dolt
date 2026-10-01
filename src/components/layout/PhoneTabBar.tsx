import { View } from "react-native";
import { useColorScheme } from "nativewind";
import { Plus } from "lucide-react-native";
import { colors } from "../../theme/colors";
import { Text } from "../ui/Text";
import { Touchable } from "../ui/Touchable";
import type { AppShellProps, NavItem } from "./types";

export function PhoneTabBar({ items, activeKey, onNavigate, onQuickAdd, insets }: AppShellProps) {
  const firstHalf = items.slice(0, 2);
  const secondHalf = items.slice(2);

  return (
    <View
      className="flex-row items-center justify-between border-t border-border bg-surface px-2 py-2 dark:border-border-dark dark:bg-surface-dark"
      style={{ paddingBottom: insets.bottom }}
      testID="phone-tab-bar"
    >
      {firstHalf.map((item) => (
        <TabButton key={item.key} item={item} active={item.key === activeKey} onPress={() => onNavigate(item.key)} />
      ))}
      <Touchable
        accessibilityRole="button"
        accessibilityLabel="Quick add task"
        onPress={onQuickAdd}
        className="h-11 w-11 items-center justify-center rounded-full bg-accent"
        testID="quick-add-button"
      >
        <Plus color="#FFFFFF" size={22} />
      </Touchable>
      {secondHalf.map((item) => (
        <TabButton key={item.key} item={item} active={item.key === activeKey} onPress={() => onNavigate(item.key)} />
      ))}
    </View>
  );
}

function TabButton({ item, active, onPress }: { item: NavItem; active: boolean; onPress: () => void }) {
  const Icon = item.icon;
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  return (
    <Touchable
      accessibilityRole="button"
      accessibilityLabel={item.label}
      onPress={onPress}
      className="min-h-11 min-w-11 items-center justify-center px-2"
      testID={`tab-${item.key}`}
    >
      <Icon size={20} color={active ? palette.accent : palette.textSecondary} />
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        className={active ? "text-xs text-accent dark:text-accent-dark" : "text-xs text-text-secondary dark:text-text-secondary-dark"}
      >
        {item.label}
      </Text>
    </Touchable>
  );
}
