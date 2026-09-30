import type { ReactNode } from "react";
import { Modal, ScrollView, View } from "react-native";
import Animated, { SlideInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Text } from "./Text";
import { Touchable } from "./Touchable";

interface SheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  testID?: string;
}

export function Sheet({ visible, title, onClose, children, footer, testID = "sheet" }: SheetProps) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 justify-end">
        <Touchable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={onClose}
          className="absolute inset-0 bg-black/40"
          testID={`${testID}-backdrop`}
        />
        {/* Slides up while the backdrop fades (§15). Only inline styles here: NativeWind
            doesn't style Reanimated components, so the panel's classes stay on the View. */}
        <Animated.View entering={SlideInDown.duration(220)} style={{ maxHeight: "70%" }} testID={`${testID}-panel`}>
          <View
            className="rounded-t-lg bg-surface pt-2 dark:bg-surface-dark"
            // Shrinks to the 70% limit, so the ScrollView inside scrolls instead of overflowing.
            style={{ paddingBottom: insets.bottom + 16, flexShrink: 1 }}
            testID={testID}
          >
            <Text
              accessibilityRole="header"
              className="px-4 py-3 text-xs font-medium uppercase text-text-secondary dark:text-text-secondary-dark"
            >
              {title}
            </Text>
            <ScrollView testID={`${testID}-scroll`}>{children}</ScrollView>
            {footer}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
