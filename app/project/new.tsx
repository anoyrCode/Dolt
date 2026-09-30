import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ModalHeader } from "../../src/components/layout/ModalHeader";
import { ProjectForm } from "../../src/components/projects/ProjectForm";
import { LoadErrorMessage } from "../../src/components/ui/LoadErrorMessage";
import { FormSkeleton } from "../../src/components/ui/Skeleton";
import { useProjectActions } from "../../src/hooks/useProjectActions";
import { useProjects } from "../../src/hooks/useProjects";
import { DEFAULT_PROJECT_ICON } from "../../src/theme/projectCatalog";
import { pickDefaultColor } from "../../src/utils/projectRules";

export default function NewProjectScreen() {
  const router = useRouter();
  const { projects, isLoaded, loadError } = useProjects();
  const { createProject } = useProjectActions();

  return (
    <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-bg dark:bg-bg-dark">
      <ModalHeader title="New Project" onClose={() => router.back()} />
      {loadError ? (
        <LoadErrorMessage />
      ) : isLoaded ? (
        <ProjectForm
          projects={projects}
          initialValues={{ name: "", icon: DEFAULT_PROJECT_ICON, color: pickDefaultColor(projects) }}
          submitLabel="Create Project"
          onSubmit={(values) => {
            createProject(values);
            router.back();
          }}
        />
      ) : (
        <FormSkeleton />
      )}
    </SafeAreaView>
  );
}
