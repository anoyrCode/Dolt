import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import { useWindowTop } from "../../hooks/useWindowTop";

// React Native's KeyboardAvoidingView compares its position inside its parent
// with the keyboard's position on screen, so it pads too little whenever it
// doesn't start at the top of the screen — under a header, in a sheet, in the
// tablet editor pane. Giving it its real on-screen top fixes that.
export function KeyboardAvoider({ children }: { children: ReactNode }) {
  const { ref, top, onLayout } = useWindowTop();
  return (
    <View ref={ref} onLayout={onLayout} className="flex-1">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={top}
        className="flex-1"
      >
        {children}
      </KeyboardAvoidingView>
    </View>
  );
}
