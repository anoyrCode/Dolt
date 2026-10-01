import type { ReactNode } from "react";
import { View } from "react-native";

// Stand-in for React Native's KeyboardAvoidingView in tests: the keyboard can't
// run in Jest, so this only exposes the offset the view was given.
export default function MockKeyboardAvoidingView({
  keyboardVerticalOffset,
  children,
}: {
  keyboardVerticalOffset?: number;
  children?: ReactNode;
}) {
  return (
    <View testID="keyboard-avoiding-view" {...{ keyboardVerticalOffset }}>
      {children}
    </View>
  );
}
