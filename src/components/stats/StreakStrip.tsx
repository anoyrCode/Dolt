import { View } from "react-native";
import { useColorScheme } from "nativewind";
import { colors, contributionColors } from "../../theme/colors";
import type { StripDay } from "../../utils/streakHelpers";

export function StreakStrip({ days }: { days: StripDay[] }) {
  const { colorScheme } = useColorScheme();
  const scheme = colorScheme === "dark" ? "dark" : "light";
  const activeDays = days.filter((day) => day.active).length;
  return (
    <View
      accessible
      accessibilityLabel={`Last ${days.length} days: active on ${activeDays} ${activeDays === 1 ? "day" : "days"}`}
      className="flex-row gap-1"
      testID="streak-strip"
    >
      {days.map((day) => (
        <View
          key={day.dateKey}
          className="h-6 flex-1 rounded-sm"
          style={{
            backgroundColor: day.active ? colors[scheme].accent : contributionColors[scheme].cells[0],
            ...(day.isToday ? { borderWidth: 2, borderColor: colors[scheme].textPrimary } : {}),
          }}
          testID={`streak-day-${day.dateKey}`}
        />
      ))}
    </View>
  );
}
