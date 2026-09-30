import { Pressable, View } from "react-native";
import { useColorScheme } from "nativewind";
import { ChevronDown, X } from "lucide-react-native";
import { colors } from "../../theme/colors";
import { Text } from "./Text";

interface ChipProps {
  label: string;
  active: boolean;
  onPress: () => void;
  onClear?: () => void;
  accessibilityLabel: string;
  clearAccessibilityLabel?: string;
  testID: string;
}

export function Chip({
  label,
  active,
  onPress,
  onClear,
  accessibilityLabel,
  clearAccessibilityLabel,
  testID,
}: ChipProps) {
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  const showClear = active && onClear !== undefined;

  return (
    <View
      className={`min-h-11 flex-row items-center rounded-lg border ${
        active ? "border-accent bg-accent/10 dark:border-accent-dark" : "border-border dark:border-border-dark"
      }`}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ selected: active }}
        onPress={onPress}
        className={`min-h-11 flex-row items-center gap-1 pl-3 ${showClear ? "pr-1" : "pr-3"}`}
        testID={testID}
      >
        <Text
          className={
            active
              ? "text-sm font-medium text-text-primary dark:text-text-primary-dark"
              : "text-sm text-text-secondary dark:text-text-secondary-dark"
          }
        >
          {label}
        </Text>
        {showClear ? null : <ChevronDown size={14} color={palette.textSecondary} />}
      </Pressable>
      {showClear ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={clearAccessibilityLabel ?? `Clear ${label}`}
          onPress={onClear}
          className="h-11 w-11 items-center justify-center"
          testID={`${testID}-clear`}
        >
          <X size={14} color={palette.textPrimary} />
        </Pressable>
      ) : null}
    </View>
  );
}
