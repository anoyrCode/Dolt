import { View } from "react-native";
import { Text } from "./Text";
import { Touchable } from "./Touchable";

interface EmptyStateProps {
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, message, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View className="items-center px-6 py-12">
      <Text className="text-base font-medium text-text-primary dark:text-text-primary-dark">{title}</Text>
      <Text className="mt-1 text-center text-sm text-text-secondary dark:text-text-secondary-dark">{message}</Text>
      {actionLabel && onAction ? (
        <Touchable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          className="mt-4 min-h-11 justify-center rounded-lg bg-accent px-4"
          testID="empty-state-action"
        >
          <Text className="font-medium text-white">{actionLabel}</Text>
        </Touchable>
      ) : null}
    </View>
  );
}
