import { View } from "react-native";
import type { IconComponent } from "../../theme/projectCatalog";
import { Text } from "./Text";

interface BadgeProps {
  label: string;
  color: string;
  icon?: IconComponent;
  testID?: string;
}

export function Badge({ label, color, icon: Icon, testID }: BadgeProps) {
  return (
    <View className="flex-row items-center gap-1" testID={testID}>
      {Icon ? (
        <Icon size={12} color={color} testID={testID ? `${testID}-icon` : undefined} />
      ) : (
        <View
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: color }}
          testID={testID ? `${testID}-dot` : undefined}
        />
      )}
      <Text className="text-xs text-text-secondary dark:text-text-secondary-dark">{label}</Text>
    </View>
  );
}
