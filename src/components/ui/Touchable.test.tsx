import { StyleSheet, Text } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Touchable } from "./Touchable";

function flat() {
  return StyleSheet.flatten(screen.getByTestId("touch").props.style);
}

async function renderTouchable(extra: Partial<Parameters<typeof Touchable>[0]> = {}) {
  const onPress = jest.fn();
  await render(
    <Touchable accessibilityRole="button" accessibilityLabel="Save" onPress={onPress} testID="touch" {...extra}>
      <Text>Save</Text>
    </Touchable>
  );
  return onPress;
}

describe("Touchable", () => {
  it("is at least 44×44pt, keeps its role and label, and reports presses", async () => {
    const onPress = await renderTouchable();
    expect(flat()).toMatchObject({ minWidth: 44, minHeight: 44 });
    await fireEvent.press(screen.getByRole("button", { name: "Save" }));
    expect(onPress).toHaveBeenCalled();
  });

  it("lets dense grids opt out of the minimum size", async () => {
    await renderTouchable({ compact: true });
    expect(flat().minHeight).toBeUndefined();
    expect(flat().minWidth).toBeUndefined();
  });

  it("dims while pressed and recovers on release", async () => {
    await renderTouchable();
    await fireEvent(screen.getByTestId("touch"), "pressIn");
    expect(flat().opacity).toBe(0.7);
    await fireEvent(screen.getByTestId("touch"), "pressOut");
    expect(flat().opacity).toBeUndefined();
  });

  it("draws an accent outline while a keyboard has focus on it", async () => {
    await renderTouchable();
    await fireEvent(screen.getByTestId("touch"), "focus");
    expect(flat()).toMatchObject({ outlineWidth: 2, outlineColor: "#2563EB" });
    await fireEvent(screen.getByTestId("touch"), "blur");
    expect(flat().outlineWidth).toBeUndefined();
  });

  it("keeps styles passed in", async () => {
    await renderTouchable({ style: { backgroundColor: "#FFFFFF" } });
    expect(flat().backgroundColor).toBe("#FFFFFF");
  });

  it("still calls the handlers it is given for press and focus events", async () => {
    const onPressIn = jest.fn();
    const onFocus = jest.fn();
    await renderTouchable({ onPressIn, onFocus });
    await fireEvent(screen.getByTestId("touch"), "pressIn");
    await fireEvent(screen.getByTestId("touch"), "focus");
    expect(onPressIn).toHaveBeenCalled();
    expect(onFocus).toHaveBeenCalled();
  });
});
