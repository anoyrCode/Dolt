import { useState, type ReactElement, type ReactNode } from "react";
import Animated, { FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";
import type { Project } from "../../types/project";
import type { Task } from "../../types/task";
import { TaskItem } from "./TaskItem";

const ROW_ENTER = FadeIn.duration(200);
const ROW_EXIT = FadeOut.duration(150);
const ROW_MOVE = LinearTransition.duration(200);

interface TaskListProps {
  tasks: Task[];
  projects: Project[];
  onToggle: (id: string) => void;
  onPressTask: (id: string) => void;
  emptyState: ReactNode;
  now?: Date;
  footer?: ReactElement;
  // Scrolls with the rows, e.g. Today's title, cards and tabs (visual refresh §6.4).
  header?: ReactElement;
  // The task open in the wide-tablet editor pane, highlighted in the list (§12).
  selectedId?: string | null;
}

export function TaskList({
  tasks,
  projects,
  onToggle,
  onPressTask,
  emptyState,
  now,
  footer,
  header,
  selectedId,
}: TaskListProps) {
  const projectsById = new Map(projects.map((project) => [project.id, project]));
  // Only tasks created after the list appeared fade in. Rows there from the
  // start, reached by scrolling, or shown again by a filter change appear
  // without animation (§15).
  const [shownAt] = useState(() => Date.now());

  return (
    <Animated.FlatList
      data={tasks}
      keyExtractor={(task) => task.id}
      renderItem={({ item }) => (
        <Animated.View
          entering={Date.parse(item.createdAt) > shownAt ? ROW_ENTER : undefined}
          exiting={ROW_EXIT}
          testID={`task-row-${item.id}`}
        >
          <TaskItem
            task={item}
            project={projectsById.get(item.projectId)}
            onToggle={onToggle}
            onPress={onPressTask}
            now={now}
            selected={item.id === selectedId}
          />
        </Animated.View>
      )}
      // The rows around an added or removed one slide into place (§15).
      itemLayoutAnimation={ROW_MOVE}
      // The empty state stays inside the list so a tall footer (Today's Upcoming block) can still scroll.
      ListEmptyComponent={<>{emptyState}</>}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      // After a search, the first tap on a row should act on it instead of only closing the keyboard.
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      testID="task-list"
    />
  );
}
