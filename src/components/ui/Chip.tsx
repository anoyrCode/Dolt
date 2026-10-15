import { View } from "react-native";
import { useColorScheme } from "nativewind";
import { ChevronDown, X } from "lucide-react-native";
import { colors } from "../../theme/colors";
import { Text } from "./Text";
import { Touchable } from "./Touchable";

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
      className={`min-h-11 flex-row items-center rounded border ${
        active
          ? "border-transparent bg-accent-soft dark:bg-accent-soft-dark"
          : "border-border bg-surface dark:border-border-dark dark:bg-surface-dark"
      }`}
      testID={`${testID}-frame`}
    >
      <Touchable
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
              ? "text-sm font-medium text-accent-soft-fg dark:text-accent-soft-fg-dark"
              : "text-sm text-text-primary dark:text-text-primary-dark"
          }
        >
          {label}
        </Text>
        {showClear ? null : <ChevronDown size={14} color={palette.textSecondary} />}
      </Touchable>
      {showClear ? (
        <Touchable
          accessibilityRole="button"
          accessibilityLabel={clearAccessibilityLabel ?? `Clear ${label}`}
          onPress={onClear}
          className="h-11 w-11 items-center justify-center"
          testID={`${testID}-clear`}
        >
          <X size={14} color={palette.accentSoftFg} />
        </Touchable>
      ) : null}
    </View>
  );
}
