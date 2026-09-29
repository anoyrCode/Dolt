import { fireEvent, render, screen } from "@testing-library/react-native";
import { DateTimeField } from "./DateTimeField";

describe("DateTimeField", () => {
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

  it("leaves the value alone when the picker is dismissed", async () => {
    const onChange = jest.fn();
    await render(<DateTimeField mode="date" label="Due Date" placeholder="No date" onChange={onChange} testID="due" />);
    await fireEvent.press(screen.getByTestId("due"));
    await fireEvent(screen.getByTestId("due-picker"), "longPress");
    expect(onChange).not.toHaveBeenCalled();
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
