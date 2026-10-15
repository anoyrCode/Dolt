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

  it("draws the unchecked box with a border that stays visible in both themes", async () => {
    await render(<Checkbox checked={false} accessibilityLabel="Mark done" onChange={jest.fn()} testID="cb" />);
    const boxClass = screen.getByTestId("cb-box").props.className;
    expect(boxClass).toContain("border-text-secondary");
    expect(boxClass).toContain("dark:border-text-secondary-dark");
    expect(boxClass).toContain("rounded-md");
    expect(boxClass).toContain("border-[1.5px]");
  });

  it("gives the tap target a full 44x44pt box instead of relying on hitSlop", async () => {
    await render(<Checkbox checked={false} accessibilityLabel="Mark done" onChange={jest.fn()} testID="cb" />);
    expect(screen.getByTestId("cb-target").props.className).toContain("h-11 w-11");
    expect(screen.getByRole("checkbox").props.hitSlop).toBeUndefined();
  });

  it("asks for the opposite value when pressed", async () => {
    const onChange = jest.fn();
    await render(<Checkbox checked={false} accessibilityLabel="Mark done" onChange={onChange} />);
    await fireEvent.press(screen.getByRole("checkbox"));
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("fades the check mark in when checked", async () => {
    await render(<Checkbox checked onChange={jest.fn()} accessibilityLabel="Done" testID="box" />);
    expect(screen.getByTestId("box-check").props.entering).toBeDefined();
  });
});
