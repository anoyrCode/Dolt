import { Text } from "react-native";
import type { Change } from "../../utils/statsHelpers";

export function ChangeBadge({ change, testID }: { change: Change; testID?: string }) {
  if (change.kind === "none") return null;
  if (change.kind === "new") {
    return (
      <Text className="text-xs font-medium text-accent dark:text-accent-dark" testID={testID}>
        New
      </Text>
    );
  }
  if (change.kind === "same") {
    return (
      <Text className="text-xs font-medium text-text-secondary dark:text-text-secondary-dark" testID={testID}>
        0%
      </Text>
    );
  }
  const up = change.kind === "up";
  return (
    <Text
      className={
        up
          ? "text-xs font-medium text-green-700 dark:text-green-400"
          : "text-xs font-medium text-red-600 dark:text-red-400"
      }
      testID={testID}
    >
      {up ? `↑ +${change.percent}%` : `↓ −${change.percent}%`}
    </Text>
  );
}
