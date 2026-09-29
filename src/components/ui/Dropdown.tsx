import { useState } from "react";
import { Keyboard, Modal, Pressable, Text, View } from "react-native";
import { useColorScheme } from "nativewind";
import { Check, ChevronDown } from "lucide-react-native";
import { colors } from "../../theme/colors";

export interface DropdownOption {
  value: string;
  label: string;
  color?: string;
}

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

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? "None"}`}
        onPress={() => {
          // On iOS the keyboard sits above RN modals and would cover the sheet.
          Keyboard.dismiss();
          setOpen(true);
        }}
        className="min-h-11 flex-row items-center gap-2 rounded-sm border border-border px-3 dark:border-border-dark"
        testID={testID}
      >
        {selected?.color ? (
          <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: selected.color }} />
        ) : null}
        <Text className="flex-1 text-base text-text-primary dark:text-text-primary-dark">
          {selected?.label ?? "None"}
        </Text>
        <ChevronDown size={16} color={palette.textSecondary} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View className="flex-1 justify-end">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={() => setOpen(false)}
            className="absolute inset-0 bg-black/40"
          />
          <View className="rounded-t-lg bg-surface pb-8 pt-2 dark:bg-surface-dark">
            <Text className="px-4 py-3 text-xs font-medium uppercase text-text-secondary dark:text-text-secondary-dark">
              {label}
            </Text>
            {options.map((option) => {
              const isSelected = option.value === value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  accessibilityLabel={option.label}
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  className="min-h-11 flex-row items-center gap-3 px-4"
                  testID={`${testID}-option-${option.value}`}
                >
                  {option.color ? (
                    <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: option.color }} />
                  ) : null}
                  <Text className="flex-1 text-base text-text-primary dark:text-text-primary-dark">{option.label}</Text>
                  {isSelected ? <Check size={18} color={palette.accent} /> : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      </Modal>
    </>
  );
}
