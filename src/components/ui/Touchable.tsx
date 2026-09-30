import { useState, type ReactNode } from "react";
import { Pressable, type AccessibilityRole, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import { useColorScheme } from "nativewind";
import { colors } from "../../theme/colors";

export interface TouchableProps
  extends Omit<PressableProps, "style" | "children" | "accessibilityRole" | "accessibilityLabel"> {
  // Required, so no control can ship without a role and a label (§32).
  accessibilityRole: AccessibilityRole;
  accessibilityLabel: string;
  children?: ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
  // Dense data grids opt out of the 44pt minimum (the documented §32 exception).
  compact?: boolean;
}

const MIN_TARGET: ViewStyle = { minWidth: 44, minHeight: 44 };
const PRESSED: ViewStyle = { opacity: 0.7 };

// The app's only pressable (enforced by src/__tests__/codebaseRules.test.ts):
// a 44pt minimum, press feedback (§15) and a visible keyboard focus ring (§32).
export function Touchable({
  compact = false,
  style,
  disabled,
  onPressIn,
  onPressOut,
  onFocus,
  onBlur,
  ...rest
}: TouchableProps) {
  const [pressed, setPressed] = useState(false);
  const [focused, setFocused] = useState(false);
  const { colorScheme } = useColorScheme();
  const accent = colorScheme === "dark" ? colors.dark.accent : colors.light.accent;

  return (
    <Pressable
      {...rest}
      disabled={disabled}
      onPressIn={(event) => {
        setPressed(true);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        setPressed(false);
        onPressOut?.(event);
      }}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      style={[
        compact ? null : MIN_TARGET,
        style,
        pressed && !disabled ? PRESSED : null,
        focused ? { outlineWidth: 2, outlineStyle: "solid", outlineColor: accent, outlineOffset: 2 } : null,
      ]}
    />
  );
}
