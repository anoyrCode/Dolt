import { act, renderHook, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { TasksProvider } from "./TasksContext";
import { useTasks } from "../hooks/useTasks";
import type { Task } from "../types/task";

function buildTask(overrides: Partial<Task> = {}): Task {
  return {
    id: "task-1",
    title: "Sample task",
    completed: false,
    priority: "medium",
    projectId: "personal",
    createdAt: "2026-09-28T10:00:00.000Z",
    completedAt: null,
    ...overrides,
  };
}

describe("TasksProvider", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.restoreAllMocks();
  });

  it("starts empty and finishes loading when nothing is stored", async () => {
    const { result } = await renderHook(() => useTasks(), { wrapper: TasksProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    expect(result.current.tasks).toEqual([]);
  });

  it("loads previously persisted tasks on mount (cold start)", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify([buildTask()]));
    const { result } = await renderHook(() => useTasks(), { wrapper: TasksProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    expect(result.current.tasks).toEqual([buildTask()]);
  });

  it("adds a task and persists it", async () => {
    const { result } = await renderHook(() => useTasks(), { wrapper: TasksProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));

    await act(async () => {
      result.current.addTask(buildTask());
    });

    expect(result.current.tasks).toEqual([buildTask()]);
    await waitFor(async () => {
      const stored = JSON.parse((await AsyncStorage.getItem("tasks")) as string);
      expect(stored).toEqual([buildTask()]);
    });
  });

  it("updates a task's fields without touching its id", async () => {
    const { result } = await renderHook(() => useTasks(), { wrapper: TasksProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    await act(async () => {
      result.current.addTask(buildTask());
    });

    await act(async () => {
      result.current.updateTask("task-1", { title: "Updated title" });
    });

    expect(result.current.tasks[0].title).toBe("Updated title");
    expect(result.current.tasks[0].id).toBe("task-1");
  });

  it("deletes a task and persists the removal", async () => {
    const { result } = await renderHook(() => useTasks(), { wrapper: TasksProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    await act(async () => {
      result.current.addTask(buildTask());
    });

    await act(async () => {
      result.current.deleteTask("task-1");
    });

    expect(result.current.tasks).toEqual([]);
    await waitFor(async () => {
      const stored = JSON.parse((await AsyncStorage.getItem("tasks")) as string);
      expect(stored).toEqual([]);
    });
  });

  it("sets completedAt to a timestamp when a task is completed", async () => {
    const { result } = await renderHook(() => useTasks(), { wrapper: TasksProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    await act(async () => {
      result.current.addTask(buildTask());
    });

    await act(async () => {
      result.current.toggleComplete("task-1");
    });

    expect(result.current.tasks[0].completed).toBe(true);
    expect(result.current.tasks[0].completedAt).not.toBeNull();
  });

  it("clears completedAt when a completed task is reverted to incomplete", async () => {
    const { result } = await renderHook(() => useTasks(), { wrapper: TasksProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    await act(async () => {
      result.current.addTask(buildTask());
    });
    await act(async () => {
      result.current.toggleComplete("task-1");
    });

    await act(async () => {
      result.current.toggleComplete("task-1");
    });

    expect(result.current.tasks[0].completed).toBe(false);
    expect(result.current.tasks[0].completedAt).toBeNull();
  });

  it("stamps a fresh completedAt when a reverted task is completed again", async () => {
    const { result } = await renderHook(() => useTasks(), { wrapper: TasksProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    await act(async () => {
      result.current.addTask(buildTask());
    });
    await act(async () => {
      result.current.toggleComplete("task-1");
    });
    const firstCompletedAt = result.current.tasks[0].completedAt;
    await act(async () => {
      result.current.toggleComplete("task-1");
    });

    await new Promise((resolve) => setTimeout(resolve, 5));
    await act(async () => {
      result.current.toggleComplete("task-1");
    });

    expect(result.current.tasks[0].completed).toBe(true);
    expect(result.current.tasks[0].completedAt).not.toBeNull();
    expect(result.current.tasks[0].completedAt).not.toBe(firstCompletedAt);
  });

  it("does not mutate the previous tasks array in place when adding", async () => {
    const { result } = await renderHook(() => useTasks(), { wrapper: TasksProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    const before = result.current.tasks;

    await act(async () => {
      result.current.addTask(buildTask());
    });

    expect(result.current.tasks).not.toBe(before);
  });

  it("keeps storage consistent with rapid, overlapping updates (no write race)", async () => {
    // The AsyncStorage jest mock's setItem is already a jest.fn, so spyOn would
    // return that same mock and recurse; delay only its next call instead.
    const setItemMock = AsyncStorage.setItem as jest.Mock;
    const originalSetItem = setItemMock.getMockImplementation()!;
    setItemMock.mockImplementationOnce(async (key: string, value: string) => {
      // The first write (the post-load save of the empty list) resolves last;
      // unless writes are serialized it clobbers the two tasks added after it.
      await new Promise((resolve) => setTimeout(resolve, 20));
      return originalSetItem(key, value);
    });

    const { result } = await renderHook(() => useTasks(), { wrapper: TasksProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));

    await act(async () => {
      result.current.addTask(buildTask({ id: "task-1" }));
    });
    await act(async () => {
      result.current.addTask(buildTask({ id: "task-2" }));
    });

    // Assert only after every pending write (including the delayed one) has
    // settled; polling with waitFor would pass in the brief window before the
    // stale write lands.
    await new Promise((resolve) => setTimeout(resolve, 60));
    const stored = JSON.parse((await AsyncStorage.getItem("tasks")) as string);
    expect(stored).toHaveLength(2);
  });

  it("keeps persisting later changes after one write fails", async () => {
    const setItemMock = AsyncStorage.setItem as jest.Mock;
    setItemMock.mockImplementationOnce(async () => {
      throw new Error("disk full");
    });

    const { result } = await renderHook(() => useTasks(), { wrapper: TasksProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));

    await act(async () => {
      result.current.addTask(buildTask({ id: "task-1" }));
    });

    await new Promise((resolve) => setTimeout(resolve, 20));
    const stored = JSON.parse((await AsyncStorage.getItem("tasks")) as string);
    expect(stored).toHaveLength(1);
  });

  it("throws when used outside a TasksProvider", async () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    await expect(renderHook(() => useTasks())).rejects.toThrow(
      "useTasks must be used within a TasksProvider"
    );
    spy.mockRestore();
  });
});
