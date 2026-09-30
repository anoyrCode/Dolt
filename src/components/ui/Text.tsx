import { Text as NativeText, type TextProps } from "react-native";
import { useFontStyle, weightFromClassName } from "../../theme/fonts";

type AppTextProps = TextProps & { className?: string };

// The app's only Text (enforced by src/__tests__/codebaseRules.test.ts): Inter
// at the weight its class list names (§19).
export function Text({ className, style, ...rest }: AppTextProps) {
  const fontStyle = useFontStyle(weightFromClassName(className));
  return <NativeText {...rest} className={className} style={[fontStyle, style]} />;
}
