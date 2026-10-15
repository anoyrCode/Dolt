import { useState } from "react";
import { TextInput, type TextInputProps } from "react-native";
import { useColorScheme } from "nativewind";
import { colors } from "../../theme/colors";
import { useFontStyle } from "../../theme/fonts";
import { FIELD_FRAME, fieldBorder } from "./inputStyles";

interface TextFieldProps extends Omit<TextInputProps, "placeholderTextColor" | "style"> {
  // Extra layout classes, e.g. "py-2".
  className?: string;
}

// A form text input on Inter whose border turns accent while it is being typed in.
export function TextField({ className = "", multiline, onFocus, onBlur, ...rest }: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  const fontStyle = useFontStyle();
  return (
    <TextInput
      {...rest}
      multiline={multiline}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      placeholderTextColor={palette.textSecondary}
      className={`${multiline ? "min-h-24 py-2" : "min-h-12"} ${FIELD_FRAME} ${fieldBorder(focused)} px-3 text-base text-text-primary dark:text-text-primary-dark ${className}`}
      style={fontStyle}
    />
  );
}
