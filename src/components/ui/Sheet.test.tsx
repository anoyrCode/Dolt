import { StyleSheet, Text } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Sheet } from "./Sheet";

describe("Sheet", () => {
  it("renders nothing while hidden", async () => {
    await render(
      <Sheet visible={false} title="Priority" onClose={jest.fn()}>
        <Text>Body</Text>
      </Sheet>
    );
    expect(screen.queryByText("Body")).toBeNull();
  });

  it("shows its title and scrollable content while visible", async () => {
    await render(
      <Sheet visible title="Priority" onClose={jest.fn()}>
        <Text>Body</Text>
      </Sheet>
    );
    expect(screen.getByText("Priority")).toBeTruthy();
    expect(screen.getByText("Body")).toBeTruthy();
    expect(screen.getByTestId("sheet-scroll")).toBeTruthy();
  });

  it("closes when the backdrop is pressed", async () => {
    const onClose = jest.fn();
    await render(
      <Sheet visible title="Priority" onClose={onClose}>
        <Text>Body</Text>
      </Sheet>
    );
    await fireEvent.press(screen.getByTestId("sheet-backdrop"));
    expect(onClose).toHaveBeenCalled();
  });

  it("pads its bottom for the device's safe area", async () => {
    const insetsMock = useSafeAreaInsets as jest.Mock;
    const original = insetsMock.getMockImplementation()!;
    insetsMock.mockImplementation(() => ({ top: 0, right: 0, bottom: 34, left: 0 }));
    try {
      await render(
        <Sheet visible title="Priority" onClose={jest.fn()}>
          <Text>Body</Text>
        </Sheet>
      );
      expect(StyleSheet.flatten(screen.getByTestId("sheet").props.style).paddingBottom).toBe(50);
    } finally {
      insetsMock.mockImplementation(original);
    }
  });

  it("renders a footer under the content", async () => {
    await render(
      <Sheet visible title="Priority" onClose={jest.fn()} footer={<Text>Done</Text>}>
        <Text>Body</Text>
      </Sheet>
    );
    expect(screen.getByText("Done")).toBeTruthy();
  });

  it("slides its panel up from the bottom", async () => {
    await render(
      <Sheet visible title="Priority" onClose={jest.fn()}>
        <Text>Body</Text>
      </Sheet>
    );
    const panel = screen.getByTestId("sheet-panel");
    expect(panel.props.entering).toBeDefined();
    expect(StyleSheet.flatten(panel.props.style).maxHeight).toBe("70%");
  });
});
