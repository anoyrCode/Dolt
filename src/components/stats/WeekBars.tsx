import { View } from "react-native";
import { countLabel, type WeekdayBar } from "../../utils/contributionHelpers";
import { Text } from "../ui/Text";

export function WeekBars({ days }: { days: WeekdayBar[] }) {
  const max = Math.max(1, ...days.map((day) => day.count));
  return (
    <View className="gap-2" testID="week-bars">
      {days.map((day) => (
        <View
          key={day.dateKey}
          accessible
          accessibilityLabel={`${day.fullLabel}, ${day.isFuture ? "upcoming" : countLabel(day.count)}`}
          className="flex-row items-center gap-3"
          testID={`week-bar-${day.label}`}
        >
          <Text
            className={
              day.isToday
                ? "w-9 text-sm font-semibold text-text-primary dark:text-text-primary-dark"
                : "w-9 text-sm text-text-secondary dark:text-text-secondary-dark"
            }
          >
            {day.label}
          </Text>
          <View className="h-3 flex-1 rounded-sm bg-border dark:bg-border-dark">
            <View
              className="h-3 rounded-sm bg-accent dark:bg-accent-dark"
              style={{ width: `${(day.count / max) * 100}%` }}
              testID={`week-bar-${day.label}-fill`}
            />
          </View>
          <Text className="w-6 text-right text-sm text-text-secondary dark:text-text-secondary-dark">
            {day.isFuture ? "" : day.count}
          </Text>
        </View>
      ))}
    </View>
  );
}
