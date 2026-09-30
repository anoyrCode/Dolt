import { useEffect, useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { TaskFilterBar } from "../../src/components/tasks/TaskFilterBar";
import { TaskList } from "../../src/components/tasks/TaskList";
import { EmptyState } from "../../src/components/ui/EmptyState";
import { LoadErrorMessage } from "../../src/components/ui/LoadErrorMessage";
import { SearchBar } from "../../src/components/ui/SearchBar";
import { SegmentedControl } from "../../src/components/ui/SegmentedControl";
import { TaskListSkeleton } from "../../src/components/ui/Skeleton";
import { Text } from "../../src/components/ui/Text";
import { useNow } from "../../src/hooks/useNow";
import { useGuardedNavigation, useOpenTask } from "../../src/hooks/useOpenTask";
import { useProjects } from "../../src/hooks/useProjects";
import { useTaskActions } from "../../src/hooks/useTaskActions";
import { useTasks } from "../../src/hooks/useTasks";
import {
  DEFAULT_TASK_QUERY,
  applyTaskQuery,
  clearAllFilters,
  pruneMissingProjects,
  type StatusFilter,
  type TaskQuery,
} from "../../src/utils/taskQuery";

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "overdue", label: "Overdue" },
];

export default function TasksScreen() {
  const router = useRouter();
  const openTask = useOpenTask();
  const guarded = useGuardedNavigation();
  const { tasks, isLoaded, loadError } = useTasks();
  const { toggleTask } = useTaskActions();
  const { projects, isLoaded: projectsLoaded, loadError: projectsError } = useProjects();
  const now = useNow();
  // Kept while switching tabs (tab screens stay mounted); reset on restart (§5).
  const [query, setQuery] = useState<TaskQuery>(DEFAULT_TASK_QUERY);
  // Set by the tablet sidebar's project list; `at` changes on every tap, so
  // tapping the same project again re-applies it (§12).
  const { project: projectParam, at } = useLocalSearchParams<{ project?: string; at?: string }>();
  useEffect(() => {
    if (!projectParam) return;
    setQuery((current) => ({ ...clearAllFilters(current), projectIds: [projectParam] }));
  }, [projectParam, at]);
  // A chosen project that has since been deleted no longer filters anything (§3.7).
  const effectiveQuery = projectsLoaded ? pruneMissingProjects(query, projects) : query;
  const visibleTasks = applyTaskQuery(tasks, projects, effectiveQuery, now);

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-bg px-4 pt-4 dark:bg-bg-dark">
      <Text accessibilityRole="header" className="text-2xl font-semibold text-text-primary dark:text-text-primary-dark">
        Tasks
      </Text>
      <View className="mt-3 gap-3">
        <SearchBar value={effectiveQuery.search} onChangeText={(search) => setQuery((current) => ({ ...current, search }))} />
        <SegmentedControl
          options={STATUS_OPTIONS}
          value={effectiveQuery.status}
          onChange={(status) => setQuery((current) => ({ ...current, status }))}
          accessibilityLabel="Task status"
          testID="status"
        />
      </View>
      <TaskFilterBar query={effectiveQuery} projects={projects} onChange={setQuery} />
      <View className="flex-1">
        {loadError || projectsError ? (
          <LoadErrorMessage />
        ) : isLoaded && projectsLoaded ? (
          <TaskList
            tasks={visibleTasks}
            projects={projects}
            now={now}
            onToggle={toggleTask}
            onPressTask={openTask}
            emptyState={
              tasks.length === 0 ? (
                <EmptyState
                  title="No tasks yet."
                  message="Create your first task to get started."
                  actionLabel="Add Task"
                  onAction={() => guarded(() => router.push("/quick-add"))}
                />
              ) : (
                <EmptyState
                  title="No tasks match."
                  message="Try a different search or filter."
                  actionLabel="Clear filters"
                  onAction={() => setQuery((current) => clearAllFilters(current))}
                />
              )
            }
          />
        ) : (
          <TaskListSkeleton />
        )}
      </View>
    </SafeAreaView>
  );
}
