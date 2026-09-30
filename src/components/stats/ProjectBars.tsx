import { View } from "react-native";
import { countLabel } from "../../utils/contributionHelpers";
import type { ProjectCount } from "../../utils/statsHelpers";
import { ProjectIcon } from "../projects/ProjectIcon";
import { Text } from "../ui/Text";

export function ProjectBars({ rows, testID = "project-bars" }: { rows: ProjectCount[]; testID?: string }) {
  const max = Math.max(1, ...rows.map((row) => row.count));
  return (
    <View className="gap-3" testID={testID}>
      {rows.map(({ project, count }) => (
        <View
          key={project.id}
          accessible
          accessibilityLabel={`${project.name}, ${countLabel(count)}`}
          className="flex-row items-center gap-3"
          testID={`${testID}-${project.id}`}
        >
          <ProjectIcon icon={project.icon} color={project.color} />
          <Text numberOfLines={1} className="w-20 text-sm text-text-primary dark:text-text-primary-dark">
            {project.name}
          </Text>
          <View className="h-2 flex-1 rounded-sm bg-border dark:bg-border-dark">
            <View
              className="h-2 rounded-sm"
              style={{ width: `${(count / max) * 100}%`, backgroundColor: project.color }}
              testID={`${testID}-${project.id}-fill`}
            />
          </View>
          <Text className="w-6 text-right text-sm text-text-secondary dark:text-text-secondary-dark">{count}</Text>
        </View>
      ))}
    </View>
  );
}
