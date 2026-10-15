import { Keyboard, StyleSheet } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { toDateKey } from "../../utils/dateHelpers";
import { DateTimeField } from "./DateTimeField";

describe("DateTimeField", () => {
  it("is as tall as the text fields (48pt), outranking Touchable's inline 44pt minimum", async () => {
    await render(<DateTimeField mode="date" label="Due Date" placeholder="No date" onChange={jest.fn()} testID="due" />);
    expect(StyleSheet.flatten(screen.getByTestId("due").props.style).minHeight).toBe(48);
  });

  it("shows the placeholder and no picker when no value is set", async () => {
    await render(<DateTimeField mode="date" label="Due Date" placeholder="No date" onChange={jest.fn()} testID="due" />);
    expect(screen.getByText("No date")).toBeTruthy();
    expect(screen.queryByTestId("due-picker")).toBeNull();
  });

  it("shows a set date formatted for reading", async () => {
    await render(
      <DateTimeField mode="date" label="Due Date" placeholder="No date" value="2026-09-30" onChange={jest.fn()} testID="due" />
    );
    expect(screen.getByText("Sep 30, 2026")).toBeTruthy();
  });

  it("opens a date picker and reports the picked day as a date key", async () => {
    const onChange = jest.fn();
    await render(<DateTimeField mode="date" label="Due Date" placeholder="No date" onChange={onChange} testID="due" />);
    await fireEvent.press(screen.getByTestId("due"));
    await fireEvent.press(screen.getByTestId("due-picker"));
    expect(onChange).toHaveBeenCalledWith("2026-09-30");
  });

  it("reports the picked time as HH:MM in time mode", async () => {
    const onChange = jest.fn();
    await render(<DateTimeField mode="time" label="Time" placeholder="No time" onChange={onChange} testID="time" />);
    await fireEvent.press(screen.getByTestId("time"));
    await fireEvent.press(screen.getByTestId("time-picker"));
    expect(onChange).toHaveBeenCalledWith("20:05");
  });

  it("closes the inline picker when Done is pressed", async () => {
    await render(<DateTimeField mode="date" label="Due Date" placeholder="No date" onChange={jest.fn()} testID="due" />);
    await fireEvent.press(screen.getByTestId("due"));
    await fireEvent.press(screen.getByTestId("due-done"));
    expect(screen.queryByTestId("due-picker")).toBeNull();
  });

  it("commits the day the spinner shows when Done is pressed without scrolling", async () => {
    const onChange = jest.fn();
    await render(<DateTimeField mode="date" label="Due Date" placeholder="No date" onChange={onChange} testID="due" />);
    await fireEvent.press(screen.getByTestId("due"));
    await fireEvent.press(screen.getByTestId("due-done"));
    expect(onChange).toHaveBeenCalledWith(toDateKey(new Date()));
  });

  it("commits the time the spinner shows when Done is pressed without scrolling", async () => {
    const onChange = jest.fn();
    await render(<DateTimeField mode="time" label="Time" placeholder="No time" onChange={onChange} testID="time" />);
    await fireEvent.press(screen.getByTestId("time"));
    await fireEvent.press(screen.getByTestId("time-done"));
    expect(onChange).toHaveBeenCalledWith(expect.stringMatching(/^\d{2}:\d{2}$/));
  });

  it("keeps an already-set value when Done is pressed without scrolling", async () => {
    const onChange = jest.fn();
    await render(
      <DateTimeField mode="date" label="Due Date" placeholder="No date" value="2026-09-30" onChange={onChange} testID="due" />
    );
    await fireEvent.press(screen.getByTestId("due"));
    await fireEvent.press(screen.getByTestId("due-done"));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("closes the keyboard when the picker opens, so it can't cover the picker", async () => {
    const dismiss = jest.spyOn(Keyboard, "dismiss");
    await render(<DateTimeField mode="date" label="Due Date" placeholder="No date" onChange={jest.fn()} testID="due" />);
    await fireEvent.press(screen.getByTestId("due"));
    expect(dismiss).toHaveBeenCalled();
    dismiss.mockRestore();
  });

  it("leaves the value alone when the picker is dismissed", async () => {
    const onChange = jest.fn();
    await render(<DateTimeField mode="date" label="Due Date" placeholder="No date" onChange={onChange} testID="due" />);
    await fireEvent.press(screen.getByTestId("due"));
    await fireEvent(screen.getByTestId("due-picker"), "longPress");
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByTestId("due-picker")).toBeNull();
  });

  it("clears a set value", async () => {
    const onChange = jest.fn();
    await render(
      <DateTimeField mode="date" label="Due Date" placeholder="No date" value="2026-09-30" onChange={onChange} testID="due" />
    );
    await fireEvent.press(screen.getByTestId("due-clear"));
    expect(onChange).toHaveBeenCalledWith(undefined);
  });

  it("doesn't open while disabled", async () => {
    await render(
      <DateTimeField mode="time" label="Time" placeholder="Set a date first" disabled onChange={jest.fn()} testID="time" />
    );
    await fireEvent.press(screen.getByTestId("time"));
    expect(screen.queryByTestId("time-picker")).toBeNull();
  });
});
