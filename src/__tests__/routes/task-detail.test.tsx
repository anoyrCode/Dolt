import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLocalSearchParams, useRouter } from "expo-router";
import TaskDetailScreen from "../../../app/task/[id]";
import type { Task } from "../../types/task";
import { renderWithProviders } from "../../test-utils/renderWithProviders";

jest.mock("expo-router", () => ({ useRouter: jest.fn(), useLocalSearchParams: jest.fn() }));

const mockBack = jest.fn();

const openTask: Task = {
  id: "t1",
  title: "Design dashboard",
  completed: false,
  priority: "high",
  projectId: "coding",
  dueDate: "2026-09-30",
  dueTime: "10:00",
  createdAt: "2026-09-20T01:00:00.000Z",
  completedAt: null,
};

const doneTask: Task = {
  id: "t2",
  title: "Fix login bug",
  completed: true,
  priority: "medium",
  projectId: "coding",
  createdAt: "2026-09-20T01:00:00.000Z",
  completedAt: "2026-09-28T02:20:00.000Z",
};

async function readStored(): Promise<Task[]> {
  return JSON.parse((await AsyncStorage.getItem("tasks")) as string);
}

function settle(ms = 20) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function openRoute(id: string) {
  (useLocalSearchParams as jest.Mock).mockReturnValue({ id });
  await renderWithProviders(<TaskDetailScreen />);
}

describe("Task detail route", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    await AsyncStorage.setItem("tasks", JSON.stringify([openTask, doneTask]));
    (useRouter as jest.Mock).mockReturnValue({ back: mockBack, push: jest.fn() });
  });

  it("confirms a save with a toast", async () => {
    await openRoute("t1");
    await fireEvent.changeText(await screen.findByDisplayValue("Design dashboard"), "Design dashboard v2");
    await fireEvent.press(screen.getByTestId("task-submit"));
    expect(screen.getByText("Task updated")).toBeTruthy();
  });

  it("confirms a delete with a toast", async () => {
    await openRoute("t1");
    await fireEvent.press(await screen.findByTestId("task-delete"));
    await fireEvent.press(screen.getByTestId("confirm-dialog-confirm"));
    expect(screen.getByText("Task deleted")).toBeTruthy();
  });

  it("prefills the task and saves edits", async () => {
    await openRoute("t1");
    const title = await screen.findByDisplayValue("Design dashboard");
    await fireEvent.changeText(title, "Design dashboard v2");
    await fireEvent.press(screen.getByTestId("task-submit"));

    expect(mockBack).toHaveBeenCalled();
    await waitFor(async () =>
      expect((await readStored())[0]).toMatchObject({ id: "t1", title: "Design dashboard v2", completed: false })
    );
  });

  it("refuses to save a cleared title and keeps the stored task unchanged", async () => {
    await openRoute("t1");
    await fireEvent.changeText(await screen.findByDisplayValue("Design dashboard"), "   ");
    await fireEvent.press(screen.getByTestId("task-submit"));
    await settle();

    expect(screen.getByText("Title is required")).toBeTruthy();
    expect(mockBack).not.toHaveBeenCalled();
    expect((await readStored())[0].title).toBe("Design dashboard");
  });

  it("keeps a completed task completed when its details are edited", async () => {
    await openRoute("t2");
    await fireEvent.changeText(await screen.findByDisplayValue("Fix login bug"), "Fix login bug (prod)");
    await fireEvent.press(screen.getByTestId("task-submit"));

    await waitFor(async () =>
      expect((await readStored())[1]).toMatchObject({
        id: "t2",
        title: "Fix login bug (prod)",
        completed: true,
        completedAt: doneTask.completedAt,
      })
    );
  });

  it("asks for confirmation before deleting, and Cancel keeps the task", async () => {
    await openRoute("t1");
    await fireEvent.press(await screen.findByTestId("task-delete"));
    expect(screen.getByText("Delete this task?")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("confirm-dialog-cancel"));
    await settle();

    expect(screen.queryByText("Delete this task?")).toBeNull();
    expect(mockBack).not.toHaveBeenCalled();
    expect((await readStored()).map((task) => task.id)).toEqual(["t1", "t2"]);
  });

  it("deletes after confirmation and closes", async () => {
    await openRoute("t1");
    await fireEvent.press(await screen.findByTestId("task-delete"));
    await fireEvent.press(screen.getByTestId("confirm-dialog-confirm"));

    expect(mockBack).toHaveBeenCalled();
    await waitFor(async () => expect((await readStored()).map((task) => task.id)).toEqual(["t2"]));
  });

  it("shows a not-found state for a task that doesn't exist", async () => {
    await openRoute("missing");

    expect(await screen.findByText("This task no longer exists.")).toBeTruthy();
    expect(screen.queryByTestId("task-title-input")).toBeNull();
    await fireEvent.press(screen.getByTestId("not-found-back"));
    expect(mockBack).toHaveBeenCalled();
  });
});
