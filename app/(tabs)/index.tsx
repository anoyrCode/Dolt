import { useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ScreenHeader } from "../../src/components/layout/ScreenHeader";
import { TaskList } from "../../src/components/tasks/TaskList";
import { TodaySummary } from "../../src/components/tasks/TodaySummary";
import { UpcomingList } from "../../src/components/tasks/UpcomingList";
import { EmptyState } from "../../src/components/ui/EmptyState";
import { LoadErrorMessage } from "../../src/components/ui/LoadErrorMessage";
import { SegmentedControl } from "../../src/components/ui/SegmentedControl";
import { TaskListSkeleton } from "../../src/components/ui/Skeleton";
import { useProjects } from "../../src/hooks/useProjects";
import { useTaskActions } from "../../src/hooks/useTaskActions";
import { useNow } from "../../src/hooks/useNow";
import { useGuardedNavigation, useOpenTask } from "../../src/hooks/useOpenTask";
import { useTasks } from "../../src/hooks/useTasks";
import { formatTodayHeading } from "../../src/utils/dateHelpers";
import {
  filterTodayTasks,
  getGreeting,
  selectTodayTasks,
  selectUpcomingTasks,
  summarizeToday,
  type TodayFilter,
} from "../../src/utils/taskSelectors";

export default function TodayScreen() {
  const router = useRouter();
  const openTask = useOpenTask();
  const guarded = useGuardedNavigation();
  const { tasks, isLoaded, loadError } = useTasks();
  const { toggleTask } = useTaskActions();
  const { projects, isLoaded: projectsLoaded, loadError: projectsError } = useProjects();
  const now = useNow();
  // Kept while switching tabs (tab screens stay mounted); reset on restart (§6.3).
  const [filter, setFilter] = useState<TodayFilter>("all");

  const todayTasks = selectTodayTasks(tasks, now);
  // With nothing due today the tabs are hidden, so a leftover To Do / Completed
  // choice must not keep filtering (it would hide Upcoming with no visible reason).
  if (todayTasks.length === 0 && filter !== "all") setFilter("all");
  const todoCount = filterTodayTasks(todayTasks, "todo").length;
  const filterOptions: { value: TodayFilter; label: string }[] = [
    { value: "all", label: `All (${todayTasks.length})` },
    { value: "todo", label: `To Do (${todoCount})` },
    { value: "completed", label: `Completed (${todayTasks.length - todoCount})` },
  ];
  const titleBlock = <ScreenHeader title={getGreeting(now)} subtitle={formatTodayHeading(now)} />;

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-bg px-4 dark:bg-bg-dark">
      {loadError || projectsError ? (
        <View className="pt-4">
          {titleBlock}
          <LoadErrorMessage />
        </View>
      ) : isLoaded && projectsLoaded ? (
        <TaskList
          tasks={filterTodayTasks(todayTasks, filter)}
          projects={projects}
          now={now}
          onToggle={toggleTask}
          onPressTask={openTask}
          header={
            <View className="pt-4">
              {titleBlock}
              <View className="mt-4">
                <TodaySummary {...summarizeToday(tasks, now)} />
              </View>
              {todayTasks.length > 0 ? (
                <View className="mb-1 mt-6">
                  <SegmentedControl
                    options={filterOptions}
                    value={filter}
                    onChange={setFilter}
                    accessibilityLabel="Today's tasks"
                    testID="today-filter"
                  />
                </View>
              ) : null}
            </View>
          }
          emptyState={
            todayTasks.length === 0 ? (
              <EmptyState
                title="Nothing due today."
                message="Tasks due today, and any that are overdue, show up here."
                actionLabel="Add Task"
                onAction={() => guarded(() => router.push("/quick-add"))}
              />
            ) : filter === "todo" ? (
              // A finished task from an earlier day leaves Today (§11), so the copy only promises today's.
              <EmptyState title="All done for today." message="Finished tasks due today are under Completed." />
            ) : (
              <EmptyState title="Nothing completed yet today." message="Tasks due today show up here once you finish them." />
            )
          }
          // Upcoming lists open tasks, so it has no place on Completed (§6.3).
          footer={
            filter === "completed" ? undefined : (
              <UpcomingList tasks={selectUpcomingTasks(tasks, now)} projects={projects} now={now} onPressTask={openTask} />
            )
          }
        />
      ) : (
        <View className="pt-4">
          {titleBlock}
          <TaskListSkeleton rows={3} />
        </View>
      )}
    </SafeAreaView>
  );
}
