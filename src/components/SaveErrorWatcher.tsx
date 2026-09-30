import { useEffect } from "react";
import { useProjects } from "../hooks/useProjects";
import { useTasks } from "../hooks/useTasks";
import { useToast } from "../hooks/useToast";

// Turns a store's failed saves into a sticky "Try again" toast (§30). Each new
// failure shows it again; a successful save takes it away.
export function SaveErrorWatcher() {
  const { failedSaves: failedTaskSaves, retrySave: retryTasks } = useTasks();
  const { failedSaves: failedProjectSaves, retrySave: retryProjects } = useProjects();
  const { showToast, hideToast } = useToast();

  useEffect(() => {
    if (failedTaskSaves === 0) return;
    const id = showToast({
      message: "Couldn't save your tasks.",
      kind: "error",
      sticky: true,
      action: { label: "Try again", onPress: retryTasks },
    });
    return () => hideToast(id);
  }, [failedTaskSaves, retryTasks, showToast, hideToast]);

  useEffect(() => {
    if (failedProjectSaves === 0) return;
    const id = showToast({
      message: "Couldn't save your projects.",
      kind: "error",
      sticky: true,
      action: { label: "Try again", onPress: retryProjects },
    });
    return () => hideToast(id);
  }, [failedProjectSaves, retryProjects, showToast, hideToast]);

  return null;
}
