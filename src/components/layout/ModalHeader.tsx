import { View } from "react-native";
import { useColorScheme } from "nativewind";
import { X } from "lucide-react-native";
import { colors } from "../../theme/colors";
import { Text } from "../ui/Text";
import { Touchable } from "../ui/Touchable";

export function ModalHeader({ title, onClose }: { title: string; onClose: () => void }) {
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  return (
    <View className="flex-row items-center border-b border-border px-2 dark:border-border-dark">
      <Touchable
        accessibilityRole="button"
        accessibilityLabel="Close"
        onPress={onClose}
        className="h-11 w-11 items-center justify-center"
        testID="modal-close"
      >
        <X size={20} color={palette.textPrimary} />
      </Touchable>
      <Text
        accessibilityRole="header"
        className="flex-1 text-center text-base font-semibold text-text-primary dark:text-text-primary-dark"
      >
        {title}
      </Text>
      <View className="h-11 w-11" />
    </View>
  );
}
