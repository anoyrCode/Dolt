import { TextInput, View } from "react-native";
import { useColorScheme } from "nativewind";
import { Search, X } from "lucide-react-native";
import { colors } from "../../theme/colors";
import { useFontStyle } from "../../theme/fonts";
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
  return (
    <View className="min-h-11 flex-row items-center gap-2 rounded-sm border border-border bg-surface pl-3 dark:border-border-dark dark:bg-surface-dark">
      <Search size={16} color={palette.textSecondary} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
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
