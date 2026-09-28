import { createContext, useEffect, useState, type ReactNode } from "react";
import type { Project } from "../types/project";
import { getAllProjects } from "../storage/projectStorage";

export interface ProjectsContextValue {
  projects: Project[];
  isLoaded: boolean;
}

export const ProjectsContext = createContext<ProjectsContextValue | null>(null);

export function ProjectsProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getAllProjects().then((loaded) => {
      if (cancelled) return;
      setProjects(loaded);
      setIsLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <ProjectsContext.Provider value={{ projects, isLoaded }}>{children}</ProjectsContext.Provider>
  );
}
