import { View } from "react-native";
import { Text } from "../ui/Text";

export interface SummaryItem {
  label: string;
  value: string;
  detail?: string;
  testID: string;
}

export function SummaryGrid({ items, columns = 2 }: { items: SummaryItem[]; columns?: 2 | 3 }) {
  return (
    <View className="flex-row flex-wrap">
      {items.map((item) => (
        <View
          key={item.label}
          accessible
          accessibilityLabel={[item.label, item.value, item.detail].filter(Boolean).join(", ")}
          className={`${columns === 3 ? "w-1/3" : "w-1/2"} py-2 pr-2`}
          testID={item.testID}
        >
          <Text className="text-xl font-bold tracking-number text-text-primary dark:text-text-primary-dark">{item.value}</Text>
          <Text className="text-xs text-text-secondary dark:text-text-secondary-dark">{item.label}</Text>
          {item.detail ? (
            <Text className="text-xs text-text-secondary dark:text-text-secondary-dark">{item.detail}</Text>
          ) : null}
        </View>
      ))}
    </View>
  );
}
