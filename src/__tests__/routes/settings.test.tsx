import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import SettingsScreen from "../../../app/(tabs)/settings";
import { ThemeProvider } from "../../hooks/useAppTheme";
import type { Task } from "../../types/task";
import { renderWithProviders } from "../../test-utils/renderWithProviders";

jest.mock("expo-router", () => ({ useRouter: jest.fn() }));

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

function renderSettings() {
  return renderWithProviders(
    <ThemeProvider>
      <SettingsScreen />
    </ThemeProvider>
  );
}

describe("Settings", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ push: mockPush });
  });

  it("doesn't show '0 tasks' while tasks are still loading", async () => {
    const getItem = AsyncStorage.getItem as jest.Mock;
    const original = getItem.getMockImplementation()!;
    getItem.mockImplementation((key: string) => (key === "tasks" ? new Promise(() => {}) : original(key)));
    jest.useFakeTimers();
    try {
      await renderSettings();
      await act(async () => jest.advanceTimersByTime(200));
      expect(screen.queryByText("0 tasks")).toBeNull();
      expect(screen.getByTestId("skeleton")).toBeTruthy();
    } finally {
      jest.useRealTimers();
      getItem.mockImplementation(original);
    }
  });

  it("marks the title as the screen's header", async () => {
    await renderSettings();
    expect(await screen.findByRole("header", { name: "Settings" })).toBeTruthy();
  });

  it("follows the system theme until another is chosen, and saves the choice", async () => {
    await renderSettings();
    expect(screen.getByTestId("theme-system").props.accessibilityState).toMatchObject({ selected: true });

    await fireEvent.press(screen.getByTestId("theme-dark"));

    expect(screen.getByTestId("theme-dark").props.accessibilityState).toMatchObject({ selected: true });
    await waitFor(async () => expect(await AsyncStorage.getItem("theme-override")).toBe("dark"));
  });

  it("shows a previously saved theme choice", async () => {
    await AsyncStorage.setItem("theme-override", "light");
    await renderSettings();
    await waitFor(() =>
      expect(screen.getByTestId("theme-light").props.accessibilityState).toMatchObject({ selected: true })
    );
  });

  it("lists every project with its number of open tasks", async () => {
    await AsyncStorage.setItem(
      "tasks",
      JSON.stringify([
        buildTask({ id: "a", projectId: "coding" }),
        buildTask({ id: "b", projectId: "coding" }),
        buildTask({ id: "c", projectId: "coding", completed: true, completedAt: "2026-09-29T01:00:00.000Z" }),
        buildTask({ id: "d", projectId: "kuliah" }),
      ])
    );
    await renderSettings();

    await waitFor(() =>
      expect(screen.getByTestId("project-row-coding").props.accessibilityLabel).toBe("Coding, 2 tasks")
    );
    expect(screen.getByTestId("project-row-kuliah").props.accessibilityLabel).toBe("Kuliah, 1 task");
    expect(screen.getByTestId("project-row-personal").props.accessibilityLabel).toBe("Personal, 0 tasks");
    expect(screen.getByText("2 tasks")).toBeTruthy();
  });

  it("opens the editor for a project", async () => {
    await renderSettings();
    await fireEvent.press(await screen.findByTestId("project-row-coding"));
    expect(mockPush).toHaveBeenCalledWith("/project/coding");
  });

  it("opens a blank editor for New project", async () => {
    await renderSettings();
    await fireEvent.press(await screen.findByTestId("new-project"));
    expect(mockPush).toHaveBeenCalledWith("/project/new");
  });

  it("opens one editor for a double tap", async () => {
    await renderSettings();
    await fireEvent.press(await screen.findByTestId("project-row-coding"));
    await fireEvent.press(screen.getByTestId("project-row-coding"));
    expect(mockPush).toHaveBeenCalledTimes(1);
  });
});
