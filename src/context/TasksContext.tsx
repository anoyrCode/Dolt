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

type Action =
  | { type: "LOAD"; tasks: Task[] }
  | { type: "ADD"; task: Task }
  | { type: "UPDATE"; id: string; changes: Partial<Omit<Task, "id">> }
  | { type: "DELETE"; id: string }
  | { type: "TOGGLE_COMPLETE"; id: string; now: string };

function reducer(state: Task[], action: Action): Task[] {
  switch (action.type) {
    case "LOAD":
      return action.tasks;
    case "ADD":
      return [...state, action.task];
    case "UPDATE":
      return state.map((task) => (task.id === action.id ? { ...task, ...action.changes } : task));
    case "DELETE":
      return state.filter((task) => task.id !== action.id);
    case "TOGGLE_COMPLETE":
      return state.map((task) =>
        task.id === action.id
          ? { ...task, completed: !task.completed, completedAt: !task.completed ? action.now : null }
          : task
      );
    default:
      return state;
  }
}

export interface TasksContextValue {
  tasks: Task[];
  isLoaded: boolean;
  addTask: (task: Task) => void;
  updateTask: (id: string, changes: Partial<Omit<Task, "id">>) => void;
  deleteTask: (id: string) => void;
  toggleComplete: (id: string) => void;
}

export const TasksContext = createContext<TasksContextValue | null>(null);

export function TasksProvider({ children }: { children: ReactNode }) {
  const [tasks, dispatch] = useReducer(reducer, []);
  const [isLoaded, setIsLoaded] = useState(false);
  const writeQueueRef = useRef(Promise.resolve());

  useEffect(() => {
    let cancelled = false;
    getAllTasks().then((loaded) => {
      if (cancelled) return;
      dispatch({ type: "LOAD", tasks: loaded });
      setIsLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    // Serialize writes in dispatch order. A failed write must not reject the
    // chain (that would skip every later write); each save writes the full
    // list, so the next successful one also covers anything a failure missed.
    writeQueueRef.current = writeQueueRef.current
      .then(() => saveAllTasks(tasks))
      .catch(() => {});
  }, [tasks, isLoaded]);

  const addTask = useCallback((task: Task) => dispatch({ type: "ADD", task }), []);
  const updateTask = useCallback(
    (id: string, changes: Partial<Omit<Task, "id">>) => dispatch({ type: "UPDATE", id, changes }),
    []
  );
  const deleteTask = useCallback((id: string) => dispatch({ type: "DELETE", id }), []);
  const toggleComplete = useCallback(
    (id: string) => dispatch({ type: "TOGGLE_COMPLETE", id, now: new Date().toISOString() }),
    []
  );

  return (
    <TasksContext.Provider value={{ tasks, isLoaded, addTask, updateTask, deleteTask, toggleComplete }}>
      {children}
    </TasksContext.Provider>
  );
}
