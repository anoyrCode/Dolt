import { Folder } from "lucide-react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { OptionList } from "./OptionList";

const options = [
  { value: "low", label: "Low" },
  { value: "high", label: "High" },
];

describe("OptionList", () => {
  it("uses checkboxes in multiple mode and marks the selected ones", async () => {
    await render(<OptionList options={options} selected={["high"]} onSelect={jest.fn()} mode="multiple" testID="opt" />);
    const high = screen.getByTestId("opt-high");
    expect(high.props.accessibilityRole).toBe("checkbox");
    expect(high.props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByTestId("opt-low").props.accessibilityState).toMatchObject({ checked: false });
  });

  it("uses radio buttons in single mode", async () => {
    await render(<OptionList options={options} selected={["low"]} onSelect={jest.fn()} mode="single" testID="opt" />);
    expect(screen.getByTestId("opt-low").props.accessibilityRole).toBe("radio");
  });

  it("reports the pressed option", async () => {
    const onSelect = jest.fn();
    await render(<OptionList options={options} selected={[]} onSelect={onSelect} mode="multiple" testID="opt" />);
    await fireEvent.press(screen.getByTestId("opt-low"));
    expect(onSelect).toHaveBeenCalledWith("low");
  });

  it("draws an option's icon in its color instead of a dot", async () => {
    await render(
      <OptionList
        options={[{ value: "coding", label: "Coding", color: "#3B82F6", icon: Folder }]}
        selected={[]}
        onSelect={jest.fn()}
        mode="multiple"
        testID="opt"
      />
    );
    expect(screen.getByTestId("opt-coding-icon", { includeHiddenElements: true }).props.stroke).toBe("#3B82F6");
  });
});
