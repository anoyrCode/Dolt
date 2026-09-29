import { Text, View } from "react-native";

export function LoadErrorMessage() {
  return (
    <View className="px-4 py-12">
      <Text accessibilityRole="alert" className="text-center text-sm text-text-secondary dark:text-text-secondary-dark">
        Couldn't load your tasks. Close the app and open it again.
      </Text>
    </View>
  );
}
