import { StyleSheet } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Plus } from "lucide-react-native";
import { Button } from "./Button";

describe("Button", () => {
  it("shows a semibold label and runs its action", async () => {
    const onPress = jest.fn();
    await render(<Button label="Create Task" onPress={onPress} testID="submit" />);
    expect(StyleSheet.flatten(screen.getByText("Create Task").props.style)).toMatchObject({ fontWeight: "600" });
    await fireEvent.press(screen.getByTestId("submit"));
    expect(onPress).toHaveBeenCalled();
  });

  it("is 48pt tall, outranking Touchable's inline 44pt minimum", async () => {
    await render(<Button label="Create Task" onPress={jest.fn()} testID="submit" />);
    expect(StyleSheet.flatten(screen.getByTestId("submit").props.style).minHeight).toBe(48);
  });

  it("is named by its label unless given a spoken label", async () => {
    const { rerender } = await render(<Button label="Create Task" onPress={jest.fn()} />);
    expect(screen.getByRole("button", { name: "Create Task" })).toBeTruthy();
    await rerender(<Button label="Add task" accessibilityLabel="Quick add task" onPress={jest.fn()} />);
    expect(screen.getByRole("button", { name: "Quick add task" })).toBeTruthy();
  });

  it("ignores presses and says so while disabled", async () => {
    const onPress = jest.fn();
    await render(<Button label="Save" onPress={onPress} disabled testID="save" />);
    await fireEvent.press(screen.getByTestId("save"));
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByTestId("save").props.accessibilityState).toMatchObject({ disabled: true });
  });

  it("draws an optional icon before the label", async () => {
    await render(<Button label="Add task" icon={Plus} onPress={jest.fn()} />);
    expect(screen.getByTestId("button-icon", { includeHiddenElements: true })).toBeTruthy();
  });
});
