import { memo, useState } from "react";
import { View } from "react-native";
import { useColorScheme } from "nativewind";
import { colors, contributionColors } from "../../theme/colors";
import { describeDay, fitCellSize, type GridWeek } from "../../utils/contributionHelpers";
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
const GRID_LEADING_INSET = ROW_LABEL_WIDTH + ROW_LABEL_GAP;
export const MONTH_LABEL_HEIGHT = 16;
const ROW_LABELS = ["M", "", "W", "", "F", "", ""];

// The M/W/F column. Hidden from screen readers: every square names its own date.
export function ContributionRowLabels({
  cellSize = CELL_SIZE,
  topInset = 0,
  testID,
}: {
  cellSize?: number;
  topInset?: number;
  testID: string;
}) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: ROW_LABEL_WIDTH, marginRight: ROW_LABEL_GAP, marginTop: topInset, gap: CELL_GAP }}
      testID={testID}
    >
      {ROW_LABELS.map((label, index) => (
        <Text
          key={index}
          // Sized to the squares, so it stays fixed while large system text scales the rest.
          allowFontScaling={false}
          className="text-[10px] text-text-secondary dark:text-text-secondary-dark"
          style={{ height: cellSize, lineHeight: cellSize }}
        >
          {label}
        </Text>
      ))}
    </View>
  );
}

interface ContributionGridProps {
  weeks: GridWeek[];
  selectedKey: string | null;
  onSelect: (dateKey: string) => void;
  monthLabels?: { weekIndex: number; label: string }[];
  // Measure the available width and shrink the squares (10–14pt) to fit it (§22).
  fit?: boolean;
  // Off when the caller draws ContributionRowLabels itself, outside a scroll view.
  rowLabels?: boolean;
  testID: string;
}

export function ContributionGrid({
  weeks,
  selectedKey,
  onSelect,
  monthLabels,
  fit = false,
  rowLabels = true,
  testID,
}: ContributionGridProps) {
  const { colorScheme } = useColorScheme();
  const scheme = colorScheme === "dark" ? "dark" : "light";
  const shades = contributionColors[scheme].cells;
  const outline = colors[scheme].textPrimary;
  const [cellSize, setCellSize] = useState(CELL_SIZE);
  const leadingInset = rowLabels ? GRID_LEADING_INSET : 0;
  const pitch = cellSize + CELL_GAP;

  return (
    <View
      onLayout={
        fit
          ? (event) => setCellSize(fitCellSize(event.nativeEvent.layout.width, weeks.length, CELL_GAP, leadingInset))
          : undefined
      }
      testID={testID}
    >
      {monthLabels ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ marginLeft: leadingInset, height: MONTH_LABEL_HEIGHT, width: weeks.length * pitch }}
        >
          {monthLabels.map(({ weekIndex, label }) => (
            <Text
              key={label}
              // Sized to the squares, so it stays fixed while large system text scales the rest.
              allowFontScaling={false}
              className="absolute text-[10px] text-text-secondary dark:text-text-secondary-dark"
              style={{ left: weekIndex * pitch }}
            >
              {label}
            </Text>
          ))}
        </View>
      ) : null}
      <View className="flex-row">
        {rowLabels ? <ContributionRowLabels cellSize={cellSize} testID={`${testID}-row-labels`} /> : null}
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
                    cellSize={cellSize}
                    outline={outline}
                    selected={cell.dateKey === selectedKey}
                    onSelect={onSelect}
                    testID={`${testID}-${cell.dateKey}`}
                  />
                ) : (
                  <View key={`empty-${dayIndex}`} style={{ width: cellSize, height: cellSize }} />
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
  cellSize: number;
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
  cellSize,
  outline,
  selected,
  onSelect,
  testID,
}: GridSquareProps) {
  const style = { width: cellSize, height: cellSize, borderRadius: 3, backgroundColor: color };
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
