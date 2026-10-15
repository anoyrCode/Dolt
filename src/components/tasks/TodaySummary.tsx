import { useWindowDimensions, View } from "react-native";
import { useColorScheme } from "nativewind";
import { Check, CircleAlert, ListTodo } from "lucide-react-native";
import type { IconComponent } from "../../types/icon";
import { colors } from "../../theme/colors";
import { Text } from "../ui/Text";

interface TodaySummaryProps {
  dueToday: number;
  completedToday: number;
  overdue: number;
}

// Below this width, or with system text this large, each tile stacks its icon
// above the number so the three still fit one row (visual refresh §6.2).
const STACK_BELOW_WIDTH = 360;
const STACK_ABOVE_FONT_SCALE = 1.3;

export function TodaySummary({ dueToday, completedToday, overdue }: TodaySummaryProps) {
  const { width, fontScale } = useWindowDimensions();
  const stacked = width < STACK_BELOW_WIDTH || fontScale > STACK_ABOVE_FONT_SCALE;
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;

  return (
    <View className="flex-row gap-2" testID="today-summary">
      <SummaryTile
        icon={ListTodo}
        iconColor={palette.accentSoftFg}
        circleClass="bg-accent-soft dark:bg-accent-soft-dark"
        count={dueToday}
        label={dueToday === 1 ? "task today" : "tasks today"}
        stacked={stacked}
        testID="today-summary-due"
      />
      <SummaryTile
        icon={Check}
        iconColor={palette.success}
        circleClass="bg-success-soft dark:bg-success-soft-dark"
        count={completedToday}
        label="completed"
        stacked={stacked}
        testID="today-summary-completed"
      />
      <SummaryTile
        icon={CircleAlert}
        iconColor={palette.danger}
        circleClass="bg-danger-soft dark:bg-danger-soft-dark"
        count={overdue}
        label="overdue"
        stacked={stacked}
        testID="today-summary-overdue"
      />
    </View>
  );
}

interface SummaryTileProps {
  icon: IconComponent;
  iconColor: string;
  circleClass: string;
  count: number;
  label: string;
  stacked: boolean;
  testID: string;
}

// Read-only: one accessible element per tile, never a control (§6.2). The
// label gets its own line under the icon and number: beside the icon it would
// have too little room on most phones and break mid-word.
function SummaryTile({ icon: Icon, iconColor, circleClass, count, label, stacked, testID }: SummaryTileProps) {
  return (
    <View
      accessible
      accessibilityLabel={`${count} ${label}`}
      className="flex-1 gap-1.5 rounded-lg border border-border bg-surface p-3 dark:border-border-dark dark:bg-surface-dark"
      testID={testID}
    >
      <View className={stacked ? "gap-2" : "flex-row items-center gap-2.5"} testID={`${testID}-row`}>
        <View className={`h-8 w-8 items-center justify-center rounded-full ${circleClass}`} testID={`${testID}-circle`}>
          <Icon size={16} color={iconColor} />
        </View>
        <Text className="text-2xl font-bold tracking-number text-text-primary dark:text-text-primary-dark">{count}</Text>
      </View>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        className="text-[13px] text-text-secondary dark:text-text-secondary-dark"
      >
        {label}
      </Text>
    </View>
  );
}
