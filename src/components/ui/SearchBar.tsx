import { useState } from "react";
import { TextInput, View } from "react-native";
import { useColorScheme } from "nativewind";
import { Search, X } from "lucide-react-native";
import { colors } from "../../theme/colors";
import { useFontStyle } from "../../theme/fonts";
import { FIELD_FRAME, fieldBorder } from "./inputStyles";
import { Touchable } from "./Touchable";

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  testID?: string;
}

export function SearchBar({ value, onChangeText, placeholder = "Search tasks...", testID = "search" }: SearchBarProps) {
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  const fontStyle = useFontStyle();
  const [focused, setFocused] = useState(false);
  return (
    <View
      className={`min-h-12 flex-row items-center gap-2 pl-3 ${FIELD_FRAME} ${fieldBorder(focused)}`}
      testID={`${testID}-frame`}
    >
      <Search size={16} color={palette.textSecondary} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        placeholderTextColor={palette.textSecondary}
        accessibilityLabel="Search tasks"
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        className="flex-1 py-2 text-base text-text-primary dark:text-text-primary-dark"
        style={fontStyle}
        testID={testID}
      />
      {value ? (
        <Touchable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          onPress={() => onChangeText("")}
          className="h-11 w-11 items-center justify-center"
          testID={`${testID}-clear`}
        >
          <X size={16} color={palette.textSecondary} />
        </Touchable>
      ) : null}
    </View>
  );
}
