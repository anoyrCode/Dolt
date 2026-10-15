import { useState } from "react";
import { Keyboard, View } from "react-native";
import { useColorScheme } from "nativewind";
import { ChevronDown } from "lucide-react-native";
import { colors } from "../../theme/colors";
import { CONTROL_MIN_HEIGHT, FIELD_FRAME, fieldBorder } from "./inputStyles";
import { OptionList, type ListOption } from "./OptionList";
import { Sheet } from "./Sheet";
import { Text } from "./Text";
import { Touchable } from "./Touchable";

export type DropdownOption = ListOption;

interface DropdownProps {
  label: string;
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  testID?: string;
}

export function Dropdown({ label, value, options, onChange, testID = "dropdown" }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  const selected = options.find((option) => option.value === value);
  const SelectedIcon = selected?.icon;

  return (
    <>
      <Touchable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? "None"}`}
        onPress={() => {
          // On iOS the keyboard sits above RN modals and would cover the sheet.
          Keyboard.dismiss();
          setOpen(true);
        }}
        className={`flex-row items-center gap-2 px-3 ${FIELD_FRAME} ${fieldBorder(false)}`}
        style={CONTROL_MIN_HEIGHT}
        testID={testID}
      >
        {SelectedIcon ? (
          <SelectedIcon size={16} color={selected?.color ?? palette.textSecondary} testID={`${testID}-icon`} />
        ) : selected?.color ? (
          <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: selected.color }} />
        ) : null}
        <Text className="flex-1 text-base text-text-primary dark:text-text-primary-dark">
          {selected?.label ?? "None"}
        </Text>
        <ChevronDown size={16} color={palette.textSecondary} />
      </Touchable>
      <Sheet visible={open} title={label} onClose={() => setOpen(false)} testID={`${testID}-sheet`}>
        <OptionList
          mode="single"
          options={options}
          selected={[value]}
          onSelect={(next) => {
            onChange(next);
            setOpen(false);
          }}
          testID={`${testID}-option`}
        />
      </Sheet>
    </>
  );
}
