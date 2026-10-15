import { View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { Check } from "lucide-react-native";
import { Touchable } from "./Touchable";

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  accessibilityLabel: string;
  testID?: string;
}

export function Checkbox({ checked, onChange, accessibilityLabel, testID }: CheckboxProps) {
  return (
    <Touchable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={accessibilityLabel}
      onPress={() => onChange(!checked)}
      testID={testID}
    >
      {/* A real 44x44 target: hitSlop can't extend past the parent's bounds. */}
      <View className="h-11 w-11 items-center justify-center" testID={testID ? `${testID}-target` : undefined}>
        <View
          className={
            checked
              ? "h-[22px] w-[22px] items-center justify-center rounded-md bg-accent"
              : "h-[22px] w-[22px] rounded-md border-[1.5px] border-text-secondary dark:border-text-secondary-dark"
          }
          testID={testID ? `${testID}-box` : undefined}
        >
          {checked ? (
            <Animated.View entering={FadeIn.duration(150)} testID={testID ? `${testID}-check` : undefined}>
              <Check size={14} color="#FFFFFF" strokeWidth={3} />
            </Animated.View>
          ) : null}
        </View>
      </View>
    </Touchable>
  );
}
