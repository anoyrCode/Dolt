import { act, renderHook, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { TasksProvider } from "./TasksContext";
import { useTasks } from "../hooks/useTasks";
import type { Task } from "../types/task";

const storedTask: Task = {
  id: "stored-1",
  title: "Stored task",
  completed: false,
  priority: "medium",
  projectId: "personal",
  createdAt: "2026-09-28T10:00:00.000Z",
  completedAt: null,
};

const setItemMock = AsyncStorage.setItem as jest.Mock;

async function renderLoaded() {
  const hook = await renderHook(() => useTasks(), { wrapper: TasksProvider });
  await waitFor(() => expect(hook.result.current.isLoaded).toBe(true));
  return hook;
}

async function readStored(): Promise<Task[] | null> {
  const raw = await AsyncStorage.getItem("tasks");
  return raw === null ? null : (JSON.parse(raw) as Task[]);
}

function settle(ms = 20) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function expectIsoTimestampBetween(value: string | null, from: number, to: number) {
  expect(typeof value).toBe("string");
  expect(new Date(value as string).toISOString()).toBe(value);
  const time = new Date(value as string).getTime();
  expect(time).toBeGreaterThanOrEqual(from);
  expect(time).toBeLessThanOrEqual(to);
}

describe("TasksProvider", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  describe("loading", () => {
    it("starts empty and finishes loading when nothing is stored", async () => {
      const { result } = await renderLoaded();
      expect(result.current.tasks).toEqual([]);
      expect(result.current.loadError).toBeNull();
    });

    it("loads previously persisted tasks on mount (cold start)", async () => {
      await AsyncStorage.setItem("tasks", JSON.stringify([storedTask]));
      const { result } = await renderLoaded();
      expect(result.current.tasks).toEqual([storedTask]);
    });

    it("does not write to storage on mount when nothing has changed", async () => {
      await AsyncStorage.setItem("tasks", JSON.stringify([storedTask]));
      jest.clearAllMocks();

      await renderLoaded();
      await settle();

      expect(setItemMock).not.toHaveBeenCalled();
    });

    it("reports a load error, stays unloaded, and never overwrites storage when it can't be read", async () => {
      (AsyncStorage.getItem as jest.Mock).mockImplementationOnce(async () => {
        throw new Error("storage unavailable");
      });

      const { result } = await renderHook(() => useTasks(), { wrapper: TasksProvider });
      await waitFor(() => expect(result.current.loadError).not.toBeNull());
      expect(result.current.loadError?.message).toBe("storage unavailable");
      expect(result.current.isLoaded).toBe(false);

      jest.clearAllMocks();
      await act(async () => {
        result.current.addTask({ title: "Typed while broken", projectId: "personal" });
      });
      await settle();

      expect(setItemMock).not.toHaveBeenCalled();
    });
  });

  describe("addTask", () => {
    it("creates an incomplete task with a generated id and a fresh createdAt, and persists it", async () => {
      const { result } = await renderLoaded();
      const before = Date.now();

      let created!: Task;
      await act(async () => {
        created = result.current.addTask({ title: "Write report", projectId: "kerja" });
      });

      expect(created.id.length).toBeGreaterThan(0);
      expect(created.title).toBe("Write report");
      expect(created.projectId).toBe("kerja");
      expect(created.priority).toBe("medium");
      expect(created.completed).toBe(false);
      expect(created.completedAt).toBeNull();
      expectIsoTimestampBetween(created.createdAt, before, Date.now());
      expect(result.current.tasks).toEqual([created]);

      await settle();
      expect(await readStored()).toEqual([created]);
    });

    it("keeps the optional fields the caller provides", async () => {
      const { result } = await renderLoaded();

      let created!: Task;
      await act(async () => {
        created = result.current.addTask({
          title: "Study Python",
          projectId: "kuliah",
          description: "Loops chapter",
          priority: "urgent",
          dueDate: "2026-09-30",
          dueTime: "20:00",
        });
      });

      expect(created).toMatchObject({
        description: "Loops chapter",
        priority: "urgent",
        dueDate: "2026-09-30",
        dueTime: "20:00",
      });
    });

    it("gives tasks created in the same instant different ids", async () => {
      const { result } = await renderLoaded();

      let first!: Task;
      let second!: Task;
      await act(async () => {
        first = result.current.addTask({ title: "A", projectId: "personal" });
        second = result.current.addTask({ title: "A", projectId: "personal" });
      });

      expect(first.id).not.toBe(second.id);
      expect(result.current.tasks).toHaveLength(2);
    });
  });

  describe("updateTask", () => {
    it("updates editable fields without touching the id", async () => {
      const { result } = await renderLoaded();
      let created!: Task;
      await act(async () => {
        created = result.current.addTask({ title: "Old", projectId: "personal" });
      });

      await act(async () => {
        result.current.updateTask(created.id, { title: "New", priority: "high" });
      });

      expect(result.current.tasks[0]).toMatchObject({ id: created.id, title: "New", priority: "high" });
    });

    it("ignores completion, identity and creation fields even if a stale snapshot passes them in", async () => {
      const { result } = await renderLoaded();
      let created!: Task;
      await act(async () => {
        created = result.current.addTask({ title: "Old", projectId: "personal" });
      });
      await act(async () => {
        result.current.toggleComplete(created.id);
      });
      const completedAt = result.current.tasks[0].completedAt;

      // Simulates an edit form saving a draft copied before the task was ticked.
      const staleDraft = { ...created, title: "Edited", id: "hacked", createdAt: "1999-01-01T00:00:00.000Z" };
      await act(async () => {
        result.current.updateTask(created.id, staleDraft as never);
      });

      expect(result.current.tasks[0]).toMatchObject({
        id: created.id,
        title: "Edited",
        completed: true,
        completedAt,
        createdAt: created.createdAt,
      });
    });
  });

  describe("deleteTask", () => {
    it("removes the task and persists the removal", async () => {
      const { result } = await renderLoaded();
      let created!: Task;
      await act(async () => {
        created = result.current.addTask({ title: "A", projectId: "personal" });
      });

      await act(async () => {
        result.current.deleteTask(created.id);
      });

      expect(result.current.tasks).toEqual([]);
      await settle();
      expect(await readStored()).toEqual([]);
    });
  });

  describe("toggleComplete", () => {
    it("stamps completedAt with a real ISO timestamp from now, in memory and in storage", async () => {
      const { result } = await renderLoaded();
      let created!: Task;
      await act(async () => {
        created = result.current.addTask({ title: "A", projectId: "personal" });
      });
      const before = Date.now();

      await act(async () => {
        result.current.toggleComplete(created.id);
      });

      const after = Date.now();
      expect(result.current.tasks[0].completed).toBe(true);
      expectIsoTimestampBetween(result.current.tasks[0].completedAt, before, after);
      await settle();
      expect((await readStored())?.[0].completedAt).toBe(result.current.tasks[0].completedAt);
    });

    it("clears completedAt when a completed task is reverted, in memory and in storage", async () => {
      const { result } = await renderLoaded();
      let created!: Task;
      await act(async () => {
        created = result.current.addTask({ title: "A", projectId: "personal" });
      });
      await act(async () => {
        result.current.toggleComplete(created.id);
      });

      await act(async () => {
        result.current.toggleComplete(created.id);
      });

      expect(result.current.tasks[0].completed).toBe(false);
      expect(result.current.tasks[0].completedAt).toBeNull();
      await settle();
      expect((await readStored())?.[0].completedAt).toBeNull();
    });

    it("stamps a fresh completedAt when a reverted task is completed again", async () => {
      const { result } = await renderLoaded();
      let created!: Task;
      await act(async () => {
        created = result.current.addTask({ title: "A", projectId: "personal" });
      });
      await act(async () => {
        result.current.toggleComplete(created.id);
      });
      const firstCompletedAt = result.current.tasks[0].completedAt;
      await act(async () => {
        result.current.toggleComplete(created.id);
      });
      await settle(5);

      await act(async () => {
        result.current.toggleComplete(created.id);
      });

      expect(result.current.tasks[0].completed).toBe(true);
      expect(result.current.tasks[0].completedAt).not.toBeNull();
      expect(result.current.tasks[0].completedAt).not.toBe(firstCompletedAt);
    });
  });

  describe("immutability", () => {
    it("never mutates existing state in place, for any action", async () => {
      const { result } = await renderLoaded();
      const freezeState = () => {
        result.current.tasks.forEach((task) => Object.freeze(task));
        Object.freeze(result.current.tasks);
      };

      let created!: Task;
      await act(async () => {
        created = result.current.addTask({ title: "A", projectId: "personal" });
      });

      freezeState();
      const beforeAdd = result.current.tasks;
      await act(async () => {
        result.current.addTask({ title: "B", projectId: "personal" });
      });
      expect(result.current.tasks).not.toBe(beforeAdd);

      freezeState();
      const beforeUpdate = result.current.tasks;
      const taskBeforeUpdate = beforeUpdate[0];
      await act(async () => {
        result.current.updateTask(created.id, { title: "A2" });
      });
      expect(result.current.tasks).not.toBe(beforeUpdate);
      expect(result.current.tasks[0]).not.toBe(taskBeforeUpdate);

      freezeState();
      const beforeToggle = result.current.tasks;
      const taskBeforeToggle = beforeToggle[0];
      await act(async () => {
        result.current.toggleComplete(created.id);
      });
      expect(result.current.tasks).not.toBe(beforeToggle);
      expect(result.current.tasks[0]).not.toBe(taskBeforeToggle);

      freezeState();
      const beforeDelete = result.current.tasks;
      await act(async () => {
        result.current.deleteTask(created.id);
      });
      expect(result.current.tasks).not.toBe(beforeDelete);
      expect(result.current.tasks).toHaveLength(1);
    });
  });

  describe("persistence under stress", () => {
    it("keeps storage consistent with rapid, overlapping updates (no write race)", async () => {
      const originalSetItem = setItemMock.getMockImplementation()!;
      const { result } = await renderLoaded();
      // The AsyncStorage jest mock's setItem is already a jest.fn (spyOn would
      // return it and recurse), so delay only its next call: the first add's
      // write. Unless writes are serialized, it lands after the second add's
      // write and clobbers it.
      setItemMock.mockImplementationOnce(async (key: string, value: string) => {
        await settle(20);
        return originalSetItem(key, value);
      });

      await act(async () => {
        result.current.addTask({ title: "A", projectId: "personal" });
      });
      await act(async () => {
        result.current.addTask({ title: "B", projectId: "personal" });
      });

      // Assert only after every pending write has settled; polling with
      // waitFor could pass in the window before the stale write lands.
      await settle(60);
      expect(await readStored()).toHaveLength(2);
    });

    it("keeps persisting later changes after one write fails", async () => {
      const { result } = await renderLoaded();
      setItemMock.mockImplementationOnce(async () => {
        throw new Error("disk full");
      });

      await act(async () => {
        result.current.addTask({ title: "A", projectId: "personal" });
      });
      await act(async () => {
        result.current.addTask({ title: "B", projectId: "personal" });
      });

      // Inside act: the failed write updates the provider's failedSaves count.
      await act(async () => {
        await settle();
      });
      expect(await readStored()).toHaveLength(2);
    });
  });

  describe("moveTasksToProject", () => {
    it("moves every task of a project, open and completed, and saves it", async () => {
      const { result } = await renderLoaded();
      let open!: Task;
      let done!: Task;
      let other!: Task;
      await act(async () => {
        open = result.current.addTask({ title: "Essay", projectId: "kuliah" });
        done = result.current.addTask({ title: "Quiz", projectId: "kuliah" });
        other = result.current.addTask({ title: "Refactor", projectId: "coding" });
      });
      await act(async () => {
        result.current.toggleComplete(done.id);
      });

      await act(async () => {
        result.current.moveTasksToProject("kuliah", "personal");
      });

      const byId = new Map(result.current.tasks.map((task) => [task.id, task]));
      expect(byId.get(open.id)?.projectId).toBe("personal");
      expect(byId.get(done.id)).toMatchObject({ projectId: "personal", completed: true });
      expect(byId.get(other.id)?.projectId).toBe("coding");
      await settle();
      expect((await readStored())?.map((task) => task.projectId).sort()).toEqual(["coding", "personal", "personal"]);
    });
  });

  describe("failed saves", () => {
    it("counts a failed save and clears it once a later save succeeds", async () => {
      const original = setItemMock.getMockImplementation()!;
      const { result } = await renderLoaded();
      setItemMock.mockImplementationOnce(async () => {
        throw new Error("disk full");
      });

      await act(async () => {
        result.current.addTask({ title: "A", projectId: "personal" });
        await settle();
      });
      expect(result.current.failedSaves).toBe(1);

      setItemMock.mockImplementation(original);
      await act(async () => {
        result.current.addTask({ title: "B", projectId: "personal" });
        await settle();
      });
      expect(result.current.failedSaves).toBe(0);
    });

    it("writes the current list again on retrySave", async () => {
      const { result } = await renderLoaded();
      await act(async () => {
        result.current.addTask({ title: "A", projectId: "personal" });
      });
      await settle();
      await AsyncStorage.removeItem("tasks");

      await act(async () => {
        result.current.retrySave();
      });
      await settle();

      expect((await readStored())?.map((task) => task.title)).toEqual(["A"]);
    });
  });

  it("throws when used outside a TasksProvider", async () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    await expect(renderHook(() => useTasks())).rejects.toThrow(
      "useTasks must be used within a TasksProvider"
    );
    spy.mockRestore();
  });
});
