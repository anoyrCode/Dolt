import { fireEvent, render, screen } from "@testing-library/react-native";
import { PROJECT_ICONS } from "../../theme/projectCatalog";
import { IconPicker } from "./IconPicker";

describe("IconPicker", () => {
  it("offers every catalog icon as a radio button, with only the chosen one checked", async () => {
    await render(<IconPicker value="Heart" color="#EC4899" onChange={jest.fn()} />);
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(PROJECT_ICONS.length);
    expect(screen.getByTestId("icon-option-Heart").props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByTestId("icon-option-Star").props.accessibilityState).toMatchObject({ checked: false });
    expect(screen.getByTestId("icon-option-Heart").props.accessibilityLabel).toBe("Heart");
  });

  it("draws the icons in the chosen color", async () => {
    await render(<IconPicker value="Heart" color="#EC4899" onChange={jest.fn()} />);
    expect(screen.getByTestId("icon-option-Star-icon", { includeHiddenElements: true }).props.stroke).toBe("#EC4899");
  });

  it("reports the pressed icon's stored name", async () => {
    const onChange = jest.fn();
    await render(<IconPicker value="Heart" color="#EC4899" onChange={onChange} />);
    await fireEvent.press(screen.getByTestId("icon-option-Code2"));
    expect(onChange).toHaveBeenCalledWith("Code2");
  });

  it("marks the Folder icon for a stored icon it doesn't know, matching what the app shows", async () => {
    await render(<IconPicker value="Mystery" color="#22C55E" onChange={jest.fn()} />);
    expect(screen.getByTestId("icon-option-Folder").props.accessibilityState).toMatchObject({ checked: true });
  });
});
