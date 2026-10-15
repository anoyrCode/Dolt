import { useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import type { Task } from "../../types/task";
import {
  buildMonthCalendar,
  buildWeekdayBars,
  buildYearWeeks,
  countByHour,
  monthLabelsForWeeks,
  summarizeCells,
  yearScrollOffset,
  type DailyCounts,
} from "../../utils/contributionHelpers";
import { formatMonthDay } from "../../utils/dateHelpers";
import { allTimeSummary, countInCurrentPeriod, monthSummary, type BestDay } from "../../utils/statsHelpers";
import { SegmentedControl } from "../ui/SegmentedControl";
import { Text } from "../ui/Text";
import { CellCaption } from "./CellCaption";
import {
  ContributionGrid,
  ContributionLegend,
  ContributionRowLabels,
  GRID_COLUMN_PITCH,
  MONTH_LABEL_HEIGHT,
} from "./ContributionGrid";
import { HourBars } from "./HourBars";
import { MonthCalendar } from "./MonthCalendar";
import { StatsCard } from "./StatsCard";
import { SummaryGrid, type SummaryItem } from "./SummaryGrid";
import { WeekBars } from "./WeekBars";

export type InsightPeriod = "day" | "week" | "month" | "year";

const PERIOD_OPTIONS: { value: InsightPeriod; label: string }[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year" },
];

function plural(count: number, word: string): string {
  return `${count} ${count === 1 ? word : `${word}s`}`;
}

function bestDayItem(bestDay: BestDay | null, testID: string): SummaryItem {
  return bestDay
    ? { label: "Best Day", value: String(bestDay.count), detail: formatMonthDay(bestDay.dateKey), testID }
    : { label: "Best Day", value: "—", testID };
}

interface InsightsPanelProps {
  tasks: Task[];
  counts: DailyCounts;
  now: Date;
  period: InsightPeriod;
  onPeriodChange: (period: InsightPeriod) => void;
}

export function InsightsPanel({ tasks, counts, now, period, onPeriodChange }: InsightsPanelProps) {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const summary = allTimeSummary(tasks, counts, now);
  const selectedCount = selectedKey ? counts.get(selectedKey) ?? 0 : 0;

  return (
    <View className="gap-4">
      <SegmentedControl
        options={PERIOD_OPTIONS}
        value={period}
        onChange={(next) => {
          setSelectedKey(null);
          onPeriodChange(next);
        }}
        accessibilityLabel="Insights period"
        testID="insights-period"
      />

      {period === "day" ? (
        <StatsCard title="Today">
          <Text className="text-3xl font-bold tracking-number text-text-primary dark:text-text-primary-dark" testID="day-total">
            {plural(countInCurrentPeriod(counts, "day", now), "task")}
          </Text>
          <Text className="mb-3 text-sm text-text-secondary dark:text-text-secondary-dark">Completed today</Text>
          <HourBars hours={countByHour(tasks, now)} currentHour={now.getHours()} />
        </StatsCard>
      ) : null}

      {period === "week" ? (
        <StatsCard title="This Week">
          <WeekBars days={buildWeekdayBars(counts, now)} />
          <Text className="mt-3 text-sm text-text-primary dark:text-text-primary-dark">
            {`${countInCurrentPeriod(counts, "week", now)} completed this week`}
          </Text>
        </StatsCard>
      ) : null}

      {period === "month" ? (
        <MonthSection counts={counts} now={now} selectedKey={selectedKey} selectedCount={selectedCount} onSelect={setSelectedKey} />
      ) : null}

      {period === "year" ? (
        <YearSection counts={counts} now={now} selectedKey={selectedKey} selectedCount={selectedCount} onSelect={setSelectedKey} />
      ) : null}

      <StatsCard title="Productivity Summary">
        <SummaryGrid
          items={[
            { label: "Total Completed", value: String(summary.total), testID: "summary-total" },
            {
              label: "Average / Day",
              value: summary.averagePerDay === null ? "—" : summary.averagePerDay.toFixed(1),
              testID: "summary-average",
            },
            bestDayItem(summary.bestDay, "summary-best"),
            summary.completionRate === null
              ? { label: "Completion Rate", value: "—", testID: "summary-rate" }
              : { label: "Completion Rate", value: `${summary.completionRate}%`, detail: "of all tasks", testID: "summary-rate" },
          ]}
        />
      </StatsCard>
    </View>
  );
}

interface SectionProps {
  counts: DailyCounts;
  now: Date;
  selectedKey: string | null;
  selectedCount: number;
  onSelect: (dateKey: string) => void;
}

function MonthSection({ counts, now, selectedKey, selectedCount, onSelect }: SectionProps) {
  const { total, averagePerDay, bestDay } = monthSummary(counts, now);
  return (
    <StatsCard title="This Month">
      <SummaryGrid
        columns={3}
        items={[
          { label: "Total Completed", value: String(total), testID: "month-total" },
          { label: "Average / Day", value: averagePerDay.toFixed(1), testID: "month-average" },
          bestDayItem(bestDay, "month-best"),
        ]}
      />
      <View className="mt-3">
        <MonthCalendar weeks={buildMonthCalendar(counts, now)} selectedKey={selectedKey} onSelect={onSelect} />
      </View>
      <CellCaption dateKey={selectedKey} count={selectedCount} />
    </StatsCard>
  );
}

function YearSection({ counts, now, selectedKey, selectedCount, onSelect }: SectionProps) {
  const year = now.getFullYear();
  const weeks = useMemo(() => buildYearWeeks(counts, year, now), [counts, year, now]);
  const { total, activeDays } = summarizeCells(weeks);
  const scrollRef = useRef<ScrollView>(null);
  const [viewportWidth, setViewportWidth] = useState(0);

  useEffect(() => {
    // Open at the current week — only on first layout, so the grid doesn't jump
    // back every minute while the user is scrolling through the year.
    if (viewportWidth > 0) {
      scrollRef.current?.scrollTo({
        x: yearScrollOffset(weeks, GRID_COLUMN_PITCH, viewportWidth),
        animated: false,
      });
    }
  }, [viewportWidth]);

  return (
    <StatsCard title={String(year)}>
      {/* The M/W/F labels sit outside the scroll, so they stay put while the year scrolls (§22). */}
      <View className="flex-row">
        <ContributionRowLabels topInset={MONTH_LABEL_HEIGHT} testID="year-grid-row-labels" />
        <ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          onLayout={(event) => setViewportWidth(event.nativeEvent.layout.width)}
          testID="year-scroll"
        >
          <ContributionGrid
            weeks={weeks}
            selectedKey={selectedKey}
            onSelect={onSelect}
            monthLabels={monthLabelsForWeeks(weeks)}
            rowLabels={false}
            testID="year-grid"
          />
        </ScrollView>
      </View>
      <CellCaption dateKey={selectedKey} count={selectedCount} />
      <View className="mt-3 flex-row items-center justify-between">
        <Text className="flex-1 text-sm text-text-primary dark:text-text-primary-dark">
          {`${year}: ${plural(total, "task")} completed on ${plural(activeDays, "day")}`}
        </Text>
        <ContributionLegend />
      </View>
    </StatsCard>
  );
}
