import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import TasksScreen from "../../../app/(tabs)/tasks";
import type { Task } from "../../types/task";
import { useNow } from "../../hooks/useNow";
import { renderWithProviders } from "../../test-utils/renderWithProviders";

jest.mock("expo-router", () => ({ useRouter: jest.fn() }));
jest.mock("../../hooks/useNow", () => ({ useNow: jest.fn(() => new Date()) }));

const mockPush = jest.fn();

function buildTask(overrides: Partial<Task>): Task {
  return {
    id: "t",
    title: "T",
    completed: false,
    priority: "medium",
    projectId: "personal",
    createdAt: "2026-09-20T01:00:00.000Z",
    completedAt: null,
    ...overrides,
  };
}

describe("Tasks tab", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    (useNow as jest.Mock).mockImplementation(() => new Date());
    (useRouter as jest.Mock).mockReturnValue({ push: mockPush, back: jest.fn() });
  });

  it("labels due times against useNow, so rows turn overdue as the day goes on", async () => {
    // A far-future date: overdue only by the injected time, never by the real clock.
    (useNow as jest.Mock).mockReturnValue(new Date(2099, 0, 1, 11, 0));
    await AsyncStorage.setItem(
      "tasks",
      JSON.stringify([buildTask({ id: "t1", title: "Standup", dueDate: "2099-01-01", dueTime: "10:00" })])
    );

    await renderWithProviders(<TasksScreen />);

    expect(await screen.findByText("Overdue · 10:00")).toBeTruthy();
  });

  it("lists every task and opens one when pressed", async () => {
    await AsyncStorage.setItem(
      "tasks",
      JSON.stringify([buildTask({ id: "t1", title: "Buy milk" }), buildTask({ id: "t2", title: "Fix bug", projectId: "coding" })])
    );
    await renderWithProviders(<TasksScreen />);

    expect(await screen.findByText("Buy milk")).toBeTruthy();
    expect(screen.getByText("Fix bug")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("task-open-t1"));
    expect(mockPush).toHaveBeenCalledWith("/task/t1");
  });

  it("persists a completion ticked in the list", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify([buildTask({ id: "t1", title: "Buy milk" })]));
    await renderWithProviders(<TasksScreen />);

    await fireEvent.press(await screen.findByTestId("task-checkbox-t1"));

    await waitFor(async () => {
      const [stored] = JSON.parse((await AsyncStorage.getItem("tasks")) as string);
      expect(stored.completed).toBe(true);
      expect(typeof stored.completedAt).toBe("string");
    });
  });

  it("shows the empty state with a way to add a task", async () => {
    await renderWithProviders(<TasksScreen />);

    expect(await screen.findByText("No tasks yet.")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("empty-state-action"));
    expect(mockPush).toHaveBeenCalledWith("/quick-add");
  });
});
