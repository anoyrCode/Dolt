import { useState } from "react";
import { View } from "react-native";
import { useProjects } from "../../hooks/useProjects";
import { useTaskActions } from "../../hooks/useTaskActions";
import { useTasks } from "../../hooks/useTasks";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { LoadErrorMessage } from "../ui/LoadErrorMessage";
import { FormSkeleton } from "../ui/Skeleton";
import { Text } from "../ui/Text";
import { Touchable } from "../ui/Touchable";
import { TaskForm } from "./TaskForm";

interface TaskEditorProps {
  taskId: string;
  // "close": the phone modal closes after saving. "stay": the tablet pane keeps the task open (§12).
  afterSave: "close" | "stay";
  onClose: () => void;
}

// The edit form, its delete button and confirmation — shared by the phone
// modal (app/task/[id].tsx) and the wide-tablet pane on the Tasks tab.
export function TaskEditor({ taskId, afterSave, onClose }: TaskEditorProps) {
  const { tasks, isLoaded: tasksLoaded, loadError: tasksError } = useTasks();
  const { projects, isLoaded: projectsLoaded, loadError: projectsError } = useProjects();
  const { saveTask, removeTask } = useTaskActions();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  // Hides the body once a delete is confirmed, so the closing modal doesn't
  // flash the not-found state while it animates away.
  const [closing, setClosing] = useState(false);
  // Bumped after each save in the pane: a fresh form, since TaskForm submits once per mount.
  const [savedCount, setSavedCount] = useState(0);
  const loadError = tasksError ?? projectsError;
  const task = tasks.find((candidate) => candidate.id === taskId);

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
            onPress={onClose}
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
        key={`${task.id}-${savedCount}`}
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
          if (afterSave === "close") onClose();
          else setSavedCount((count) => count + 1);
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
    <View className="flex-1">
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
          onClose();
        }}
      />
    </View>
  );
}
