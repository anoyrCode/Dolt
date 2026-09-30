import { View } from "react-native";
import { useColorScheme } from "nativewind";
import { Check } from "lucide-react-native";
import { colors } from "../../theme/colors";
import type { IconComponent } from "../../theme/projectCatalog";
import { Text } from "./Text";
import { Touchable } from "./Touchable";

export interface ListOption {
  value: string;
  label: string;
  color?: string;
  icon?: IconComponent;
}

interface OptionListProps {
  options: ListOption[];
  selected: string[];
  onSelect: (value: string) => void;
  mode: "multiple" | "single";
  testID: string;
}

export function OptionList({ options, selected, onSelect, mode, testID }: OptionListProps) {
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  return (
    <View accessibilityRole={mode === "single" ? "radiogroup" : undefined}>
      {options.map((option) => {
        const isSelected = selected.includes(option.value);
        const Icon = option.icon;
        return (
          <Touchable
            key={option.value}
            accessibilityRole={mode === "single" ? "radio" : "checkbox"}
            accessibilityLabel={option.label}
            accessibilityState={{ checked: isSelected }}
            onPress={() => onSelect(option.value)}
            className="min-h-11 flex-row items-center gap-3 px-4"
            testID={`${testID}-${option.value}`}
          >
            {Icon ? (
              <Icon size={16} color={option.color ?? palette.textSecondary} testID={`${testID}-${option.value}-icon`} />
            ) : option.color ? (
              <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: option.color }} />
            ) : null}
            <Text className="flex-1 text-base text-text-primary dark:text-text-primary-dark">{option.label}</Text>
            {isSelected ? <Check size={18} color={palette.accent} /> : null}
          </Touchable>
        );
      })}
    </View>
  );
}
