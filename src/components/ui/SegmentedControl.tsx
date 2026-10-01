import { View } from "react-native";
import { Text } from "./Text";
import { Touchable } from "./Touchable";

interface SegmentedControlProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
  testID?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
  testID = "segmented",
}: SegmentedControlProps<T>) {
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      className="flex-row rounded-sm border border-border p-0.5 dark:border-border-dark"
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Touchable
            key={option.value}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            className={`min-h-11 flex-1 items-center justify-center rounded-sm ${selected ? "bg-accent" : ""}`}
            testID={`${testID}-${option.value}`}
          >
            {/* Shrinks rather than breaking "Completed" mid-word on 320pt phones or with large text. */}
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              className={
                selected ? "text-sm font-medium text-white" : "text-sm text-text-secondary dark:text-text-secondary-dark"
              }
            >
              {option.label}
            </Text>
          </Touchable>
        );
      })}
    </View>
  );
}
