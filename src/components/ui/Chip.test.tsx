import { fireEvent, render, screen } from "@testing-library/react-native";
import { Chip } from "./Chip";

describe("Chip", () => {
  it("shows its label and reports presses", async () => {
    const onPress = jest.fn();
    await render(<Chip label="Priority" active={false} onPress={onPress} accessibilityLabel="Priority filter" testID="chip" />);
    expect(screen.getByText("Priority")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("chip"));
    expect(onPress).toHaveBeenCalled();
  });

  it("exposes whether it is active", async () => {
    await render(<Chip label="High" active onPress={jest.fn()} accessibilityLabel="Priority filter" testID="chip" />);
    expect(screen.getByTestId("chip").props.accessibilityState).toMatchObject({ selected: true });
  });

  it("shows a clear button when active that clears without opening the chip", async () => {
    const onPress = jest.fn();
    const onClear = jest.fn();
    await render(
      <Chip label="High" active onPress={onPress} onClear={onClear} accessibilityLabel="Priority filter" testID="chip" />
    );
    await fireEvent.press(screen.getByTestId("chip-clear"));
    expect(onClear).toHaveBeenCalled();
    expect(onPress).not.toHaveBeenCalled();
  });

  it("never shows a clear button while inactive", async () => {
    await render(
      <Chip label="Priority" active={false} onPress={jest.fn()} onClear={jest.fn()} accessibilityLabel="Priority filter" testID="chip" />
    );
    expect(screen.queryByTestId("chip-clear")).toBeNull();
  });

  it("tints an active chip in both themes", async () => {
    await render(<Chip label="High" active onPress={jest.fn()} accessibilityLabel="Priority filter" testID="chip" />);
    expect(screen.getByTestId("chip-frame").props.className).toContain("dark:bg-accent-soft-dark");
  });

  it("sits on the surface with a dark label while inactive", async () => {
    await render(<Chip label="Priority" active={false} onPress={jest.fn()} accessibilityLabel="Priority filter" testID="chip" />);
    expect(screen.getByTestId("chip-frame").props.className).toContain("dark:bg-surface-dark");
    expect(screen.getByText("Priority").props.className).toContain("text-text-primary");
  });
});
