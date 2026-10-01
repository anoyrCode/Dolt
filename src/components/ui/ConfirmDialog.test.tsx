import { Keyboard, Text } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { ConfirmDialog } from "./ConfirmDialog";

function renderDialog(overrides: Partial<Parameters<typeof ConfirmDialog>[0]> = {}) {
  const props = {
    visible: true,
    title: "Delete this task?",
    message: "This action cannot be undone.",
    confirmLabel: "Delete",
    destructive: true,
    onConfirm: jest.fn(),
    onCancel: jest.fn(),
    ...overrides,
  };
  return render(<ConfirmDialog {...props} />).then(() => props);
}

describe("ConfirmDialog", () => {
  it("renders nothing while hidden", async () => {
    await renderDialog({ visible: false });
    expect(screen.queryByText("Delete this task?")).toBeNull();
  });

  it("shows the title and message while visible", async () => {
    await renderDialog();
    expect(screen.getByText("Delete this task?")).toBeTruthy();
    expect(screen.getByText("This action cannot be undone.")).toBeTruthy();
  });

  it("calls onCancel, not onConfirm, when Cancel is pressed", async () => {
    const props = await renderDialog();
    await fireEvent.press(screen.getByTestId("confirm-dialog-cancel"));
    expect(props.onCancel).toHaveBeenCalled();
    expect(props.onConfirm).not.toHaveBeenCalled();
  });

  it("calls onConfirm when the confirm button is pressed", async () => {
    const props = await renderDialog();
    await fireEvent.press(screen.getByTestId("confirm-dialog-confirm"));
    expect(props.onConfirm).toHaveBeenCalled();
  });

  it("shows extra content between the message and the buttons", async () => {
    await renderDialog({ children: <Text>Pick a project</Text> });
    expect(screen.getByText("Pick a project")).toBeTruthy();
  });

  it("closes the keyboard when it opens, so on iOS the dialog isn't hidden behind it", async () => {
    const dismiss = jest.spyOn(Keyboard, "dismiss");
    try {
      const props = await renderDialog({ visible: false });
      expect(dismiss).not.toHaveBeenCalled();

      await screen.rerender(<ConfirmDialog {...props} visible />);

      expect(dismiss).toHaveBeenCalled();
    } finally {
      dismiss.mockRestore();
    }
  });

  it("lets its buttons wrap onto a new line instead of running off a narrow card", async () => {
    await renderDialog();
    expect(screen.getByTestId("confirm-dialog-actions").props.className).toContain("flex-wrap");
  });
});
