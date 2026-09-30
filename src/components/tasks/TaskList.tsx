import type { ReactElement, ReactNode } from "react";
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
  now?: Date;
  footer?: ReactElement;
  // The task open in the wide-tablet editor pane, highlighted in the list (§12).
  selectedId?: string | null;
}

export function TaskList({ tasks, projects, onToggle, onPressTask, emptyState, now, footer, selectedId }: TaskListProps) {
  const projectsById = new Map(projects.map((project) => [project.id, project]));

  return (
    <FlatList
      data={tasks}
      keyExtractor={(task) => task.id}
      renderItem={({ item }) => (
        <TaskItem
          task={item}
          project={projectsById.get(item.projectId)}
          onToggle={onToggle}
          onPress={onPressTask}
          now={now}
          selected={item.id === selectedId}
        />
      )}
      // The empty state stays inside the list so a tall footer (Today's Upcoming block) can still scroll.
      ListEmptyComponent={<>{emptyState}</>}
      ListFooterComponent={footer}
      // After a search, the first tap on a row should act on it instead of only closing the keyboard.
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      testID="task-list"
    />
  );
}
