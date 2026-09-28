import type { ReactNode } from "react";
import { FlatList } from "react-native";
import type { Project } from "../../types/project";
import type { Task } from "../../types/task";
import { TaskItem } from "./TaskItem";

interface TaskListProps {
  tasks: Task[];
  projects: Project[];
  onToggle: (id: string) => void;
  onPressTask: (id: string) => void;
  emptyState: ReactNode;
}

export function TaskList({ tasks, projects, onToggle, onPressTask, emptyState }: TaskListProps) {
  if (tasks.length === 0) return <>{emptyState}</>;
  const projectsById = new Map(projects.map((project) => [project.id, project]));

  return (
    <FlatList
      data={tasks}
      keyExtractor={(task) => task.id}
      renderItem={({ item }) => (
        <TaskItem task={item} project={projectsById.get(item.projectId)} onToggle={onToggle} onPress={onPressTask} />
      )}
    />
  );
}
