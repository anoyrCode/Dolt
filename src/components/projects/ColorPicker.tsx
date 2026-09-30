import { View } from "react-native";
import { Check } from "lucide-react-native";
import { PROJECT_COLORS } from "../../theme/projectCatalog";
import { Touchable } from "../ui/Touchable";

interface ColorPickerProps {
  value: string;
  onChange: (hex: string) => void;
  testID?: string;
}

export function ColorPicker({ value, onChange, testID = "color-option" }: ColorPickerProps) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Color" className="flex-row flex-wrap gap-2">
      {PROJECT_COLORS.map(({ name, hex, checkColor }) => {
        const selected = hex.toUpperCase() === value.toUpperCase();
        const id = `${testID}-${name.toLowerCase()}`;
        return (
          <Touchable
            key={hex}
            accessibilityRole="radio"
            accessibilityLabel={name}
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(hex)}
            className={`h-11 w-11 items-center justify-center rounded-full border-2 ${
              selected ? "border-text-primary dark:border-text-primary-dark" : "border-transparent"
            }`}
            testID={id}
          >
            <View className="h-8 w-8 items-center justify-center rounded-full" style={{ backgroundColor: hex }}>
              {selected ? <Check size={16} color={checkColor} testID={`${id}-check`} /> : null}
            </View>
          </Touchable>
        );
      })}
    </View>
  );
}
