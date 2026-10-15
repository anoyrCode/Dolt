import { View } from "react-native";
import { Text } from "../ui/Text";

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
}

// Every tab's title block: a bold 30px page title with tightened tracking and
// an optional line under it (visual refresh §4.1).
export function ScreenHeader({ title, subtitle }: ScreenHeaderProps) {
  return (
    <View testID="screen-header">
      <Text accessibilityRole="header" className="text-3xl font-bold tracking-title text-text-primary dark:text-text-primary-dark">
        {title}
      </Text>
      {subtitle ? (
        <Text className="mt-1 text-base text-text-secondary dark:text-text-secondary-dark">{subtitle}</Text>
      ) : null}
    </View>
  );
}
