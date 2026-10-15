import { fireEvent, render, screen } from "@testing-library/react-native";
import { TextField } from "./TextField";

describe("TextField", () => {
  it("turns its border accent while focused and back when blurred", async () => {
    await render(<TextField accessibilityLabel="Title" testID="field" />);
    const field = () => screen.getByTestId("field");
    expect(field().props.className).toContain("dark:border-border-dark");
    await fireEvent(field(), "focus");
    expect(field().props.className).toContain("dark:border-accent-dark");
    expect(field().props.className).not.toContain("border-border");
    await fireEvent(field(), "blur");
    expect(field().props.className).toContain("dark:border-border-dark");
  });

  it("still reports focus and blur to the caller", async () => {
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    await render(<TextField accessibilityLabel="Title" onFocus={onFocus} onBlur={onBlur} testID="field" />);
    await fireEvent(screen.getByTestId("field"), "focus");
    await fireEvent(screen.getByTestId("field"), "blur");
    expect(onFocus).toHaveBeenCalled();
    expect(onBlur).toHaveBeenCalled();
  });

  it("is 48pt tall on one line and a taller box when multiline", async () => {
    const { rerender } = await render(<TextField accessibilityLabel="Title" testID="field" />);
    expect(screen.getByTestId("field").props.className).toContain("min-h-12");
    await rerender(<TextField accessibilityLabel="Description" multiline testID="field" />);
    expect(screen.getByTestId("field").props.className).toContain("min-h-24");
    expect(screen.getByTestId("field").props.className).not.toContain("min-h-12");
  });
});
