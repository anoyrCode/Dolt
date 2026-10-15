import { View } from "react-native";
import type { DailyCounts } from "../../utils/contributionHelpers";
import { formatMonthDay } from "../../utils/dateHelpers";
import { computeStreaks, recentDays, type StreakRun } from "../../utils/streakHelpers";
import { Text } from "../ui/Text";
import { StatsCard } from "./StatsCard";
import { StreakStrip } from "./StreakStrip";

function dayWord(count: number): string {
  return count === 1 ? "day" : "days";
}

function formatRun(run: StreakRun): string {
  return run.start === run.end ? formatMonthDay(run.start) : `${formatMonthDay(run.start)} – ${formatMonthDay(run.end)}`;
}

export function StreaksPanel({ counts, now }: { counts: DailyCounts; now: Date }) {
  const { current, completedToday, longest } = computeStreaks(counts, now);
  const longestLength = longest?.length ?? 0;
  const range = longest ? formatRun(longest) : null;
  const message = completedToday
    ? "You've completed a task today. Keep it going!"
    : current > 0
      ? `Complete a task today to keep your ${current}-day streak.`
      : "Complete a task to start a streak.";

  return (
    <StatsCard>
      <View className="flex-row gap-4">
        <View
          accessible
          accessibilityLabel={`Current streak, ${current} ${dayWord(current)}`}
          className="flex-1"
          testID="current-streak"
        >
          <Text className="text-xs text-text-secondary dark:text-text-secondary-dark">Current streak</Text>
          <Text className="text-4xl font-bold tracking-number text-text-primary dark:text-text-primary-dark">{current}</Text>
          <Text className="text-sm text-text-secondary dark:text-text-secondary-dark">{dayWord(current)}</Text>
        </View>
        <View
          accessible
          accessibilityLabel={[`Longest streak, ${longestLength} ${dayWord(longestLength)}`, range].filter(Boolean).join(", ")}
          className="flex-1"
          testID="longest-streak"
        >
          <Text className="text-xs text-text-secondary dark:text-text-secondary-dark">Longest streak</Text>
          <Text className="text-2xl font-bold tracking-number text-text-primary dark:text-text-primary-dark">{longestLength}</Text>
          <Text className="text-sm text-text-secondary dark:text-text-secondary-dark">
            {range ? `${dayWord(longestLength)} · ${range}` : dayWord(longestLength)}
          </Text>
        </View>
      </View>
      <View className="mt-4">
        <StreakStrip days={recentDays(counts, now)} />
      </View>
      <Text className="mt-3 text-sm text-text-primary dark:text-text-primary-dark">{message}</Text>
    </StatsCard>
  );
}
