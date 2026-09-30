import { fireEvent, render, screen } from "@testing-library/react-native";
import { SegmentedControl } from "./SegmentedControl";

const options = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
];

describe("SegmentedControl", () => {
  it("marks only the chosen segment as selected", async () => {
    await render(
      <SegmentedControl options={options} value="active" onChange={jest.fn()} accessibilityLabel="Status" testID="status" />
    );
    expect(screen.getByTestId("status-active").props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByTestId("status-all").props.accessibilityState).toMatchObject({ selected: false });
  });

  it("reports the pressed segment's value", async () => {
    const onChange = jest.fn();
    await render(
      <SegmentedControl options={options} value="all" onChange={onChange} accessibilityLabel="Status" testID="status" />
    );
    await fireEvent.press(screen.getByTestId("status-active"));
    expect(onChange).toHaveBeenCalledWith("active");
  });
});
