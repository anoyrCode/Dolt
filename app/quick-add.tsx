import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ModalHeader } from "../src/components/layout/ModalHeader";
import { TaskForm } from "../src/components/tasks/TaskForm";
import { LoadErrorMessage } from "../src/components/ui/LoadErrorMessage";
import { FormSkeleton } from "../src/components/ui/Skeleton";
import { useProjects } from "../src/hooks/useProjects";
import { useTaskActions } from "../src/hooks/useTaskActions";
import { useTasks } from "../src/hooks/useTasks";

export default function QuickAddScreen() {
  const router = useRouter();
  const { isLoaded: tasksLoaded, loadError: tasksError } = useTasks();
  const { createTask } = useTaskActions();
  const { projects, isLoaded: projectsLoaded, loadError: projectsError } = useProjects();
  const loadError = tasksError ?? projectsError;

  return (
    <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-bg dark:bg-bg-dark">
      <ModalHeader title="Add Task" onClose={() => router.back()} />
      {loadError ? (
        <LoadErrorMessage />
      ) : tasksLoaded && projectsLoaded ? (
        <TaskForm
          projects={projects}
          submitLabel="Create Task"
          autoFocusTitle
          onSubmit={(values) => {
            createTask(values);
            router.back();
          }}
        />
      ) : (
        <FormSkeleton />
      )}
    </SafeAreaView>
  );
}
