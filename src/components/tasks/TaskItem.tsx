import { View } from "react-native";
import type { Project } from "../../types/project";
import type { Task } from "../../types/task";
import { priorityColors } from "../../theme/colors";
import { getProjectIcon } from "../../theme/projectCatalog";
import { completionDate } from "../../utils/contributionHelpers";
import { formatMonthDay, getDueLabel, toDateKey, toTimeKey } from "../../utils/dateHelpers";
import { getPriorityLabel } from "../../utils/priorityHelpers";
import { Badge } from "../ui/Badge";
import { Checkbox } from "../ui/Checkbox";
import { Text } from "../ui/Text";
import { Touchable } from "../ui/Touchable";

interface TaskItemProps {
  task: Task;
  project?: Project;
  onToggle: (id: string) => void;
  onPress: (id: string) => void;
  now?: Date;
  // Open in the wide-tablet editor pane (§12).
  selected?: boolean;
}

export function TaskItem({ task, project, onToggle, onPress, now, selected = false }: TaskItemProps) {
  const dueLabel = getDueLabel(task.dueDate, task.dueTime, now);
  const overdue = !task.completed && dueLabel === "Overdue";
  const dueText = dueLabel ? `${dueLabel}${task.dueTime ? ` · ${task.dueTime}` : ""}` : null;
  const doneAt = completionDate(task);
  // Same day: the time. An earlier day: its date, so old tasks don't look finished today (§32).
  const completedText = doneAt
    ? `Completed · ${
        toDateKey(doneAt) === toDateKey(now ?? new Date()) ? toTimeKey(doneAt) : formatMonthDay(toDateKey(doneAt))
      }`
    : "Completed";
  const priorityLabel = getPriorityLabel(task.priority);

  // The row's label replaces its children for screen readers, so it has to
  // carry everything the metadata line shows.
  const spokenDetails = task.completed
    ? [task.title, project?.name, completedText]
    : [task.title, project?.name, `${priorityLabel} priority`, dueText];
  const accessibilityLabel = spokenDetails.filter(Boolean).join(", ");

  return (
    <View
      className={`flex-row items-start gap-3 border-b border-border py-3 dark:border-border-dark ${
        selected ? "bg-accent-soft dark:bg-accent-soft-dark" : ""
      }`}
      testID={`task-item-${task.id}`}
    >
      <View className="-ml-2.5 -mt-2.5">
        <Checkbox
          checked={task.completed}
          onChange={() => onToggle(task.id)}
          accessibilityLabel={`Mark "${task.title}" as ${task.completed ? "not done" : "done"}`}
          testID={`task-checkbox-${task.id}`}
        />
      </View>
      <Touchable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint="Opens the editor"
        accessibilityState={{ selected }}
        onPress={() => onPress(task.id)}
        className="min-h-11 flex-1"
        testID={`task-open-${task.id}`}
      >
        <Text
          numberOfLines={2}
          className={
            task.completed
              ? "text-base text-text-secondary line-through dark:text-text-secondary-dark"
              : "text-base font-medium text-text-primary dark:text-text-primary-dark"
          }
        >
          {task.title}
        </Text>
        <View className="mt-1 flex-row flex-wrap items-center gap-x-3 gap-y-1">
          {project ? (
            <Badge
              label={project.name}
              color={project.color}
              icon={getProjectIcon(project.icon)}
              testID={`task-project-${task.id}`}
            />
          ) : null}
          {task.completed ? (
            <Text className="text-[13px] text-text-secondary dark:text-text-secondary-dark">{completedText}</Text>
          ) : (
            <>
              <Badge label={priorityLabel} color={priorityColors[task.priority]} />
              {dueText ? (
                <Text
                  className={
                    overdue
                      ? "text-[13px] font-medium text-red-600 dark:text-red-400"
                      : "text-[13px] text-text-secondary dark:text-text-secondary-dark"
                  }
                >
                  {dueText}
                </Text>
              ) : null}
            </>
          )}
        </View>
      </Touchable>
    </View>
  );
}
