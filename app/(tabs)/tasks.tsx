import { useEffect, useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import Animated, { FadeIn } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { ModalHeader } from "../../src/components/layout/ModalHeader";
import { TaskEditor } from "../../src/components/tasks/TaskEditor";
import { TaskFilterBar } from "../../src/components/tasks/TaskFilterBar";
import { TaskList } from "../../src/components/tasks/TaskList";
import { EmptyState } from "../../src/components/ui/EmptyState";
import { LoadErrorMessage } from "../../src/components/ui/LoadErrorMessage";
import { SearchBar } from "../../src/components/ui/SearchBar";
import { SegmentedControl } from "../../src/components/ui/SegmentedControl";
import { TaskListSkeleton } from "../../src/components/ui/Skeleton";
import { Text } from "../../src/components/ui/Text";
import { useBreakpoint } from "../../src/hooks/useBreakpoint";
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

// The list column's width beside the editor pane on wide tablets (§12).
const LIST_PANE_WIDTH = 380;

export default function TasksScreen() {
  const router = useRouter();
  const openTask = useOpenTask();
  const guarded = useGuardedNavigation();
  const { tasks, isLoaded, loadError } = useTasks();
  const { toggleTask } = useTaskActions();
  const { projects, isLoaded: projectsLoaded, loadError: projectsError } = useProjects();
  const now = useNow();
  const { isTwoPane } = useBreakpoint();
  // Kept while switching tabs (tab screens stay mounted); reset on restart (§5).
  const [query, setQuery] = useState<TaskQuery>(DEFAULT_TASK_QUERY);
  // The task open in the right-hand pane on wide tablets (§12). Kept across a
  // rotation to one pane, so widening again shows the same task.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const {
    project: projectParam,
    task: taskParam,
    at,
  } = useLocalSearchParams<{ project?: string; task?: string; at?: string }>();
  // Set by the tablet sidebar's project list; `at` changes on every tap, so
  // tapping the same project again re-applies it (§12).
  useEffect(() => {
    if (!projectParam) return;
    setQuery((current) => ({ ...clearAllFilters(current), projectIds: [projectParam] }));
  }, [projectParam, at]);
  // A task opened from Today or Upcoming on a wide tablet (§12).
  useEffect(() => {
    if (taskParam) setSelectedId(taskParam);
  }, [taskParam, at]);
  // A chosen project that has since been deleted no longer filters anything (§3.7).
  const effectiveQuery = projectsLoaded ? pruneMissingProjects(query, projects) : query;
  const visibleTasks = applyTaskQuery(tasks, projects, effectiveQuery, now);

  // One tree for both layouts, so crossing the 1000pt line keeps the list (and its scroll) mounted.
  return (
    <SafeAreaView edges={["top"]} className="flex-1 flex-row bg-bg dark:bg-bg-dark">
      <View className="px-4 pt-4" style={isTwoPane ? { width: LIST_PANE_WIDTH } : { flex: 1 }}>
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
              onPressTask={isTwoPane ? setSelectedId : openTask}
              selectedId={isTwoPane ? selectedId : null}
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
      </View>
      {isTwoPane ? (
        <View className="flex-1 border-l border-border dark:border-border-dark" testID="task-pane">
          {selectedId ? (
            <>
              <ModalHeader title="Edit Task" onClose={() => setSelectedId(null)} />
              {/* A quick crossfade when another task is opened (§15). */}
              <Animated.View key={selectedId} entering={FadeIn.duration(150)} style={{ flex: 1 }}>
                <TaskEditor taskId={selectedId} afterSave="stay" onClose={() => setSelectedId(null)} />
              </Animated.View>
            </>
          ) : tasks.length > 0 ? (
            <View className="flex-1 items-center justify-center px-6" testID="task-pane-empty">
              <Text className="text-base text-text-secondary dark:text-text-secondary-dark">
                Select a task to see its details.
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </SafeAreaView>
  );
}
