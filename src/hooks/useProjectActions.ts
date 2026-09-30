import { useMemo } from "react";
import type { NewProjectInput, ProjectChanges } from "../context/ProjectsContext";
import type { Project } from "../types/project";
import { useProjects } from "./useProjects";
import { useTasks } from "./useTasks";
import { useToast } from "./useToast";

export interface ProjectActions {
  createProject: (input: NewProjectInput) => Project;
  saveProject: (id: string, changes: ProjectChanges) => void;
  removeProject: (id: string, moveTasksTo?: string) => void;
}

// The store's project actions plus their confirmation toasts (§31).
export function useProjectActions(): ProjectActions {
  const { addProject, updateProject, deleteProject } = useProjects();
  const { moveTasksToProject } = useTasks();
  const { showToast } = useToast();
  return useMemo(
    () => ({
      createProject: (input) => {
        const project = addProject(input);
        showToast({ message: "Project created" });
        return project;
      },
      saveProject: (id, changes) => {
        updateProject(id, changes);
        showToast({ message: "Project updated" });
      },
      removeProject: (id, moveTasksTo) => {
        // Move first, so no task ever points at a project that no longer exists (§3.7).
        if (moveTasksTo) moveTasksToProject(id, moveTasksTo);
        deleteProject(id);
        showToast({ message: "Project deleted" });
      },
    }),
    [addProject, updateProject, deleteProject, moveTasksToProject, showToast]
  );
}
