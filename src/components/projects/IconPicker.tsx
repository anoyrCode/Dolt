import { View } from "react-native";
import { DEFAULT_PROJECT_ICON, PROJECT_ICONS } from "../../theme/projectCatalog";
import { Touchable } from "../ui/Touchable";

interface IconPickerProps {
  value: string;
  color: string;
  onChange: (name: string) => void;
  testID?: string;
}

export function IconPicker({ value, color, onChange, testID = "icon-option" }: IconPickerProps) {
  // An icon name the catalog doesn't know is shown as Folder (§3.7), so Folder is the one marked.
  const selectedName = PROJECT_ICONS.some((option) => option.name === value) ? value : DEFAULT_PROJECT_ICON;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Icon" className="flex-row flex-wrap gap-2">
      {PROJECT_ICONS.map(({ name, label, Icon }) => {
        const selected = name === selectedName;
        return (
          <Touchable
            key={name}
            accessibilityRole="radio"
            accessibilityLabel={label}
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(name)}
            className={`h-11 w-11 items-center justify-center rounded-lg border-2 ${
              selected ? "border-accent dark:border-accent-dark" : "border-transparent"
            }`}
            testID={`${testID}-${name}`}
          >
            <Icon size={20} color={color} testID={`${testID}-${name}-icon`} />
          </Touchable>
        );
      })}
    </View>
  );
}
