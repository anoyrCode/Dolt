import { View } from "react-native";
import { useColorScheme } from "nativewind";
import { Plus } from "lucide-react-native";
import { colors } from "../../theme/colors";
import { Text } from "../ui/Text";
import { Touchable } from "../ui/Touchable";
import type { AppShellProps, NavItem } from "./types";

// The one raised element in the app (visual refresh §4.4).
const ADD_BUTTON_SHADOW = {
  shadowColor: "#2563EB",
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.15,
  shadowRadius: 8,
  elevation: 3,
};

export function PhoneTabBar({ items, activeKey, onNavigate, onQuickAdd, insets }: AppShellProps) {
  const firstHalf = items.slice(0, 2);
  const secondHalf = items.slice(2);

  return (
    <View
      className="flex-row items-center justify-between border-t border-border bg-surface px-2 py-2 dark:border-border-dark dark:bg-surface-dark"
      // The inline padding replaces py-2's bottom half, so keep its 8pt where there is no inset.
      style={{ paddingBottom: Math.max(insets.bottom, 8) }}
      testID="phone-tab-bar"
    >
      {firstHalf.map((item) => (
        <TabButton key={item.key} item={item} active={item.key === activeKey} onPress={() => onNavigate(item.key)} />
      ))}
      <Touchable
        accessibilityRole="button"
        accessibilityLabel="Quick add task"
        onPress={onQuickAdd}
        className="h-[52px] w-[52px] items-center justify-center rounded-full bg-accent"
        style={ADD_BUTTON_SHADOW}
        testID="quick-add-button"
      >
        <Plus color="#FFFFFF" size={24} />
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
        className={
          active ? "text-xs font-medium text-accent dark:text-accent-dark" : "text-xs text-text-secondary dark:text-text-secondary-dark"
        }
      >
        {item.label}
      </Text>
    </Touchable>
  );
}
