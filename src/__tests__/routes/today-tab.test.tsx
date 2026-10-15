import { act, fireEvent, screen, within } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import TodayScreen from "../../../app/(tabs)/index";
import type { Task } from "../../types/task";
import { formatTodayHeading, toDateKey } from "../../utils/dateHelpers";
import { useNow } from "../../hooks/useNow";
import { renderWithProviders } from "../../test-utils/renderWithProviders";

jest.mock("expo-router", () => ({ useRouter: jest.fn() }));
jest.mock("../../hooks/useNow", () => ({ useNow: jest.fn(() => new Date()) }));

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

function rowIds(): string[] {
  return screen.queryAllByTestId(/^task-item-/).map((row) => row.props.testID);
}

const doneAt = new Date().toISOString();

describe("Today tab", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    (useNow as jest.Mock).mockImplementation(() => new Date());
    (useRouter as jest.Mock).mockReturnValue({ push: jest.fn(), back: jest.fn() });
    await AsyncStorage.setItem(
      "tasks",
      JSON.stringify([
        buildTask({ id: "a", title: "Study Python", dueDate: dayOffsetKey(0) }),
        buildTask({ id: "b", title: "Fix login bug", dueDate: dayOffsetKey(0), completed: true, completedAt: doneAt }),
        buildTask({ id: "c", title: "Revise schema", dueDate: "2020-01-01" }),
        buildTask({ id: "d", title: "Old done", dueDate: "2020-01-01", completed: true, completedAt: doneAt }),
        buildTask({ id: "e", title: "Tomorrow task", dueDate: dayOffsetKey(1) }),
        buildTask({ id: "f", title: "Someday" }),
      ])
    );
  });

  it("shows a skeleton instead of a blank screen while tasks take a while to load", async () => {
    const getItem = AsyncStorage.getItem as jest.Mock;
    const original = getItem.getMockImplementation()!;
    getItem.mockImplementation((key: string) => (key === "tasks" ? new Promise(() => {}) : original(key)));
    jest.useFakeTimers();
    try {
      await renderWithProviders(<TodayScreen />);
      await act(async () => jest.advanceTimersByTime(200));
      expect(screen.getByTestId("skeleton")).toBeTruthy();
      expect(screen.queryByText("Nothing due today.")).toBeNull();
    } finally {
      jest.useRealTimers();
      getItem.mockImplementation(original);
    }
  });

  it("marks the greeting as the screen's header", async () => {
    await renderWithProviders(<TodayScreen />);
    expect(await screen.findByRole("header", { name: /^Good (morning|afternoon|evening)\.$/ })).toBeTruthy();
  });

  it("lists today's tasks and open overdue ones only", async () => {
    await renderWithProviders(<TodayScreen />);
    await screen.findByText("Study Python");

    expect(rowIds().sort()).toEqual(["task-item-a", "task-item-b", "task-item-c"]);
  });

  it("summarizes today in three cards", async () => {
    await renderWithProviders(<TodayScreen />);
    await screen.findByText("Study Python");
    expect(screen.getByTestId("today-summary-due").props.accessibilityLabel).toBe("2 tasks today");
    expect(screen.getByTestId("today-summary-completed").props.accessibilityLabel).toBe("1 completed");
    expect(screen.getByTestId("today-summary-overdue").props.accessibilityLabel).toBe("1 overdue");
  });

  it("shows the Taskra mark, greeting and cards inside the scrolling list", async () => {
    await renderWithProviders(<TodayScreen />);
    await screen.findByText("Study Python");
    const list = within(screen.getByTestId("task-list"));
    expect(list.getByTestId("brand-mark")).toBeTruthy();
    expect(list.getByRole("header", { name: /^Good (morning|afternoon|evening)\.$/ })).toBeTruthy();
    expect(list.getByTestId("today-summary")).toBeTruthy();
    expect(screen.queryByRole("header", { name: "Today" })).toBeNull();
  });

  it("counts each tab and starts on All", async () => {
    await renderWithProviders(<TodayScreen />);
    await screen.findByText("Study Python");
    expect(screen.getByText("All (3)")).toBeTruthy();
    expect(screen.getByText("To Do (2)")).toBeTruthy();
    expect(screen.getByText("Completed (1)")).toBeTruthy();
    expect(screen.getByTestId("today-filter-all").props.accessibilityState).toMatchObject({ selected: true });
  });

  it("narrows the list to open tasks on To Do and done ones on Completed, hiding Upcoming there", async () => {
    await renderWithProviders(<TodayScreen />);
    await screen.findByText("Study Python");

    await fireEvent.press(screen.getByTestId("today-filter-todo"));
    expect(rowIds()).toEqual(["task-item-c", "task-item-a"]);
    expect(screen.getByTestId("upcoming-e")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("today-filter-completed"));
    expect(rowIds()).toEqual(["task-item-b"]);
    expect(screen.queryByTestId("upcoming")).toBeNull();
  });

  it("says so when Completed has nothing yet", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify([buildTask({ id: "a", title: "Study Python", dueDate: dayOffsetKey(0) })]));
    await renderWithProviders(<TodayScreen />);
    await screen.findByText("Study Python");
    await fireEvent.press(screen.getByTestId("today-filter-completed"));
    expect(screen.getByText("Nothing completed yet today.")).toBeTruthy();
    expect(screen.getByText("Tasks due today show up here once you finish them.")).toBeTruthy();
  });

  // A finished task from an earlier day leaves Today (§11), so the copy must
  // not promise it is under Completed.
  it("keeps its promise when an overdue task from an earlier day is finished on To Do", async () => {
    await AsyncStorage.setItem(
      "tasks",
      JSON.stringify([
        buildTask({ id: "c", title: "Revise schema", dueDate: dayOffsetKey(-1) }),
        buildTask({ id: "b", title: "Fix login bug", dueDate: dayOffsetKey(0), completed: true, completedAt: doneAt }),
      ])
    );
    await renderWithProviders(<TodayScreen />);
    await screen.findByText("Revise schema");
    await fireEvent.press(screen.getByTestId("today-filter-todo"));

    await fireEvent.press(screen.getByTestId("task-checkbox-c"));

    expect(await screen.findByText("All done for today.")).toBeTruthy();
    expect(screen.getByText("Finished tasks due today are under Completed.")).toBeTruthy();
    expect(screen.queryByText("Completed tasks are under Completed.")).toBeNull();
  });

  it("switches To Do to 'All done for today.' when its last task is ticked", async () => {
    await AsyncStorage.setItem(
      "tasks",
      JSON.stringify([
        buildTask({ id: "a", title: "Study Python", dueDate: dayOffsetKey(0) }),
        buildTask({ id: "b", title: "Fix login bug", dueDate: dayOffsetKey(0), completed: true, completedAt: doneAt }),
      ])
    );
    await renderWithProviders(<TodayScreen />);
    await screen.findByText("Study Python");
    await fireEvent.press(screen.getByTestId("today-filter-todo"));

    await fireEvent.press(screen.getByTestId("task-checkbox-a"));

    expect(await screen.findByText("All done for today.")).toBeTruthy();
    expect(screen.getByText("Finished tasks due today are under Completed.")).toBeTruthy();
    expect(rowIds()).toEqual([]);
    expect(screen.getByText("Completed (2)")).toBeTruthy();
  });

  it("drops a leftover Completed choice once Today empties, so Upcoming shows again", async () => {
    await AsyncStorage.setItem(
      "tasks",
      JSON.stringify([
        buildTask({ id: "b", title: "Fix login bug", dueDate: dayOffsetKey(0), completed: true, completedAt: doneAt }),
        buildTask({ id: "e", title: "Later task", dueDate: dayOffsetKey(2) }),
      ])
    );
    const { rerender } = await renderWithProviders(<TodayScreen />);
    await screen.findByText("Fix login bug");
    await fireEvent.press(screen.getByTestId("today-filter-completed"));
    expect(screen.queryByTestId("upcoming")).toBeNull();

    // Midnight: yesterday's finished task leaves Today and nothing else is due.
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    (useNow as jest.Mock).mockReturnValue(tomorrow);
    await rerender(<TodayScreen />);

    expect(await screen.findByText("Nothing due today.")).toBeTruthy();
    expect(screen.getByTestId("upcoming-e")).toBeTruthy();
  });

  it("hides the tabs when nothing is due today", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify([buildTask({ id: "e", title: "Tomorrow task", dueDate: dayOffsetKey(1) })]));
    await renderWithProviders(<TodayScreen />);
    expect(await screen.findByText("Nothing due today.")).toBeTruthy();
    expect(screen.queryByTestId("today-filter-all")).toBeNull();
  });

  it("takes the current day from useNow, so it follows the clock instead of freezing at first render", async () => {
    (useNow as jest.Mock).mockReturnValue(new Date(2026, 0, 15, 9, 0));
    await AsyncStorage.setItem("tasks", JSON.stringify([buildTask({ id: "j", title: "January task", dueDate: "2026-01-15" })]));

    await renderWithProviders(<TodayScreen />);

    expect(await screen.findByText("Thursday, 15 January")).toBeTruthy();
    expect(screen.getByText("Good morning.")).toBeTruthy();
    expect(screen.getByText("January task")).toBeTruthy();
  });

  it("greets and shows today's date", async () => {
    await renderWithProviders(<TodayScreen />);
    expect(await screen.findByText(formatTodayHeading(new Date()))).toBeTruthy();
    expect(screen.getByText(/^Good (morning|afternoon|evening)\.$/)).toBeTruthy();
  });

  it("orders today's list nearest deadline first, with done tasks last", async () => {
    await renderWithProviders(<TodayScreen />);
    await screen.findByText("Study Python");

    expect(rowIds()).toEqual(["task-item-c", "task-item-a", "task-item-b"]);
  });

  it("shows open tasks due later in Upcoming, never in the Today list", async () => {
    await renderWithProviders(<TodayScreen />);
    await screen.findByText("Study Python");

    expect(screen.getByTestId("upcoming-e")).toBeTruthy();
    expect(screen.getByText("Tomorrow")).toBeTruthy();
    expect(screen.queryByTestId("task-item-e")).toBeNull();
    for (const id of ["a", "b", "c", "d", "f"]) {
      expect(screen.queryByTestId(`upcoming-${id}`)).toBeNull();
    }
  });

  it("shows the Upcoming block even when nothing is due today", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify([buildTask({ id: "e", title: "Tomorrow task", dueDate: dayOffsetKey(1) })]));

    await renderWithProviders(<TodayScreen />);

    expect(await screen.findByText("Nothing due today.")).toBeTruthy();
    expect(screen.getByTestId("upcoming-e")).toBeTruthy();
  });
});
