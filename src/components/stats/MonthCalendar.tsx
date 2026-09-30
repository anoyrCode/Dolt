import { View } from "react-native";
import { useColorScheme } from "nativewind";
import { colors, contributionColors } from "../../theme/colors";
import { describeDay, type GridWeek } from "../../utils/contributionHelpers";
import { Text } from "../ui/Text";
import { Touchable } from "../ui/Touchable";

const WEEKDAY_HEADERS = ["M", "T", "W", "T", "F", "S", "S"];

interface MonthCalendarProps {
  weeks: GridWeek[];
  selectedKey: string | null;
  onSelect: (dateKey: string) => void;
}

export function MonthCalendar({ weeks, selectedKey, onSelect }: MonthCalendarProps) {
  const { colorScheme } = useColorScheme();
  const scheme = colorScheme === "dark" ? "dark" : "light";
  const shades = contributionColors[scheme];
  const outline = colors[scheme].textPrimary;

  return (
    <View className="gap-1" testID="month-calendar">
      <View className="flex-row gap-1">
        {WEEKDAY_HEADERS.map((label, index) => (
          <Text key={index} className="flex-1 text-center text-xs text-text-secondary dark:text-text-secondary-dark">
            {label}
          </Text>
        ))}
      </View>
      {weeks.map((week, weekIndex) => (
        <View key={weekIndex} className="flex-row gap-1">
          {week.map((cell, dayIndex) => {
            if (!cell) return <View key={`empty-${dayIndex}`} className="min-h-11 flex-1" />;
            const day = Number(cell.dateKey.slice(8));
            const style = { backgroundColor: shades.cells[cell.level] };
            const number = (
              <Text className={`text-sm ${cell.isToday ? "font-semibold" : ""}`} style={{ color: cell.isFuture ? shades.futureText : shades.text[cell.level] }}>
                {day}
              </Text>
            );
            if (cell.isFuture) {
              return (
                <View
                  key={cell.dateKey}
                  className="min-h-11 flex-1 items-center justify-center rounded-sm"
                  style={style}
                  testID={`month-day-${cell.dateKey}`}
                >
                  {number}
                </View>
              );
            }
            const selected = cell.dateKey === selectedKey;
            return (
              <Touchable
                key={cell.dateKey}
                // Seven across must fit small phones; min-h-11 still gives 44pt height.
                compact
                accessibilityRole="button"
                accessibilityLabel={describeDay(cell.dateKey, cell.count, ", ")}
                accessibilityState={{ selected }}
                onPress={() => onSelect(cell.dateKey)}
                className="min-h-11 flex-1 items-center justify-center rounded-sm"
                style={selected ? [style, { borderWidth: 2, borderColor: outline }] : style}
                testID={`month-day-${cell.dateKey}`}
              >
                {number}
              </Touchable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
