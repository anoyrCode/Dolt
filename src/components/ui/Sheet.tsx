import type { ReactNode } from "react";
import { Modal, ScrollView, View } from "react-native";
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
        <View
          className="max-h-[70%] rounded-t-lg bg-surface pt-2 dark:bg-surface-dark"
          style={{ paddingBottom: insets.bottom + 16 }}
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
      </View>
    </Modal>
  );
}
