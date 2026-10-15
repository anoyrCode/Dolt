import { Folder } from "lucide-react-native";
import { Keyboard, StyleSheet } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Dropdown } from "./Dropdown";

const options = [
  { value: "personal", label: "Personal", color: "#22C55E" },
  { value: "coding", label: "Coding", color: "#3B82F6" },
];

describe("Dropdown", () => {
  it("is as tall as the text fields (48pt), outranking Touchable's inline 44pt minimum", async () => {
    await render(<Dropdown label="Project" value="personal" options={options} onChange={jest.fn()} />);
    expect(StyleSheet.flatten(screen.getByTestId("dropdown").props.style).minHeight).toBe(48);
  });

  it("shows the selected option's label", async () => {
    await render(<Dropdown label="Project" value="personal" options={options} onChange={jest.fn()} testID="project" />);
    expect(screen.getByText("Personal")).toBeTruthy();
    expect(screen.queryByTestId("project-option-coding")).toBeNull();
  });

  it("lists every option once opened", async () => {
    await render(<Dropdown label="Project" value="personal" options={options} onChange={jest.fn()} testID="project" />);
    await fireEvent.press(screen.getByTestId("project"));
    expect(screen.getByTestId("project-option-personal")).toBeTruthy();
    expect(screen.getByTestId("project-option-coding")).toBeTruthy();
  });

  it("closes the keyboard when it opens, so the sheet isn't hidden behind it", async () => {
    const dismiss = jest.spyOn(Keyboard, "dismiss");
    await render(<Dropdown label="Project" value="personal" options={options} onChange={jest.fn()} testID="project" />);
    await fireEvent.press(screen.getByTestId("project"));
    expect(dismiss).toHaveBeenCalled();
    dismiss.mockRestore();
  });

  it("reports the chosen value and closes", async () => {
    const onChange = jest.fn();
    await render(<Dropdown label="Project" value="personal" options={options} onChange={onChange} testID="project" />);
    await fireEvent.press(screen.getByTestId("project"));
    await fireEvent.press(screen.getByTestId("project-option-coding"));
    expect(onChange).toHaveBeenCalledWith("coding");
    expect(screen.queryByTestId("project-option-coding")).toBeNull();
  });

  it("lists its options in a scrollable sheet, so long project lists still fit", async () => {
    await render(<Dropdown label="Project" value="personal" options={options} onChange={jest.fn()} testID="project" />);
    await fireEvent.press(screen.getByTestId("project"));
    expect(screen.getByTestId("project-sheet-scroll")).toBeTruthy();
  });

  it("shows option icons, on the button and in the list, and marks the chosen option as checked", async () => {
    const withIcons = options.map((option) => ({ ...option, icon: Folder }));
    await render(<Dropdown label="Project" value="personal" options={withIcons} onChange={jest.fn()} testID="project" />);
    expect(screen.getByTestId("project-icon", { includeHiddenElements: true }).props.stroke).toBe("#22C55E");

    await fireEvent.press(screen.getByTestId("project"));

    expect(screen.getByTestId("project-option-coding-icon", { includeHiddenElements: true }).props.stroke).toBe("#3B82F6");
    const chosen = screen.getByTestId("project-option-personal");
    expect(chosen.props.accessibilityRole).toBe("radio");
    expect(chosen.props.accessibilityState).toMatchObject({ checked: true });
  });
});
