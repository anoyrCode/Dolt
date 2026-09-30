import { useMemo } from "react";
import type { NewTaskInput, TaskChanges } from "../context/TasksContext";
import type { Task } from "../types/task";
import { useTasks } from "./useTasks";
import { useToast } from "./useToast";

export interface TaskActions {
  createTask: (input: NewTaskInput) => Task;
  saveTask: (id: string, changes: TaskChanges) => void;
  removeTask: (id: string) => void;
  toggleTask: (id: string) => void;
}

// The store's task actions plus their confirmation toasts (§31).
export function useTaskActions(): TaskActions {
  const { tasks, addTask, updateTask, deleteTask, toggleComplete } = useTasks();
  const { showToast } = useToast();
  return useMemo(
    () => ({
      createTask: (input) => {
        const task = addTask(input);
        showToast({ message: "Task created" });
        return task;
      },
      saveTask: (id, changes) => {
        updateTask(id, changes);
        showToast({ message: "Task updated" });
      },
      removeTask: (id) => {
        deleteTask(id);
        showToast({ message: "Task deleted" });
      },
      toggleTask: (id) => {
        const wasOpen = tasks.find((task) => task.id === id)?.completed === false;
        toggleComplete(id);
        // Only finishing a task is confirmed; unticking stays quiet (§31).
        if (wasOpen) showToast({ message: "Task completed" });
      },
    }),
    [tasks, addTask, updateTask, deleteTask, toggleComplete, showToast]
  );
}
