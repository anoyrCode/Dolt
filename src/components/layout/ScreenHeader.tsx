import { View } from "react-native";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { Text } from "../ui/Text";
import { BrandMark } from "./BrandMark";

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
}

// Every tab's title block: the Taskra mark on phones, then a bold 30px page
// title with tightened tracking and an optional line under it (visual refresh §4.1, §6.1).
export function ScreenHeader({ title, subtitle }: ScreenHeaderProps) {
  // On tablets the sidebar carries the mark, so it never shows twice.
  const { isTablet } = useBreakpoint();
  return (
    <View testID="screen-header">
      {isTablet ? null : (
        <View className="mb-3">
          <BrandMark />
        </View>
      )}
      <Text accessibilityRole="header" className="text-3xl font-bold tracking-title text-text-primary dark:text-text-primary-dark">
        {title}
      </Text>
      {subtitle ? (
        <Text className="mt-1 text-base text-text-secondary dark:text-text-secondary-dark">{subtitle}</Text>
      ) : null}
    </View>
  );
}
