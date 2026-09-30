import { memo } from "react";
import { View } from "react-native";
import { useColorScheme } from "nativewind";
import { colors, contributionColors } from "../../theme/colors";
import { describeDay, type GridWeek } from "../../utils/contributionHelpers";
import { Text } from "../ui/Text";
import { Touchable } from "../ui/Touchable";

// Dense data grid: squares are smaller than the 44pt touch target on purpose;
// each is still a labelled button and the chosen day is spelled out below it.
const CELL_SIZE = 14;
const CELL_GAP = 3;
export const GRID_COLUMN_PITCH = CELL_SIZE + CELL_GAP;
// Fixed pixel sizes (not rem classes) so scrolling math can rely on them.
const ROW_LABEL_WIDTH = 16;
const ROW_LABEL_GAP = 4;
export const GRID_LEADING_INSET = ROW_LABEL_WIDTH + ROW_LABEL_GAP;
const ROW_LABELS = ["M", "", "W", "", "F", "", ""];

interface ContributionGridProps {
  weeks: GridWeek[];
  selectedKey: string | null;
  onSelect: (dateKey: string) => void;
  monthLabels?: { weekIndex: number; label: string }[];
  testID: string;
}

export function ContributionGrid({ weeks, selectedKey, onSelect, monthLabels, testID }: ContributionGridProps) {
  const { colorScheme } = useColorScheme();
  const scheme = colorScheme === "dark" ? "dark" : "light";
  const shades = contributionColors[scheme].cells;
  const outline = colors[scheme].textPrimary;

  return (
    <View testID={testID}>
      {monthLabels ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="h-4"
          style={{ marginLeft: GRID_LEADING_INSET, width: weeks.length * GRID_COLUMN_PITCH }}
        >
          {monthLabels.map(({ weekIndex, label }) => (
            <Text
              key={label}
              className="absolute text-[10px] text-text-secondary dark:text-text-secondary-dark"
              style={{ left: weekIndex * GRID_COLUMN_PITCH }}
            >
              {label}
            </Text>
          ))}
        </View>
      ) : null}
      <View className="flex-row">
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ width: ROW_LABEL_WIDTH, marginRight: ROW_LABEL_GAP, gap: CELL_GAP }}
        >
          {ROW_LABELS.map((label, index) => (
            <Text
              key={index}
              className="text-[10px] text-text-secondary dark:text-text-secondary-dark"
              style={{ height: CELL_SIZE, lineHeight: CELL_SIZE }}
            >
              {label}
            </Text>
          ))}
        </View>
        <View className="flex-row" style={{ gap: CELL_GAP }}>
          {weeks.map((week, weekIndex) => (
            <View key={weekIndex} style={{ gap: CELL_GAP }}>
              {week.map((cell, dayIndex) =>
                cell ? (
                  <GridSquare
                    key={cell.dateKey}
                    dateKey={cell.dateKey}
                    count={cell.count}
                    isFuture={cell.isFuture}
                    color={shades[cell.level]}
                    outline={outline}
                    selected={cell.dateKey === selectedKey}
                    onSelect={onSelect}
                    testID={`${testID}-${cell.dateKey}`}
                  />
                ) : (
                  <View key={`empty-${dayIndex}`} style={{ width: CELL_SIZE, height: CELL_SIZE }} />
                )
              )}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

interface GridSquareProps {
  dateKey: string;
  count: number;
  isFuture: boolean;
  color: string;
  outline: string;
  selected: boolean;
  onSelect: (dateKey: string) => void;
  testID: string;
}

// Memoized on plain values: a year grid has ~370 squares, and a tap or the
// minute clock tick should only redraw the squares whose data changed.
const GridSquare = memo(function GridSquare({
  dateKey,
  count,
  isFuture,
  color,
  outline,
  selected,
  onSelect,
  testID,
}: GridSquareProps) {
  const style = { width: CELL_SIZE, height: CELL_SIZE, borderRadius: 3, backgroundColor: color };
  // Days that haven't happened yet are drawn but can't be picked.
  if (isFuture) return <View style={style} testID={testID} />;
  return (
    <Touchable
      compact
      accessibilityRole="button"
      accessibilityLabel={describeDay(dateKey, count, ", ")}
      accessibilityState={{ selected }}
      onPress={() => onSelect(dateKey)}
      style={selected ? [style, { borderWidth: 2, borderColor: outline }] : style}
      testID={testID}
    />
  );
});

export function ContributionLegend() {
  const { colorScheme } = useColorScheme();
  const shades = contributionColors[colorScheme === "dark" ? "dark" : "light"].cells;
  return (
    <View
      accessible
      accessibilityLabel="Squares go from fewer to more tasks completed"
      className="flex-row items-center gap-1"
      testID="contribution-legend"
    >
      <Text className="mr-1 text-[10px] text-text-secondary dark:text-text-secondary-dark">Less</Text>
      {shades.map((shade) => (
        <View key={shade} style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: shade }} />
      ))}
      <Text className="ml-1 text-[10px] text-text-secondary dark:text-text-secondary-dark">More</Text>
    </View>
  );
}
