import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Task } from "../../types/task";
import { renderWithProviders } from "../../test-utils/renderWithProviders";
import { TaskEditor } from "./TaskEditor";

const task: Task = {
  id: "t1",
  title: "Design dashboard",
  completed: false,
  priority: "high",
  projectId: "coding",
  createdAt: "2026-09-20T01:00:00.000Z",
  completedAt: null,
};

async function storedTitle() {
  return JSON.parse((await AsyncStorage.getItem("tasks")) as string)[0].title;
}

describe("TaskEditor", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await AsyncStorage.setItem("tasks", JSON.stringify([task]));
  });

  it("stays open after saving in the tablet pane, and can save again", async () => {
    const onClose = jest.fn();
    await renderWithProviders(<TaskEditor taskId="t1" afterSave="stay" onClose={onClose} />);

    await fireEvent.changeText(await screen.findByDisplayValue("Design dashboard"), "Design dashboard v2");
    await fireEvent.press(screen.getByTestId("task-submit"));
    await waitFor(async () => expect(await storedTitle()).toBe("Design dashboard v2"));
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByDisplayValue("Design dashboard v2")).toBeTruthy();

    await fireEvent.changeText(screen.getByTestId("task-title-input"), "Design dashboard v3");
    await fireEvent.press(screen.getByTestId("task-submit"));
    await waitFor(async () => expect(await storedTitle()).toBe("Design dashboard v3"));
  });

  it("closes after saving when used as the phone modal", async () => {
    const onClose = jest.fn();
    await renderWithProviders(<TaskEditor taskId="t1" afterSave="close" onClose={onClose} />);
    await fireEvent.press(await screen.findByTestId("task-submit"));
    expect(onClose).toHaveBeenCalled();
  });

  it("closes after a confirmed delete", async () => {
    const onClose = jest.fn();
    await renderWithProviders(<TaskEditor taskId="t1" afterSave="stay" onClose={onClose} />);
    await fireEvent.press(await screen.findByTestId("task-delete"));
    await fireEvent.press(screen.getByTestId("confirm-dialog-confirm"));
    expect(onClose).toHaveBeenCalled();
  });
});
