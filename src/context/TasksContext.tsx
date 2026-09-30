import {
  createContext,
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Task } from "../types/task";
import { getAllTasks, saveAllTasks } from "../storage/taskStorage";

export type NewTaskInput = Pick<Task, "title" | "projectId"> &
  Partial<Pick<Task, "description" | "priority" | "dueDate" | "dueTime">>;

export type TaskChanges = Partial<
  Pick<Task, "title" | "description" | "priority" | "dueDate" | "dueTime" | "projectId">
>;

const EDITABLE_FIELDS = ["title", "description", "priority", "dueDate", "dueTime", "projectId"] as const;

type Action =
  | { type: "LOAD"; tasks: Task[] }
  | { type: "ADD"; task: Task }
  | { type: "UPDATE"; id: string; changes: TaskChanges }
  | { type: "DELETE"; id: string }
  | { type: "TOGGLE_COMPLETE"; id: string; now: string }
  | { type: "MOVE_PROJECT"; fromId: string; toId: string };

// Enforced at runtime too: TypeScript skips excess-property checks when a
// variable (e.g. a whole draft task) is passed, and completion must only ever
// change through TOGGLE_COMPLETE or completedAt goes out of sync.
function pickEditable(changes: TaskChanges): TaskChanges {
  const picked: Record<string, unknown> = {};
  for (const field of EDITABLE_FIELDS) {
    if (field in changes) picked[field] = changes[field];
  }
  return picked as TaskChanges;
}

function reducer(state: Task[], action: Action): Task[] {
  switch (action.type) {
    case "LOAD":
      return action.tasks;
    case "ADD":
      return [...state, action.task];
    case "UPDATE":
      return state.map((task) =>
        task.id === action.id ? { ...task, ...pickEditable(action.changes) } : task
      );
    case "DELETE":
      return state.filter((task) => task.id !== action.id);
    case "TOGGLE_COMPLETE":
      return state.map((task) =>
        task.id === action.id
          ? { ...task, completed: !task.completed, completedAt: !task.completed ? action.now : null }
          : task
      );
    case "MOVE_PROJECT":
      return state.map((task) =>
        task.projectId === action.fromId ? { ...task, projectId: action.toId } : task
      );
    default:
      return state;
  }
}

let idCounter = 0;

function createTaskId(): string {
  idCounter += 1;
  return `task-${Date.now().toString(36)}-${idCounter.toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

export interface TasksContextValue {
  tasks: Task[];
  isLoaded: boolean;
  loadError: Error | null;
  addTask: (input: NewTaskInput) => Task;
  updateTask: (id: string, changes: TaskChanges) => void;
  deleteTask: (id: string) => void;
  toggleComplete: (id: string) => void;
  moveTasksToProject: (fromId: string, toId: string) => void;
  // Consecutive failed writes; back to 0 after a successful one (§30).
  failedSaves: number;
  // Queues a write of the current list, for the error toast's "Try again".
  retrySave: () => void;
}

export const TasksContext = createContext<TasksContextValue | null>(null);

export function TasksProvider({ children }: { children: ReactNode }) {
  const [tasks, dispatch] = useReducer(reducer, []);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState<Error | null>(null);
  const loadedTasksRef = useRef<Task[] | null>(null);
  const writeQueueRef = useRef(Promise.resolve());
  const [failedSaves, setFailedSaves] = useState(0);
  const failedSavesRef = useRef(0);
  const latestTasksRef = useRef(tasks);
  useEffect(() => {
    latestTasksRef.current = tasks;
  }, [tasks]);

  // Serialize writes in dispatch order. A failed write must not reject the
  // chain (that would skip every later write); each save writes the full
  // list, so the next successful one also covers anything a failure missed.
  // Failures are counted so the app can offer "Try again" (§30).
  const enqueueSave = useCallback((list: Task[]) => {
    writeQueueRef.current = writeQueueRef.current
      .then(() => saveAllTasks(list))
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
  const retrySave = useCallback(() => enqueueSave(latestTasksRef.current), [enqueueSave]);

  useEffect(() => {
    let cancelled = false;
    getAllTasks()
      .then((loaded) => {
        if (cancelled) return;
        loadedTasksRef.current = loaded;
        dispatch({ type: "LOAD", tasks: loaded });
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

  useEffect(() => {
    // Never write back what was just loaded (or anything, if loading failed):
    // that would turn a bad read into a destructive overwrite.
    if (!isLoaded || tasks === loadedTasksRef.current) return;
    enqueueSave(tasks);
  }, [tasks, isLoaded, enqueueSave]);

  const addTask = useCallback((input: NewTaskInput): Task => {
    const task: Task = {
      id: createTaskId(),
      title: input.title,
      description: input.description,
      completed: false,
      priority: input.priority ?? "medium",
      dueDate: input.dueDate,
      dueTime: input.dueTime,
      projectId: input.projectId,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };
    dispatch({ type: "ADD", task });
    return task;
  }, []);
  const updateTask = useCallback(
    (id: string, changes: TaskChanges) => dispatch({ type: "UPDATE", id, changes }),
    []
  );
  const deleteTask = useCallback((id: string) => dispatch({ type: "DELETE", id }), []);
  const toggleComplete = useCallback(
    (id: string) => dispatch({ type: "TOGGLE_COMPLETE", id, now: new Date().toISOString() }),
    []
  );
  const moveTasksToProject = useCallback(
    (fromId: string, toId: string) => dispatch({ type: "MOVE_PROJECT", fromId, toId }),
    []
  );

  return (
    <TasksContext.Provider
      value={{
        tasks,
        isLoaded,
        loadError,
        addTask,
        updateTask,
        deleteTask,
        toggleComplete,
        moveTasksToProject,
        failedSaves,
        retrySave,
      }}
    >
      {children}
    </TasksContext.Provider>
  );
}
