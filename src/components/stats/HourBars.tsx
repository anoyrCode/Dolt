import { View } from "react-native";
import { useColorScheme } from "nativewind";
import { colors } from "../../theme/colors";
import { countLabel } from "../../utils/contributionHelpers";
import { Text } from "../ui/Text";

const AXIS_LABELS = ["00", "06", "12", "18"];

export function HourBars({ hours, currentHour }: { hours: number[]; currentHour: number }) {
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  const max = Math.max(1, ...hours);
  return (
    <View testID="hour-bars">
      <View className="h-24 flex-row items-end" style={{ gap: 2 }}>
        {hours.map((count, hour) => (
          <View
            key={hour}
            accessible
            accessibilityLabel={`${String(hour).padStart(2, "0")}:00, ${countLabel(count)}`}
            className={`flex-1 rounded-sm ${hour > currentHour ? "opacity-40" : ""}`}
            style={{
              height: `${Math.max(4, (count / max) * 100)}%`,
              backgroundColor: count > 0 ? palette.accent : palette.border,
            }}
            testID={`hour-bar-${hour}`}
          />
        ))}
      </View>
      <View className="mt-1 flex-row">
        {AXIS_LABELS.map((label) => (
          <Text key={label} className="flex-1 text-[10px] text-text-secondary dark:text-text-secondary-dark">
            {label}
          </Text>
        ))}
      </View>
    </View>
  );
}
