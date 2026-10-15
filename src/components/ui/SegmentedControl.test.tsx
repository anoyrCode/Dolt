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

  it("tints the chosen segment on a muted track in both themes", async () => {
    await render(
      <SegmentedControl options={options} value="active" onChange={jest.fn()} accessibilityLabel="Status" testID="status" />
    );
    expect(screen.getByTestId("status-track").props.className).toContain("dark:bg-muted-dark");
    expect(screen.getByText("Active").props.className).toContain("dark:text-accent-soft-fg-dark");
    expect(screen.getByText("All").props.className).toContain("dark:text-text-on-muted-dark");
  });

  it("reports the pressed segment's value", async () => {
    const onChange = jest.fn();
    await render(
      <SegmentedControl options={options} value="all" onChange={onChange} accessibilityLabel="Status" testID="status" />
    );
    await fireEvent.press(screen.getByTestId("status-active"));
    expect(onChange).toHaveBeenCalledWith("active");
  });

  it("keeps each label on one line, shrinking it on a narrow screen instead of breaking a word", async () => {
    await render(
      <SegmentedControl
        options={[...options, { value: "completed", label: "Completed" }]}
        value="completed"
        onChange={jest.fn()}
        accessibilityLabel="Status"
        testID="status"
      />
    );
    expect(screen.getByText("Completed").props).toMatchObject({ numberOfLines: 1, adjustsFontSizeToFit: true });
  });
});
