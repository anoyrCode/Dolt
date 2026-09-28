import { Text, View } from "react-native";

export default function SettingsScreen() {
  return (
    <View className="flex-1 bg-bg px-4 pt-4 dark:bg-bg-dark">
      <Text className="text-2xl font-semibold text-text-primary dark:text-text-primary-dark">Settings</Text>
    </View>
  );
}
