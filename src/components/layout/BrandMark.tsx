import { View } from "react-native";
import { Check } from "lucide-react-native";
import { Text } from "../ui/Text";

// The Taskra logo and wordmark (visual refresh §6.1): above every phone tab and
// at the top of the tablet sidebar. Decoration with a name, not a control.
export function BrandMark() {
  return (
    <View accessible accessibilityLabel="Taskra" className="min-h-11 flex-row items-center gap-2" testID="brand-mark">
      <View className="h-7 w-7 items-center justify-center rounded-sm bg-accent">
        <Check size={18} color="#FFFFFF" strokeWidth={3} />
      </View>
      <Text className="text-lg font-bold tracking-brand text-text-primary dark:text-text-primary-dark">Taskra</Text>
    </View>
  );
}
