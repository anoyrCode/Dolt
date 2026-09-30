import { useMemo, useState } from "react";
import { View } from "react-native";
import type { Project } from "../../types/project";
import type { Task } from "../../types/task";
import { buildRecentWeeks, summarizeCells, type DailyCounts } from "../../utils/contributionHelpers";
import { periodStat, projectBreakdown } from "../../utils/statsHelpers";
import { Text } from "../ui/Text";
import { CellCaption } from "./CellCaption";
import { ContributionGrid, ContributionLegend } from "./ContributionGrid";
import { ProjectBars } from "./ProjectBars";
import { StatCard } from "./StatCard";
import { StatsCard } from "./StatsCard";

interface OverviewPanelProps {
  tasks: Task[];
  projects: Project[];
  counts: DailyCounts;
  now: Date;
}

export function OverviewPanel({ tasks, projects, counts, now }: OverviewPanelProps) {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const weeks = useMemo(() => buildRecentWeeks(counts, now), [counts, now]);
  const { total } = summarizeCells(weeks);

  return (
    <View className="gap-4">
      <StatsCard title="Task Activity">
        <ContributionGrid weeks={weeks} selectedKey={selectedKey} onSelect={setSelectedKey} fit testID="activity-grid" />
        <CellCaption dateKey={selectedKey} count={selectedKey ? counts.get(selectedKey) ?? 0 : 0} />
        <View className="mt-3 flex-row items-center justify-between">
          <Text className="flex-1 text-sm text-text-primary dark:text-text-primary-dark">
            {counts.size > 0 ? `${total} completed in the last 16 weeks` : "Complete a task to see your activity here."}
          </Text>
          <ContributionLegend />
        </View>
      </StatsCard>

      <View className="flex-row gap-2">
        <StatCard label="Today" period="day" stat={periodStat(tasks, counts, "day", now)} testID="stat-today" />
        <StatCard label="This Week" period="week" stat={periodStat(tasks, counts, "week", now)} testID="stat-week" />
        <StatCard label="This Month" period="month" stat={periodStat(tasks, counts, "month", now)} testID="stat-month" />
      </View>

      <StatsCard title="Tasks by Project" trailing="This month">
        <ProjectBars rows={projectBreakdown(tasks, projects, now)} />
      </StatsCard>
    </View>
  );
}
