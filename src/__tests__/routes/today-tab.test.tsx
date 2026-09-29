import { screen } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import TodayScreen from "../../../app/(tabs)/index";
import type { Task } from "../../types/task";
import { formatTodayHeading, toDateKey } from "../../utils/dateHelpers";
import { renderWithProviders } from "../../test-utils/renderWithProviders";

jest.mock("expo-router", () => ({ useRouter: jest.fn() }));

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

const doneAt = new Date().toISOString();

describe("Today tab", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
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

  it("lists today's tasks and open overdue ones only", async () => {
    await renderWithProviders(<TodayScreen />);

    expect(await screen.findByText("Study Python")).toBeTruthy();
    expect(screen.getByText("Fix login bug")).toBeTruthy();
    expect(screen.getByText("Revise schema")).toBeTruthy();
    expect(screen.queryByText("Old done")).toBeNull();
    expect(screen.queryByText("Tomorrow task")).toBeNull();
    expect(screen.queryByText("Someday")).toBeNull();
  });

  it("summarizes today's progress", async () => {
    await renderWithProviders(<TodayScreen />);
    expect(await screen.findByText("2 tasks today · 1 completed")).toBeTruthy();
  });

  it("greets and shows today's date", async () => {
    await renderWithProviders(<TodayScreen />);
    expect(await screen.findByText(formatTodayHeading(new Date()))).toBeTruthy();
    expect(screen.getByText(/^Good (morning|afternoon|evening)\.$/)).toBeTruthy();
  });
});
