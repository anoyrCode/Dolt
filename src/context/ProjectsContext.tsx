import { createContext, useEffect, useState, type ReactNode } from "react";
import type { Project } from "../types/project";
import { getAllProjects } from "../storage/projectStorage";

export interface ProjectsContextValue {
  projects: Project[];
  isLoaded: boolean;
  loadError: Error | null;
}

export const ProjectsContext = createContext<ProjectsContextValue | null>(null);

export function ProjectsProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState<Error | null>(null);

  useEffect(() => {
    let cancelled = false;
    getAllProjects()
      .then((loaded) => {
        if (cancelled) return;
        setProjects(loaded);
        setIsLoaded(true);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setLoadError(error instanceof Error ? error : new Error(String(error)));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <ProjectsContext.Provider value={{ projects, isLoaded, loadError }}>
      {children}
    </ProjectsContext.Provider>
  );
}
