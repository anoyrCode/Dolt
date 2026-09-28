import { Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function StatsScreen() {
  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-bg px-4 pt-4 dark:bg-bg-dark">
      <Text className="text-2xl font-semibold text-text-primary dark:text-text-primary-dark">Productivity</Text>
    </SafeAreaView>
  );
}
