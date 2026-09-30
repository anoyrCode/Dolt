import type { ReactNode } from "react";
import { View } from "react-native";
import { Text } from "../ui/Text";

interface StatsCardProps {
  title?: string;
  trailing?: string;
  children: ReactNode;
  testID?: string;
}

export function StatsCard({ title, trailing, children, testID }: StatsCardProps) {
  return (
    <View
      className="rounded-lg border border-border bg-surface p-4 dark:border-border-dark dark:bg-surface-dark"
      testID={testID}
    >
      {title ? (
        <View className="mb-3 flex-row items-center justify-between">
          <Text accessibilityRole="header" className="text-base font-semibold text-text-primary dark:text-text-primary-dark">
            {title}
          </Text>
          {trailing ? (
            <Text className="text-xs text-text-secondary dark:text-text-secondary-dark">{trailing}</Text>
          ) : null}
        </View>
      ) : null}
      {children}
    </View>
  );
}
