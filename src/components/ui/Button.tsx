import type { IconComponent } from "../../types/icon";
import { CONTROL_MIN_HEIGHT } from "./inputStyles";
import { Text } from "./Text";
import { Touchable } from "./Touchable";

interface ButtonProps {
  label: string;
  onPress: () => void;
  icon?: IconComponent;
  disabled?: boolean;
  // When the spoken name should differ from the visible label.
  accessibilityLabel?: string;
  // Spacing only, e.g. "mt-4" — never colors.
  className?: string;
  testID?: string;
}

// The app's primary action (visual refresh §5): #2563EB in both themes (white
// on the dark accent #3B82F6 is only 3.68:1), 48pt tall, semibold label.
export function Button({ label, onPress, icon: Icon, disabled = false, accessibilityLabel, className = "", testID }: ButtonProps) {
  return (
    <Touchable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`flex-row items-center justify-center gap-2 rounded bg-accent px-4 ${disabled ? "opacity-50" : ""} ${className}`}
      style={CONTROL_MIN_HEIGHT}
      testID={testID}
    >
      {Icon ? <Icon size={18} color="#FFFFFF" testID="button-icon" /> : null}
      <Text className="text-base font-semibold text-white">{label}</Text>
    </Touchable>
  );
}
