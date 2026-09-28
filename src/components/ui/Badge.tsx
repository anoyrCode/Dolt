import { Text, View } from "react-native";

interface BadgeProps {
  label: string;
  color: string;
  testID?: string;
}

export function Badge({ label, color, testID }: BadgeProps) {
  return (
    <View className="flex-row items-center gap-1" testID={testID}>
      <View
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: color }}
        testID={testID ? `${testID}-dot` : undefined}
      />
      <Text className="text-xs text-text-secondary dark:text-text-secondary-dark">{label}</Text>
    </View>
  );
}
