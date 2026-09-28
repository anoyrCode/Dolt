import { useContext } from "react";
import { ProjectsContext, type ProjectsContextValue } from "../context/ProjectsContext";

export function useProjects(): ProjectsContextValue {
  const ctx = useContext(ProjectsContext);
  if (!ctx) {
    throw new Error("useProjects must be used within a ProjectsProvider");
  }
  return ctx;
}
