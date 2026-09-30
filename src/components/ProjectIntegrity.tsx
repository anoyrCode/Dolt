import { useEffect } from "react";
import { useProjects } from "../hooks/useProjects";
import { useTasks } from "../hooks/useTasks";

// Moves tasks whose project no longer exists (a save that failed mid-delete,
// §34) to the first project — except right after a corrupt project list was
// replaced by the defaults, when the tasks keep their link to the projects in
// the backup.
export function ProjectIntegrity() {
  const { projects, isLoaded: projectsLoaded, loadError: projectsError, recoveredFromCorruption } = useProjects();
  const { tasks, isLoaded: tasksLoaded, loadError: tasksError, moveTasksToProject } = useTasks();

  useEffect(() => {
    if (!projectsLoaded || !tasksLoaded || projectsError || tasksError) return;
    if (recoveredFromCorruption || projects.length === 0) return;
    const known = new Set(projects.map((project) => project.id));
    const missing = new Set(tasks.filter((task) => !known.has(task.projectId)).map((task) => task.projectId));
    for (const projectId of missing) moveTasksToProject(projectId, projects[0].id);
  }, [projectsLoaded, tasksLoaded, projectsError, tasksError, recoveredFromCorruption, projects, tasks, moveTasksToProject]);

  return null;
}
