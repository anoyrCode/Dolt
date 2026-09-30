import { fireEvent, render, screen } from "@testing-library/react-native";
import { ColorPicker } from "./ColorPicker";

describe("ColorPicker", () => {
  it("offers the 10 colors as radio buttons named by color", async () => {
    await render(<ColorPicker value="#F97316" onChange={jest.fn()} />);
    expect(screen.getAllByRole("radio")).toHaveLength(10);
    const orange = screen.getByTestId("color-option-orange");
    expect(orange.props.accessibilityLabel).toBe("Orange");
    expect(orange.props.accessibilityState).toMatchObject({ checked: true });
  });

  it("marks only the chosen color with a check, matching hex case-insensitively", async () => {
    await render(<ColorPicker value="#f97316" onChange={jest.fn()} />);
    expect(screen.getByTestId("color-option-orange-check", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByTestId("color-option-blue-check", { includeHiddenElements: true })).toBeNull();
  });

  it("reports the pressed color's hex", async () => {
    const onChange = jest.fn();
    await render(<ColorPicker value="#F97316" onChange={onChange} />);
    await fireEvent.press(screen.getByTestId("color-option-teal"));
    expect(onChange).toHaveBeenCalledWith("#14B8A6");
  });

  it("draws the check mark in a color that shows on the chosen swatch", async () => {
    await render(<ColorPicker value="#F59E0B" onChange={jest.fn()} />);
    expect(screen.getByTestId("color-option-amber-check", { includeHiddenElements: true }).props.stroke).toBe("#18181B");
  });
});
