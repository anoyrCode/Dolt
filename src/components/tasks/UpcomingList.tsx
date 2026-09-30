import { View } from "react-native";
import { useColorScheme } from "nativewind";
import type { Project } from "../../types/project";
import type { Task } from "../../types/task";
import { colors } from "../../theme/colors";
import { formatDayHeading } from "../../utils/dateHelpers";
import { groupByDueDate } from "../../utils/taskSelectors";
import { Text } from "../ui/Text";
import { Touchable } from "../ui/Touchable";

interface UpcomingListProps {
  tasks: Task[];
  projects: Project[];
  now: Date;
  onPressTask: (id: string) => void;
}

export function UpcomingList({ tasks, projects, now, onPressTask }: UpcomingListProps) {
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  if (tasks.length === 0) return null;
  const projectsById = new Map(projects.map((project) => [project.id, project]));

  return (
    <View className="mt-6 pb-6" testID="upcoming">
      <Text
        accessibilityRole="header"
        className="text-xs font-medium uppercase tracking-wide text-text-secondary dark:text-text-secondary-dark"
      >
        Upcoming
      </Text>
      {groupByDueDate(tasks).map((group) => {
        const heading = formatDayHeading(group.dateKey, now);
        return (
          <View key={group.dateKey} className="mt-3">
            <Text className="text-sm font-medium text-text-primary dark:text-text-primary-dark">{heading}</Text>
            {group.tasks.map((task) => {
              const project = projectsById.get(task.projectId);
              const when = task.dueTime ? `${heading} at ${task.dueTime}` : heading;
              return (
                <Touchable
                  key={task.id}
                  accessibilityRole="button"
                  accessibilityLabel={[task.title, when, project?.name].filter(Boolean).join(", ")}
                  accessibilityHint="Opens the editor"
                  onPress={() => onPressTask(task.id)}
                  className="min-h-11 flex-row items-center gap-3"
                  testID={`upcoming-${task.id}`}
                >
                  <Text className="w-12 text-xs text-text-secondary dark:text-text-secondary-dark">
                    {task.dueTime ?? ""}
                  </Text>
                  <View
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: project?.color ?? palette.textSecondary }}
                  />
                  <Text numberOfLines={1} className="flex-1 text-sm text-text-primary dark:text-text-primary-dark">
                    {task.title}
                  </Text>
                </Touchable>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}
