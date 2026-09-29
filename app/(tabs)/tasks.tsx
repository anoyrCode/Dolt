import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { TaskList } from "../../src/components/tasks/TaskList";
import { EmptyState } from "../../src/components/ui/EmptyState";
import { LoadErrorMessage } from "../../src/components/ui/LoadErrorMessage";
import { useProjects } from "../../src/hooks/useProjects";
import { useNow } from "../../src/hooks/useNow";
import { useTasks } from "../../src/hooks/useTasks";

export default function TasksScreen() {
  const router = useRouter();
  const { tasks, isLoaded, loadError, toggleComplete } = useTasks();
  const { projects } = useProjects();
  const now = useNow();

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-bg px-4 pt-4 dark:bg-bg-dark">
      <Text className="text-2xl font-semibold text-text-primary dark:text-text-primary-dark">Tasks</Text>
      <View className="mt-2 flex-1">
        {loadError ? (
          <LoadErrorMessage />
        ) : isLoaded ? (
          <TaskList
            tasks={tasks}
            projects={projects}
            now={now}
            onToggle={toggleComplete}
            onPressTask={(id) => router.push(`/task/${id}`)}
            emptyState={
              <EmptyState
                title="No tasks yet."
                message="Create your first task to get started."
                actionLabel="Add Task"
                onAction={() => router.push("/quick-add")}
              />
            }
          />
        ) : null}
      </View>
    </SafeAreaView>
  );
}
