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
      className="flex-row rounded bg-muted p-1 dark:bg-muted-dark"
      testID={`${testID}-track`}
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
            className={`min-h-11 flex-1 items-center justify-center rounded-sm ${
              selected ? "bg-accent-soft dark:bg-accent-soft-dark" : ""
            }`}
            testID={`${testID}-${option.value}`}
          >
            {/* Shrinks rather than breaking "Completed" mid-word on 320pt phones or with large text. */}
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              className={
                selected
                  ? "text-sm font-semibold text-accent-soft-fg dark:text-accent-soft-fg-dark"
                  : "text-sm text-text-on-muted dark:text-text-on-muted-dark"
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
