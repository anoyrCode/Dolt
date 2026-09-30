import { createContext, useCallback, useEffect, useReducer, useRef, useState, type ReactNode } from "react";
import type { Project } from "../types/project";
import { loadProjects, saveAllProjects } from "../storage/projectStorage";

export type NewProjectInput = Pick<Project, "name" | "icon" | "color">;
export type ProjectChanges = Partial<NewProjectInput>;

type Action =
  | { type: "LOAD"; projects: Project[] }
  | { type: "ADD"; project: Project }
  | { type: "UPDATE"; id: string; changes: ProjectChanges }
  | { type: "DELETE"; id: string };

// Enforced at runtime too, as in TasksContext: a whole draft object passed as
// `changes` must never be able to overwrite a project's id.
function pickEditable(changes: ProjectChanges): ProjectChanges {
  const picked: ProjectChanges = {};
  if (changes.name !== undefined) picked.name = changes.name;
  if (changes.icon !== undefined) picked.icon = changes.icon;
  if (changes.color !== undefined) picked.color = changes.color;
  return picked;
}

function reducer(state: Project[], action: Action): Project[] {
  switch (action.type) {
    case "LOAD":
      return action.projects;
    case "ADD":
      return [...state, action.project];
    case "UPDATE":
      return state.map((project) =>
        project.id === action.id ? { ...project, ...pickEditable(action.changes) } : project
      );
    case "DELETE":
      // Every task needs a project, so the last one always stays (§3.7).
      if (state.length <= 1) return state;
      return state.filter((project) => project.id !== action.id);
    default:
      return state;
  }
}

let idCounter = 0;

function createProjectId(): string {
  idCounter += 1;
  return `project-${Date.now().toString(36)}-${idCounter.toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

export interface ProjectsContextValue {
  projects: Project[];
  isLoaded: boolean;
  loadError: Error | null;
  addProject: (input: NewProjectInput) => Project;
  updateProject: (id: string, changes: ProjectChanges) => void;
  deleteProject: (id: string) => void;
  // Consecutive failed writes; back to 0 after a successful one (§30).
  failedSaves: number;
  // Queues a write of the current list, for the error toast's "Try again".
  retrySave: () => void;
  // The stored list was unreadable and the defaults replaced it this session (§34).
  recoveredFromCorruption: boolean;
}

export const ProjectsContext = createContext<ProjectsContextValue | null>(null);

export function ProjectsProvider({ children }: { children: ReactNode }) {
  const [projects, dispatch] = useReducer(reducer, []);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState<Error | null>(null);
  const [recoveredFromCorruption, setRecoveredFromCorruption] = useState(false);
  const loadedProjectsRef = useRef<Project[] | null>(null);
  const writeQueueRef = useRef(Promise.resolve());

  useEffect(() => {
    let cancelled = false;
    loadProjects()
      .then(({ projects: loaded, recovered }) => {
        if (cancelled) return;
        loadedProjectsRef.current = loaded;
        dispatch({ type: "LOAD", projects: loaded });
        setRecoveredFromCorruption(recovered);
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

  const [failedSaves, setFailedSaves] = useState(0);
  const failedSavesRef = useRef(0);
  const latestProjectsRef = useRef(projects);
  useEffect(() => {
    latestProjectsRef.current = projects;
  }, [projects]);

  // Same rules as TasksContext: keep writes in order without letting one
  // failure block the rest, and count failures for "Try again" (§30).
  const enqueueSave = useCallback((list: Project[]) => {
    writeQueueRef.current = writeQueueRef.current
      .then(() => saveAllProjects(list))
      .then(
        () => {
          // Skip the no-op update when nothing had failed: it would still re-render.
          if (failedSavesRef.current === 0) return;
          failedSavesRef.current = 0;
          setFailedSaves(0);
        },
        () => {
          failedSavesRef.current += 1;
          setFailedSaves(failedSavesRef.current);
        }
      );
  }, []);
  const retrySave = useCallback(() => enqueueSave(latestProjectsRef.current), [enqueueSave]);

  useEffect(() => {
    // Never write back what was just loaded (or anything, if loading failed).
    if (!isLoaded || projects === loadedProjectsRef.current) return;
    enqueueSave(projects);
  }, [projects, isLoaded, enqueueSave]);

  const addProject = useCallback((input: NewProjectInput): Project => {
    const project: Project = { id: createProjectId(), name: input.name, icon: input.icon, color: input.color };
    dispatch({ type: "ADD", project });
    return project;
  }, []);
  const updateProject = useCallback(
    (id: string, changes: ProjectChanges) => dispatch({ type: "UPDATE", id, changes }),
    []
  );
  const deleteProject = useCallback((id: string) => dispatch({ type: "DELETE", id }), []);

  return (
    <ProjectsContext.Provider
      value={{
        projects,
        isLoaded,
        loadError,
        addProject,
        updateProject,
        deleteProject,
        failedSaves,
        retrySave,
        recoveredFromCorruption,
      }}
    >
      {children}
    </ProjectsContext.Provider>
  );
}
