import { View } from "react-native";
import { describeChange, type PeriodStat, type StatPeriod } from "../../utils/statsHelpers";
import { Text } from "../ui/Text";
import { ChangeBadge } from "./ChangeBadge";

interface StatCardProps {
  label: string;
  period: StatPeriod;
  stat: PeriodStat;
  testID: string;
}

export function StatCard({ label, period, stat, testID }: StatCardProps) {
  const spoken = [label, `${stat.count} completed`, describeChange(stat.change, period)].filter(Boolean).join(", ");
  return (
    <View
      accessible
      accessibilityLabel={spoken}
      className="flex-1 rounded-lg border border-border bg-surface p-3 dark:border-border-dark dark:bg-surface-dark"
      testID={testID}
    >
      <Text className="text-xs text-text-secondary dark:text-text-secondary-dark">{label}</Text>
      <Text className="mt-1 text-2xl font-bold tracking-number text-text-primary dark:text-text-primary-dark">{stat.count}</Text>
      <Text className="text-xs text-text-secondary dark:text-text-secondary-dark">completed</Text>
      <View className="mt-1 min-h-4">
        <ChangeBadge change={stat.change} testID={`${testID}-change`} />
      </View>
    </View>
  );
}
