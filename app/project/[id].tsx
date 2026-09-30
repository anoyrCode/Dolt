import { useState } from "react";
import { ScrollView, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ModalHeader } from "../../src/components/layout/ModalHeader";
import { ProjectForm } from "../../src/components/projects/ProjectForm";
import { ConfirmDialog } from "../../src/components/ui/ConfirmDialog";
import { LoadErrorMessage } from "../../src/components/ui/LoadErrorMessage";
import { OptionList } from "../../src/components/ui/OptionList";
import { FormSkeleton } from "../../src/components/ui/Skeleton";
import { Text } from "../../src/components/ui/Text";
import { Touchable } from "../../src/components/ui/Touchable";
import { useProjectActions } from "../../src/hooks/useProjectActions";
import { useProjects } from "../../src/hooks/useProjects";
import { useTasks } from "../../src/hooks/useTasks";
import { getProjectIcon } from "../../src/theme/projectCatalog";

export default function EditProjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { projects, isLoaded: projectsLoaded, loadError: projectsError } = useProjects();
  const { tasks, isLoaded: tasksLoaded, loadError: tasksError } = useTasks();
  const { saveProject, removeProject } = useProjectActions();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [chosenTargetId, setChosenTargetId] = useState<string | null>(null);
  // Hides the body once a delete is confirmed, so the closing modal doesn't
  // flash "Project not found" while it animates away.
  const [closing, setClosing] = useState(false);
  const loadError = projectsError ?? tasksError;
  const project = projects.find((candidate) => candidate.id === id);
  const otherProjects = projects.filter((candidate) => candidate.id !== id);
  const taskCount = tasks.filter((task) => task.projectId === id).length;
  const targetId = chosenTargetId ?? otherProjects[0]?.id;

  function confirmDelete() {
    if (!project) return;
    setConfirmingDelete(false);
    setClosing(true);
    removeProject(project.id, taskCount > 0 ? targetId : undefined);
    router.back();
  }

  function renderBody() {
    if (closing) return null;
    if (loadError) return <LoadErrorMessage />;
    if (!projectsLoaded || !tasksLoaded) return <FormSkeleton />;
    if (!project) {
      return (
        <View className="items-center px-6 py-12">
          <Text className="text-base text-text-primary dark:text-text-primary-dark">Project not found</Text>
          <Touchable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            className="mt-4 min-h-11 justify-center rounded-lg border border-border px-4 dark:border-border-dark"
            testID="not-found-back"
          >
            <Text className="font-medium text-text-primary dark:text-text-primary-dark">Go back</Text>
          </Touchable>
        </View>
      );
    }
    return (
      <ProjectForm
        key={project.id}
        projects={projects}
        initialValues={{ name: project.name, icon: project.icon, color: project.color }}
        editingId={project.id}
        submitLabel="Save"
        onSubmit={(values) => {
          saveProject(project.id, values);
          router.back();
        }}
        footer={
          otherProjects.length === 0 ? (
            <Text
              className="text-center text-sm text-text-secondary dark:text-text-secondary-dark"
              testID="project-delete-blocked"
            >
              You need at least one project.
            </Text>
          ) : (
            <Touchable
              accessibilityRole="button"
              accessibilityLabel="Delete project"
              onPress={() => setConfirmingDelete(true)}
              className="min-h-11 items-center justify-center rounded-lg border border-red-600 dark:border-red-400"
              testID="project-delete"
            >
              <Text className="text-base font-medium text-red-600 dark:text-red-400">Delete Project</Text>
            </Touchable>
          )
        }
      />
    );
  }

  return (
    <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-bg dark:bg-bg-dark">
      <ModalHeader title="Edit Project" onClose={() => router.back()} />
      {renderBody()}
      <ConfirmDialog
        visible={confirmingDelete && project !== undefined}
        title={project ? `Delete "${project.name}"?` : ""}
        message={
          taskCount > 0 ? `Its ${taskCount} ${taskCount === 1 ? "task" : "tasks"} will move to:` : "This can't be undone."
        }
        confirmLabel={taskCount > 0 ? "Delete & move" : "Delete"}
        destructive
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={confirmDelete}
      >
        {taskCount > 0 ? (
          <ScrollView className="max-h-60">
            <OptionList
              mode="single"
              options={otherProjects.map((candidate) => ({
                value: candidate.id,
                label: candidate.name,
                color: candidate.color,
                icon: getProjectIcon(candidate.icon),
              }))}
              selected={targetId ? [targetId] : []}
              onSelect={setChosenTargetId}
              testID="move-target"
            />
          </ScrollView>
        ) : null}
      </ConfirmDialog>
    </SafeAreaView>
  );
}
