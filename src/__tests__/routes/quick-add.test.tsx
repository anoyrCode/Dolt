import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import QuickAddScreen from "../../../app/quick-add";
import { renderWithProviders } from "../../test-utils/renderWithProviders";

jest.mock("expo-router", () => ({ useRouter: jest.fn() }));

const mockBack = jest.fn();

async function readStored() {
  const raw = await AsyncStorage.getItem("tasks");
  return raw === null ? null : JSON.parse(raw);
}

function settle(ms = 20) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

describe("Quick Add route", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ back: mockBack, push: jest.fn() });
  });

  it("confirms with a 'Task created' toast", async () => {
    await renderWithProviders(<QuickAddScreen />);
    await fireEvent.changeText(await screen.findByTestId("task-title-input"), "Buy milk");
    await fireEvent.press(screen.getByTestId("task-submit"));
    expect(screen.getByText("Task created")).toBeTruthy();
  });

  it("marks the modal title as a header", async () => {
    await renderWithProviders(<QuickAddScreen />);
    expect(await screen.findByRole("header", { name: "Add Task" })).toBeTruthy();
  });

  it("creates the task and closes", async () => {
    await renderWithProviders(<QuickAddScreen />);
    await fireEvent.changeText(await screen.findByTestId("task-title-input"), "Buy milk");
    await fireEvent.press(screen.getByTestId("task-submit"));

    expect(mockBack).toHaveBeenCalled();
    await waitFor(async () =>
      expect(await readStored()).toEqual([
        expect.objectContaining({ title: "Buy milk", projectId: "personal", completed: false, completedAt: null }),
      ])
    );
  });

  it("doesn't create anything or close without a title", async () => {
    await renderWithProviders(<QuickAddScreen />);
    await fireEvent.press(await screen.findByTestId("task-submit"));
    await settle();

    expect(mockBack).not.toHaveBeenCalled();
    expect(await readStored()).toBeNull();
  });

  it("closes without creating anything when dismissed", async () => {
    await renderWithProviders(<QuickAddScreen />);
    await screen.findByTestId("task-title-input");
    await fireEvent.press(screen.getByTestId("modal-close"));
    await settle();

    expect(mockBack).toHaveBeenCalled();
    expect(await readStored()).toBeNull();
  });

  it("shows an inline error instead of the form when storage can't be read", async () => {
    // Both providers read storage on mount, so fail every read (not just the
    // next one), then put the mock's real in-memory implementation back.
    const getItemMock = AsyncStorage.getItem as jest.Mock;
    const realGetItem = getItemMock.getMockImplementation()!;
    getItemMock.mockImplementation(async () => {
      throw new Error("storage unavailable");
    });

    try {
      await renderWithProviders(<QuickAddScreen />);

      expect(await screen.findByText("Couldn't load your tasks. Close the app and open it again.")).toBeTruthy();
      expect(screen.queryByTestId("task-title-input")).toBeNull();
    } finally {
      getItemMock.mockImplementation(realGetItem);
    }
  });
});
