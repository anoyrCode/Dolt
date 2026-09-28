import { useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <View className="flex-1 bg-bg px-4 pt-4 dark:bg-bg-dark">
      <Text className="text-lg text-text-primary dark:text-text-primary-dark">Edit task {id}</Text>
    </View>
  );
}
