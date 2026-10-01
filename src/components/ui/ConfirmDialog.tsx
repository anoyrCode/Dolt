import { useEffect, type ReactNode } from "react";
import { Keyboard, Modal, View } from "react-native";
import { Text } from "./Text";
import { Touchable } from "./Touchable";

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: ReactNode;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = "Cancel",
  destructive = false,
  onConfirm,
  onCancel,
  children,
}: ConfirmDialogProps) {
  useEffect(() => {
    // On iOS the keyboard sits above RN modals and would cover the dialog's buttons.
    if (visible) Keyboard.dismiss();
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View className="flex-1 items-center justify-center bg-black/40 px-6">
        <View className="w-full max-w-sm rounded-lg bg-surface p-5 dark:bg-surface-dark">
          <Text className="text-base font-semibold text-text-primary dark:text-text-primary-dark">{title}</Text>
          <Text className="mt-2 text-sm text-text-secondary dark:text-text-secondary-dark">{message}</Text>
          {children ? <View className="mt-3">{children}</View> : null}
          {/* Wraps, so a long confirm label ("Delete & move") never pushes Cancel off the card. */}
          <View className="mt-5 flex-row flex-wrap justify-end gap-2" testID="confirm-dialog-actions">
            <Touchable
              accessibilityRole="button"
              accessibilityLabel={cancelLabel}
              onPress={onCancel}
              className="min-h-11 justify-center rounded-sm px-4"
              testID="confirm-dialog-cancel"
            >
              <Text className="font-medium text-text-primary dark:text-text-primary-dark">{cancelLabel}</Text>
            </Touchable>
            <Touchable
              accessibilityRole="button"
              accessibilityLabel={confirmLabel}
              onPress={onConfirm}
              className={`min-h-11 justify-center rounded-sm px-4 ${destructive ? "bg-red-600" : "bg-accent"}`}
              testID="confirm-dialog-confirm"
            >
              <Text className="font-medium text-white">{confirmLabel}</Text>
            </Touchable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
