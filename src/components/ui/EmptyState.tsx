import { View } from "react-native";
import { Button } from "./Button";
import { Text } from "./Text";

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
        <Button label={actionLabel} onPress={onAction} className="mt-4" testID="empty-state-action" />
      ) : null}
    </View>
  );
}
