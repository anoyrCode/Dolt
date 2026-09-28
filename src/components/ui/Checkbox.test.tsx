import { fireEvent, render, screen } from "@testing-library/react-native";
import { Checkbox } from "./Checkbox";

describe("Checkbox", () => {
  it("exposes its checked state and label to screen readers", async () => {
    await render(<Checkbox checked accessibilityLabel="Mark done" onChange={jest.fn()} />);
    expect(screen.getByRole("checkbox", { name: "Mark done" }).props.accessibilityState).toMatchObject({
      checked: true,
    });
  });

  it("reports an unchecked state", async () => {
    await render(<Checkbox checked={false} accessibilityLabel="Mark done" onChange={jest.fn()} />);
    expect(screen.getByRole("checkbox").props.accessibilityState).toMatchObject({ checked: false });
  });

  it("asks for the opposite value when pressed", async () => {
    const onChange = jest.fn();
    await render(<Checkbox checked={false} accessibilityLabel="Mark done" onChange={onChange} />);
    await fireEvent.press(screen.getByRole("checkbox"));
    expect(onChange).toHaveBeenCalledWith(true);
  });
});
