import { Text } from "react-native";
import { describeDay } from "../../utils/contributionHelpers";

export function CellCaption({ dateKey, count }: { dateKey: string | null; count: number }) {
  return (
    <Text
      accessibilityLiveRegion="polite"
      className="mt-2 text-sm text-text-secondary dark:text-text-secondary-dark"
      testID="cell-caption"
    >
      {dateKey ? describeDay(dateKey, count) : "Tap a square to see that day."}
    </Text>
  );
}
