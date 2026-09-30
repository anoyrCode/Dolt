import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useColorScheme } from "nativewind";
import { Plus } from "lucide-react-native";
import { ProjectIcon } from "../../src/components/projects/ProjectIcon";
import { LoadErrorMessage } from "../../src/components/ui/LoadErrorMessage";
import { SegmentedControl } from "../../src/components/ui/SegmentedControl";
import { RowsSkeleton } from "../../src/components/ui/Skeleton";
import { Text } from "../../src/components/ui/Text";
import { Touchable } from "../../src/components/ui/Touchable";
import { useAppTheme, type ThemeOverride } from "../../src/hooks/useAppTheme";
import { useGuardedNavigation } from "../../src/hooks/useOpenTask";
import { useProjects } from "../../src/hooks/useProjects";
import { useTasks } from "../../src/hooks/useTasks";
import { colors } from "../../src/theme/colors";
import { countOpenTasksByProject } from "../../src/utils/projectRules";

const THEME_OPTIONS: { value: ThemeOverride; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

function SectionHeader({ children }: { children: ReactNode }) {
  return (
    <Text
      accessibilityRole="header"
      className="mb-2 mt-6 text-xs font-medium uppercase tracking-wide text-text-secondary dark:text-text-secondary-dark"
    >
      {children}
    </Text>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const guarded = useGuardedNavigation();
  const { override, setOverride } = useAppTheme();
  const { projects, isLoaded, loadError } = useProjects();
  const { tasks, isLoaded: tasksLoaded, loadError: tasksError } = useTasks();
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  const openCounts = countOpenTasksByProject(tasks);

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-bg px-4 pt-4 dark:bg-bg-dark">
      <Text accessibilityRole="header" className="text-2xl font-semibold text-text-primary dark:text-text-primary-dark">
        Settings
      </Text>
      <ScrollView contentContainerClassName="pb-8">
        <SectionHeader>Appearance</SectionHeader>
        <SegmentedControl
          options={THEME_OPTIONS}
          value={override}
          // The choice already applies on screen; a failed save only means it won't survive a restart.
          onChange={(value) => {
            setOverride(value).catch(() => {});
          }}
          accessibilityLabel="Theme"
          testID="theme"
        />

        <SectionHeader>Projects</SectionHeader>
        {loadError || tasksError ? (
          <LoadErrorMessage />
        ) : isLoaded && tasksLoaded ? (
          <>
            <View className="rounded-lg border border-border bg-surface dark:border-border-dark dark:bg-surface-dark">
              {projects.map((project, index) => {
                const open = openCounts.get(project.id) ?? 0;
                const countText = `${open} ${open === 1 ? "task" : "tasks"}`;
                return (
                  <Touchable
                    key={project.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${project.name}, ${countText}`}
                    accessibilityHint="Edits this project"
                    onPress={() => guarded(() => router.push(`/project/${project.id}`))}
                    className={`min-h-11 flex-row items-center gap-3 px-4 py-3 ${
                      index > 0 ? "border-t border-border dark:border-border-dark" : ""
                    }`}
                    testID={`project-row-${project.id}`}
                  >
                    <ProjectIcon icon={project.icon} color={project.color} size={18} />
                    <Text numberOfLines={1} className="flex-1 text-base text-text-primary dark:text-text-primary-dark">
                      {project.name}
                    </Text>
                    <Text className="text-sm text-text-secondary dark:text-text-secondary-dark">{countText}</Text>
                  </Touchable>
                );
              })}
            </View>
            <Touchable
              accessibilityRole="button"
              accessibilityLabel="New project"
              onPress={() => guarded(() => router.push("/project/new"))}
              className="mt-3 min-h-11 flex-row items-center justify-center gap-2 rounded-lg border border-border dark:border-border-dark"
              testID="new-project"
            >
              <Plus size={16} color={palette.accent} />
              <Text className="text-base font-medium text-accent dark:text-accent-dark">New project</Text>
            </Touchable>
          </>
        ) : (
          <RowsSkeleton />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
