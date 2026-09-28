import { Pressable, View } from "react-native";
import { Check } from "lucide-react-native";

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  accessibilityLabel: string;
  testID?: string;
}

export function Checkbox({ checked, onChange, accessibilityLabel, testID }: CheckboxProps) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={accessibilityLabel}
      onPress={() => onChange(!checked)}
      hitSlop={11}
      testID={testID}
    >
      <View
        className={
          checked
            ? "h-[22px] w-[22px] items-center justify-center rounded-sm bg-accent"
            : "h-[22px] w-[22px] rounded-sm border-2 border-border dark:border-border-dark"
        }
      >
        {checked ? <Check size={16} color="#FFFFFF" strokeWidth={3} /> : null}
      </View>
    </Pressable>
  );
}
