import { Pressable, useWindowDimensions } from "react-native";
import { fireEvent, screen, waitFor, within } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLocalSearchParams, useRouter } from "expo-router";
import TasksScreen from "../../../app/(tabs)/tasks";
import type { Task } from "../../types/task";
import { toDateKey } from "../../utils/dateHelpers";
import { useNow } from "../../hooks/useNow";
import { useProjects } from "../../hooks/useProjects";
import { renderWithProviders } from "../../test-utils/renderWithProviders";

jest.mock("expo-router", () => ({ useRouter: jest.fn(), useLocalSearchParams: jest.fn() }));
jest.mock("../../hooks/useNow", () => ({ useNow: jest.fn(() => new Date()) }));
jest.mock("react-native/Libraries/Utilities/useWindowDimensions");

const mockPush = jest.fn();
const mockedUseWindowDimensions = useWindowDimensions as jest.Mock;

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

function dayOffsetKey(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

function seededTasks(): Task[] {
  return [
    buildTask({ id: "t1", title: "Design dashboard", projectId: "coding", priority: "high", dueDate: dayOffsetKey(2) }),
    buildTask({ id: "t2", title: "Buy milk", projectId: "personal", priority: "low", dueDate: dayOffsetKey(1) }),
    buildTask({ id: "t3", title: "Essay draft", projectId: "kuliah", priority: "urgent" }),
    buildTask({
      id: "t4",
      title: "Old report",
      projectId: "kerja",
      dueDate: dayOffsetKey(0),
      completed: true,
      completedAt: "2026-09-20T01:00:00.000Z",
    }),
  ];
}

function rowIds(): string[] {
  return screen.queryAllByTestId(/^task-item-/).map((row) => row.props.testID);
}

function DeleteProjectButton({ id }: { id: string }) {
  const { deleteProject } = useProjects();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Delete project (test helper)"
      onPress={() => deleteProject(id)}
      testID="test-delete-project"
    />
  );
}

describe("Tasks tab", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    (useNow as jest.Mock).mockImplementation(() => new Date());
    (useRouter as jest.Mock).mockReturnValue({ push: mockPush, back: jest.fn() });
    (useLocalSearchParams as jest.Mock).mockReturnValue({});
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
  });

  it("keeps the chosen sort when Clear filters brings every task back", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify(seededTasks()));
    await renderWithProviders(<TasksScreen />);
    await screen.findByText("Buy milk");
    await fireEvent.press(screen.getByTestId("filter-sort"));
    await fireEvent.press(screen.getByTestId("sort-field-title"));
    await fireEvent.press(screen.getByTestId("sort-direction-desc"));
    await fireEvent.press(screen.getByTestId("filter-sheet-done"));
    const sortedOrder = rowIds();
    await fireEvent.changeText(screen.getByTestId("search"), "zzz");

    await fireEvent.press(screen.getByTestId("empty-state-action"));

    expect(rowIds()).toEqual(sortedOrder);
    expect(screen.getByText("Sort: Z–A")).toBeTruthy();
  });

  it("says 'Task completed' when a task is ticked, and nothing when it is unticked", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify(seededTasks()));
    await renderWithProviders(<TasksScreen />);
    await screen.findByText("Buy milk");

    await fireEvent.press(screen.getByTestId("task-checkbox-t4"));
    expect(screen.queryByText("Task completed")).toBeNull();

    await fireEvent.press(screen.getByTestId("task-checkbox-t2"));
    expect(screen.getByText("Task completed")).toBeTruthy();
  });

  it("marks the title as the screen's header", async () => {
    await renderWithProviders(<TasksScreen />);
    expect(await screen.findByRole("header", { name: "Tasks" })).toBeTruthy();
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

  it("lists tasks nearest deadline first, undated after them, and completed last", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify(seededTasks()));
    await renderWithProviders(<TasksScreen />);
    await screen.findByText("Buy milk");

    expect(rowIds()).toEqual(["task-item-t2", "task-item-t1", "task-item-t3", "task-item-t4"]);
  });

  it("narrows the list as you type, including by project name", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify(seededTasks()));
    await renderWithProviders(<TasksScreen />);
    await screen.findByText("Buy milk");

    await fireEvent.changeText(screen.getByTestId("search"), "Kuliah");

    expect(rowIds()).toEqual(["task-item-t3"]);
  });

  it("shows only the chosen status", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify(seededTasks()));
    await renderWithProviders(<TasksScreen />);
    await screen.findByText("Buy milk");

    await fireEvent.press(screen.getByTestId("status-completed"));

    expect(rowIds()).toEqual(["task-item-t4"]);
  });

  it("filters by priority from the chip row", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify(seededTasks()));
    await renderWithProviders(<TasksScreen />);
    await screen.findByText("Buy milk");

    await fireEvent.press(screen.getByTestId("filter-priority"));
    await fireEvent.press(screen.getByTestId("priority-option-urgent"));
    await fireEvent.press(screen.getByTestId("filter-sheet-done"));

    expect(rowIds()).toEqual(["task-item-t3"]);
  });

  it("says nothing matches, and Clear filters brings every task back", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify(seededTasks()));
    await renderWithProviders(<TasksScreen />);
    await screen.findByText("Buy milk");

    await fireEvent.changeText(screen.getByTestId("search"), "zzz");
    expect(screen.getByText("No tasks match.")).toBeTruthy();
    expect(screen.queryByText("No tasks yet.")).toBeNull();

    await fireEvent.press(screen.getByTestId("empty-state-action"));

    expect(rowIds()).toHaveLength(4);
    expect(screen.getByTestId("search").props.value).toBe("");
  });

  it("shows only a project's tasks when opened from the sidebar, clearing other filters but keeping the sort", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify(seededTasks()));
    const { rerender } = await renderWithProviders(<TasksScreen />);
    await screen.findByText("Buy milk");
    await fireEvent.press(screen.getByTestId("filter-sort"));
    await fireEvent.press(screen.getByTestId("sort-field-title"));
    await fireEvent.press(screen.getByTestId("filter-sheet-done"));
    await fireEvent.changeText(screen.getByTestId("search"), "milk");

    (useLocalSearchParams as jest.Mock).mockReturnValue({ project: "kuliah", at: "1" });
    await rerender(<TasksScreen />);

    expect(rowIds()).toEqual(["task-item-t3"]);
    expect(screen.getByTestId("search").props.value).toBe("");
    expect(within(screen.getByTestId("filter-project")).getByText("Kuliah")).toBeTruthy();
    expect(screen.getByText("Sort: A–Z")).toBeTruthy();
  });

  it("re-applies a project from the sidebar when it is tapped again", async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ project: "kuliah", at: "1" });
    await AsyncStorage.setItem("tasks", JSON.stringify(seededTasks()));
    const { rerender } = await renderWithProviders(<TasksScreen />);
    await screen.findByText("Essay draft");
    expect(rowIds()).toEqual(["task-item-t3"]);

    await fireEvent.press(screen.getByTestId("filter-project-clear"));
    expect(rowIds()).toHaveLength(4);

    (useLocalSearchParams as jest.Mock).mockReturnValue({ project: "kuliah", at: "2" });
    await rerender(<TasksScreen />);

    expect(rowIds()).toEqual(["task-item-t3"]);
  });

  it("ignores a project filter once that project has been deleted", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify(seededTasks()));
    await renderWithProviders(
      <>
        <TasksScreen />
        <DeleteProjectButton id="kerja" />
      </>
    );
    await screen.findByText("Buy milk");
    await fireEvent.press(screen.getByTestId("filter-project"));
    await fireEvent.press(screen.getByTestId("project-option-kerja"));
    await fireEvent.press(screen.getByTestId("filter-sheet-done"));
    expect(rowIds()).toEqual(["task-item-t4"]);

    await fireEvent.press(screen.getByTestId("test-delete-project"));

    expect(rowIds()).toHaveLength(4);
    expect(within(screen.getByTestId("filter-project")).getByText("Project")).toBeTruthy();
  });
});

describe("Tasks tab on a wide tablet", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    (useNow as jest.Mock).mockImplementation(() => new Date());
    (useRouter as jest.Mock).mockReturnValue({ push: mockPush, back: jest.fn(), navigate: jest.fn() });
    (useLocalSearchParams as jest.Mock).mockReturnValue({});
    mockedUseWindowDimensions.mockReturnValue({ width: 1200, height: 800 });
    await AsyncStorage.setItem("tasks", JSON.stringify(seededTasks()));
  });

  it("shows an empty pane until a task is tapped, then opens it beside the list", async () => {
    await renderWithProviders(<TasksScreen />);
    await screen.findByText("Buy milk");
    expect(screen.getByText("Select a task to see its details.")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("task-open-t2"));

    expect(screen.getByDisplayValue("Buy milk")).toBeTruthy();
    expect(screen.getByTestId("task-open-t2").props.accessibilityState).toMatchObject({ selected: true });
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("keeps the task open after saving, so it can be edited again", async () => {
    await renderWithProviders(<TasksScreen />);
    await fireEvent.press(await screen.findByTestId("task-open-t2"));
    await fireEvent.changeText(screen.getByTestId("task-title-input"), "Buy oat milk");
    await fireEvent.press(screen.getByTestId("task-submit"));

    expect(screen.getByText("Task updated")).toBeTruthy();
    expect(screen.getByDisplayValue("Buy oat milk")).toBeTruthy();
  });

  it("clears the pane after deleting the task", async () => {
    await renderWithProviders(<TasksScreen />);
    await fireEvent.press(await screen.findByTestId("task-open-t2"));
    await fireEvent.press(screen.getByTestId("task-delete"));
    await fireEvent.press(screen.getByTestId("confirm-dialog-confirm"));

    expect(screen.getByText("Task deleted")).toBeTruthy();
    expect(screen.getByText("Select a task to see its details.")).toBeTruthy();
    expect(screen.queryByTestId("task-item-t2")).toBeNull();
  });

  it("closes the pane with its close button", async () => {
    await renderWithProviders(<TasksScreen />);
    await fireEvent.press(await screen.findByTestId("task-open-t2"));
    await fireEvent.press(screen.getByTestId("modal-close"));
    expect(screen.getByText("Select a task to see its details.")).toBeTruthy();
  });

  it("opens a task sent from another screen", async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ task: "t3", at: "1" });
    await renderWithProviders(<TasksScreen />);
    expect(await screen.findByDisplayValue("Essay draft")).toBeTruthy();
  });

  it("drops the pane when the window narrows and brings the same task back when it widens", async () => {
    const { rerender } = await renderWithProviders(<TasksScreen />);
    await fireEvent.press(await screen.findByTestId("task-open-t2"));

    mockedUseWindowDimensions.mockReturnValue({ width: 900, height: 1200 });
    await rerender(<TasksScreen />);
    expect(screen.queryByTestId("task-pane")).toBeNull();

    mockedUseWindowDimensions.mockReturnValue({ width: 1200, height: 800 });
    await rerender(<TasksScreen />);
    expect(screen.getByDisplayValue("Buy milk")).toBeTruthy();
  });
});
