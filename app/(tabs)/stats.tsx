import { useState } from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { InsightsPanel, type InsightPeriod } from "../../src/components/stats/InsightsPanel";
import { OverviewPanel } from "../../src/components/stats/OverviewPanel";
import { StreaksPanel } from "../../src/components/stats/StreaksPanel";
import { LoadErrorMessage } from "../../src/components/ui/LoadErrorMessage";
import { SegmentedControl } from "../../src/components/ui/SegmentedControl";
import { StatsSkeleton } from "../../src/components/ui/Skeleton";
import { Text } from "../../src/components/ui/Text";
import { useContributionData } from "../../src/hooks/useContributionData";
import { useProjects } from "../../src/hooks/useProjects";
import { useTasks } from "../../src/hooks/useTasks";

type StatsSection = "overview" | "insights" | "streaks";

const SECTION_OPTIONS: { value: StatsSection; label: string }[] = [
  { value: "overview", label: "Overview" },
  { value: "insights", label: "Insights" },
  { value: "streaks", label: "Streaks" },
];

export default function StatsScreen() {
  const { tasks, isLoaded, loadError } = useTasks();
  const { projects, isLoaded: projectsLoaded, loadError: projectsError } = useProjects();
  const { counts, now } = useContributionData();
  // Kept while switching tabs (tab screens stay mounted); reset on restart (§7, §7.2).
  const [section, setSection] = useState<StatsSection>("overview");
  const [period, setPeriod] = useState<InsightPeriod>("week");

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-bg dark:bg-bg-dark">
      <ScrollView contentContainerClassName="px-4 pb-8 pt-4">
        <View className="w-full max-w-2xl self-center">
          <Text accessibilityRole="header" className="text-2xl font-semibold text-text-primary dark:text-text-primary-dark">
            Productivity
          </Text>
          <Text className="mt-1 text-base text-text-secondary dark:text-text-secondary-dark">
            Track your progress and stay consistent.
          </Text>
          <View className="my-4">
            <SegmentedControl
              options={SECTION_OPTIONS}
              value={section}
              onChange={setSection}
              accessibilityLabel="Productivity view"
              testID="stats-section"
            />
          </View>
          {loadError || projectsError ? (
            <LoadErrorMessage />
          ) : isLoaded && projectsLoaded ? (
            section === "overview" ? (
              <OverviewPanel tasks={tasks} projects={projects} counts={counts} now={now} />
            ) : section === "insights" ? (
              <InsightsPanel tasks={tasks} counts={counts} now={now} period={period} onPeriodChange={setPeriod} />
            ) : (
              <StreaksPanel counts={counts} now={now} />
            )
          ) : (
            <StatsSkeleton />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
