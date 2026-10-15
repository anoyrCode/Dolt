import { useEffect, useState } from "react";
import { Keyboard, Platform, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useColorScheme } from "nativewind";
import { Calendar, Clock, X } from "lucide-react-native";
import { colors } from "../../theme/colors";
import { dateFromKeys, formatDateKey, toDateKey, toTimeKey } from "../../utils/dateHelpers";
import { CONTROL_MIN_HEIGHT, FIELD_FRAME, fieldBorder } from "./inputStyles";
import { Text } from "./Text";
import { Touchable } from "./Touchable";

interface DateTimeFieldProps {
  mode: "date" | "time";
  label: string;
  value?: string;
  onChange: (value: string | undefined) => void;
  placeholder: string;
  disabled?: boolean;
  testID: string;
}

export function DateTimeField({ mode, label, value, onChange, placeholder, disabled = false, testID }: DateTimeFieldProps) {
  // The Date the open picker is showing. Fixed when the picker opens so a
  // re-render doesn't jump it back to "now".
  const [draft, setDraft] = useState<Date | null>(null);
  const open = draft !== null;
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  const Icon = mode === "date" ? Calendar : Clock;

  const displayText = value ? (mode === "date" ? formatDateKey(value) : value) : placeholder;
  const toKey = (date: Date) => (mode === "date" ? toDateKey(date) : toTimeKey(date));

  function openPicker() {
    if (disabled) return;
    Keyboard.dismiss();
    setDraft(
      value ? (mode === "date" ? dateFromKeys(value) : dateFromKeys(toDateKey(new Date()), value)) : new Date()
    );
  }

  function handleValueChange(_event: unknown, selected: Date) {
    // Android shows a one-shot dialog; iOS keeps the inline spinner until Done.
    if (Platform.OS === "android") setDraft(null);
    else setDraft(selected);
    onChange(toKey(selected));
  }

  // A field that becomes disabled (the time, once the date is cleared) closes its picker.
  useEffect(() => {
    if (disabled) setDraft(null);
  }, [disabled]);

  function handleDone() {
    // The iOS spinner only reports a value after it's scrolled, so pressing
    // Done on the value it opened with (today, or the current time) would
    // otherwise leave the field empty.
    if (!value && draft) onChange(toKey(draft));
    setDraft(null);
  }

  return (
    <View>
      <Text className="mb-1.5 text-sm font-medium text-text-primary dark:text-text-primary-dark">{label}</Text>
      <View className="flex-row items-center gap-1">
        <Touchable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${value ? displayText : "not set"}`}
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={openPicker}
          className={`flex-1 flex-row items-center gap-2 px-3 ${FIELD_FRAME} ${fieldBorder(false)} ${
            disabled ? "opacity-50" : ""
          }`}
          style={CONTROL_MIN_HEIGHT}
          testID={testID}
        >
          <Icon size={16} color={palette.textSecondary} />
          <Text
            className={
              value
                ? "text-base text-text-primary dark:text-text-primary-dark"
                : "text-base text-text-secondary dark:text-text-secondary-dark"
            }
          >
            {displayText}
          </Text>
        </Touchable>
        {value && !disabled ? (
          <Touchable
            accessibilityRole="button"
            accessibilityLabel={`Clear ${label.toLowerCase()}`}
            onPress={() => onChange(undefined)}
            className="h-11 w-11 items-center justify-center"
            testID={`${testID}-clear`}
          >
            <X size={16} color={palette.textSecondary} />
          </Touchable>
        ) : null}
      </View>
      {open ? (
        <View>
          <DateTimePicker
            value={draft}
            mode={mode}
            is24Hour
            display={Platform.OS === "ios" ? "spinner" : "default"}
            onValueChange={handleValueChange}
            onDismiss={() => setDraft(null)}
            testID={`${testID}-picker`}
          />
          {Platform.OS === "ios" ? (
            <Touchable
              accessibilityRole="button"
              accessibilityLabel="Done"
              onPress={handleDone}
              className="min-h-11 items-end justify-center"
              testID={`${testID}-done`}
            >
              <Text className="font-medium text-accent dark:text-accent-dark">Done</Text>
            </Touchable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
