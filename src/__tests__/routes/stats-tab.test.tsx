import { fireEvent, screen } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import StatsScreen from "../../../app/(tabs)/stats";
import type { Task } from "../../types/task";
import { renderWithProviders } from "../../test-utils/renderWithProviders";

jest.mock("../../hooks/useNow", () => ({ useNow: jest.fn(() => new Date(2026, 8, 30, 14, 0)) }));

function doneAt(id: string, date: Date): Task {
  return {
    id,
    title: id,
    completed: true,
    priority: "medium",
    projectId: "coding",
    createdAt: "2026-09-01T00:00:00.000Z",
    completedAt: date.toISOString(),
  };
}

describe("Stats tab", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("marks the title as the screen's header", async () => {
    await renderWithProviders(<StatsScreen />);
    expect(await screen.findByRole("header", { name: "Productivity" })).toBeTruthy();
  });

  it("opens on Overview with numbers from the stored tasks", async () => {
    await AsyncStorage.setItem(
      "tasks",
      JSON.stringify([doneAt("today", new Date(2026, 8, 30, 9, 0)), doneAt("yesterday", new Date(2026, 8, 29, 9, 0))])
    );
    await renderWithProviders(<StatsScreen />);

    expect((await screen.findByTestId("stat-today")).props.accessibilityLabel).toBe("Today, 1 completed, same as yesterday");
    expect(screen.getByTestId("stats-section-overview").props.accessibilityState).toMatchObject({ selected: true });
  });

  it("switches between Overview, Insights and Streaks, keeping the Insights period", async () => {
    await AsyncStorage.setItem(
      "tasks",
      JSON.stringify([doneAt("today", new Date(2026, 8, 30, 9, 0)), doneAt("yesterday", new Date(2026, 8, 29, 9, 0))])
    );
    await renderWithProviders(<StatsScreen />);
    await screen.findByTestId("stat-today");

    await fireEvent.press(screen.getByTestId("stats-section-insights"));
    expect(screen.getByTestId("insights-period-week").props.accessibilityState).toMatchObject({ selected: true });
    await fireEvent.press(screen.getByTestId("insights-period-month"));

    await fireEvent.press(screen.getByTestId("stats-section-streaks"));
    expect(screen.getByTestId("current-streak").props.accessibilityLabel).toBe("Current streak, 2 days");

    await fireEvent.press(screen.getByTestId("stats-section-insights"));
    expect(screen.getByTestId("insights-period-month").props.accessibilityState).toMatchObject({ selected: true });
  });

  it("shows the empty activity message when nothing is finished yet", async () => {
    await renderWithProviders(<StatsScreen />);
    expect(await screen.findByText("Complete a task to see your activity here.")).toBeTruthy();
  });

  it("shows the load error instead of stats when tasks can't be read", async () => {
    const getItem = AsyncStorage.getItem as jest.Mock;
    const original = getItem.getMockImplementation()!;
    getItem.mockImplementation(async (key: string) => {
      if (key === "tasks") throw new Error("storage unavailable");
      return original(key);
    });
    try {
      await renderWithProviders(<StatsScreen />);
      expect(await screen.findByText("Couldn't load your tasks. Close the app and open it again.")).toBeTruthy();
      expect(screen.queryByTestId("stat-today")).toBeNull();
    } finally {
      getItem.mockImplementation(original);
    }
  });
});
