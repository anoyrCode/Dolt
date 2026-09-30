import { useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ModalHeader } from "../../src/components/layout/ModalHeader";
import { TaskForm } from "../../src/components/tasks/TaskForm";
import { ConfirmDialog } from "../../src/components/ui/ConfirmDialog";
import { LoadErrorMessage } from "../../src/components/ui/LoadErrorMessage";
import { FormSkeleton } from "../../src/components/ui/Skeleton";
import { Text } from "../../src/components/ui/Text";
import { Touchable } from "../../src/components/ui/Touchable";
import { useProjects } from "../../src/hooks/useProjects";
import { useTaskActions } from "../../src/hooks/useTaskActions";
import { useTasks } from "../../src/hooks/useTasks";

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { tasks, isLoaded: tasksLoaded, loadError: tasksError } = useTasks();
  const { saveTask, removeTask } = useTaskActions();
  const { projects, isLoaded: projectsLoaded, loadError: projectsError } = useProjects();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  // Hides the body once a delete is confirmed, so the closing modal doesn't
  // flash the not-found state while it animates away.
  const [closing, setClosing] = useState(false);
  const loadError = tasksError ?? projectsError;
  const task = tasks.find((candidate) => candidate.id === id);

  function renderBody() {
    if (closing) return null;
    if (loadError) return <LoadErrorMessage />;
    if (!tasksLoaded || !projectsLoaded) return <FormSkeleton />;
    if (!task) {
      return (
        <View className="items-center px-6 py-12">
          <Text className="text-base text-text-primary dark:text-text-primary-dark">This task no longer exists.</Text>
          <Touchable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            className="mt-4 min-h-11 justify-center rounded-lg border border-border px-4 dark:border-border-dark"
            testID="not-found-back"
          >
            <Text className="font-medium text-text-primary dark:text-text-primary-dark">Go back</Text>
          </Touchable>
        </View>
      );
    }
    return (
      <TaskForm
        key={task.id}
        projects={projects}
        initialValues={{
          title: task.title,
          description: task.description,
          dueDate: task.dueDate,
          dueTime: task.dueTime,
          priority: task.priority,
          projectId: task.projectId,
        }}
        submitLabel="Save"
        onSubmit={(values) => {
          saveTask(task.id, values);
          router.back();
        }}
        footer={
          <Touchable
            accessibilityRole="button"
            accessibilityLabel="Delete task"
            onPress={() => setConfirmingDelete(true)}
            className="min-h-11 items-center justify-center rounded-lg border border-red-600 dark:border-red-400"
            testID="task-delete"
          >
            <Text className="text-base font-medium text-red-600 dark:text-red-400">Delete Task</Text>
          </Touchable>
        }
      />
    );
  }

  return (
    <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-bg dark:bg-bg-dark">
      <ModalHeader title="Edit Task" onClose={() => router.back()} />
      {renderBody()}
      <ConfirmDialog
        visible={confirmingDelete}
        title="Delete this task?"
        message="This action cannot be undone."
        confirmLabel="Delete"
        destructive
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={() => {
          if (!task) return;
          setConfirmingDelete(false);
          setClosing(true);
          removeTask(task.id);
          router.back();
        }}
      />
    </SafeAreaView>
  );
}
