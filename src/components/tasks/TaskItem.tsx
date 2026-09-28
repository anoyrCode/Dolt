import { Pressable, Text, View } from "react-native";
import type { Project } from "../../types/project";
import type { Task } from "../../types/task";
import { priorityColors } from "../../theme/colors";
import { getDueLabel, toTimeKey } from "../../utils/dateHelpers";
import { getPriorityLabel } from "../../utils/priorityHelpers";
import { Badge } from "../ui/Badge";
import { Checkbox } from "../ui/Checkbox";

interface TaskItemProps {
  task: Task;
  project?: Project;
  onToggle: (id: string) => void;
  onPress: (id: string) => void;
}

export function TaskItem({ task, project, onToggle, onPress }: TaskItemProps) {
  const dueLabel = getDueLabel(task.dueDate, task.dueTime);
  const overdue = !task.completed && dueLabel === "Overdue";
  const dueText = dueLabel ? `${dueLabel}${task.dueTime ? ` · ${task.dueTime}` : ""}` : null;

  return (
    <View
      className={`flex-row items-start gap-3 border-b border-border py-3 dark:border-border-dark ${
        task.completed ? "opacity-60" : ""
      }`}
      testID={`task-item-${task.id}`}
    >
      <View className="pt-1">
        <Checkbox
          checked={task.completed}
          onChange={() => onToggle(task.id)}
          accessibilityLabel={`Mark "${task.title}" as ${task.completed ? "not done" : "done"}`}
          testID={`task-checkbox-${task.id}`}
        />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Edit "${task.title}"`}
        onPress={() => onPress(task.id)}
        className="min-h-11 flex-1"
        testID={`task-open-${task.id}`}
      >
        <Text
          numberOfLines={2}
          className={
            task.completed
              ? "text-base text-text-secondary line-through dark:text-text-secondary-dark"
              : "text-base text-text-primary dark:text-text-primary-dark"
          }
        >
          {task.title}
        </Text>
        <View className="mt-1 flex-row flex-wrap items-center gap-x-3 gap-y-1">
          {project ? <Badge label={project.name} color={project.color} /> : null}
          {task.completed ? (
            <Text className="text-xs text-text-secondary dark:text-text-secondary-dark">
              {task.completedAt ? `Completed · ${toTimeKey(new Date(task.completedAt))}` : "Completed"}
            </Text>
          ) : (
            <>
              <Badge label={getPriorityLabel(task.priority)} color={priorityColors[task.priority]} />
              {dueText ? (
                <Text
                  className={
                    overdue
                      ? "text-xs font-medium text-red-600 dark:text-red-400"
                      : "text-xs text-text-secondary dark:text-text-secondary-dark"
                  }
                >
                  {dueText}
                </Text>
              ) : null}
            </>
          )}
        </View>
      </Pressable>
    </View>
  );
}
