import { View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { TaskList } from "../../src/components/tasks/TaskList";
import { UpcomingList } from "../../src/components/tasks/UpcomingList";
import { EmptyState } from "../../src/components/ui/EmptyState";
import { LoadErrorMessage } from "../../src/components/ui/LoadErrorMessage";
import { TaskListSkeleton } from "../../src/components/ui/Skeleton";
import { Text } from "../../src/components/ui/Text";
import { useProjects } from "../../src/hooks/useProjects";
import { useTaskActions } from "../../src/hooks/useTaskActions";
import { useNow } from "../../src/hooks/useNow";
import { useGuardedNavigation, useOpenTask } from "../../src/hooks/useOpenTask";
import { useTasks } from "../../src/hooks/useTasks";
import { formatTodayHeading } from "../../src/utils/dateHelpers";
import { getGreeting, selectTodayTasks, selectUpcomingTasks, summarizeToday } from "../../src/utils/taskSelectors";

export default function TodayScreen() {
  const router = useRouter();
  const openTask = useOpenTask();
  const guarded = useGuardedNavigation();
  const { tasks, isLoaded, loadError } = useTasks();
  const { toggleTask } = useTaskActions();
  const { projects, isLoaded: projectsLoaded, loadError: projectsError } = useProjects();
  const now = useNow();
  const { dueToday, completedToday } = summarizeToday(tasks, now);

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-bg px-4 pt-4 dark:bg-bg-dark">
      <Text accessibilityRole="header" className="text-2xl font-semibold text-text-primary dark:text-text-primary-dark">
        {getGreeting(now)}
      </Text>
      <Text className="mt-1 text-base text-text-secondary dark:text-text-secondary-dark">{formatTodayHeading(now)}</Text>
      {loadError || projectsError ? (
        <LoadErrorMessage />
      ) : isLoaded && projectsLoaded ? (
        <>
          <Text className="mt-4 text-sm text-text-secondary dark:text-text-secondary-dark">
            {`${dueToday} ${dueToday === 1 ? "task" : "tasks"} today · ${completedToday} completed`}
          </Text>
          <Text className="mt-6 text-xs font-medium uppercase tracking-wide text-text-secondary dark:text-text-secondary-dark">
            Today
          </Text>
          <View className="mt-1 flex-1">
            <TaskList
              tasks={selectTodayTasks(tasks, now)}
              projects={projects}
              now={now}
              onToggle={toggleTask}
              onPressTask={openTask}
              emptyState={
                <EmptyState
                  title="Nothing due today."
                  message="Tasks due today, and any that are overdue, show up here."
                  actionLabel="Add Task"
                  onAction={() => guarded(() => router.push("/quick-add"))}
                />
              }
              footer={
                <UpcomingList
                  tasks={selectUpcomingTasks(tasks, now)}
                  projects={projects}
                  now={now}
                  onPressTask={openTask}
                />
              }
            />
          </View>
        </>
      ) : (
        <TaskListSkeleton rows={3} />
      )}
    </SafeAreaView>
  );
}
