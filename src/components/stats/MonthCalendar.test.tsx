import { StyleSheet } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { contributionColors } from "../../theme/colors";
import { buildMonthCalendar } from "../../utils/contributionHelpers";
import { MonthCalendar } from "./MonthCalendar";

const weeks = buildMonthCalendar(
  new Map([
    ["2026-09-28", 6],
    ["2026-09-03", 1],
  ]),
  new Date(2026, 8, 30, 14, 0)
);

describe("MonthCalendar", () => {
  it("shows each day's number on its shade, in a color readable on it, and reports taps", async () => {
    const onSelect = jest.fn();
    await render(<MonthCalendar weeks={weeks} selectedKey={null} onSelect={onSelect} />);

    expect(StyleSheet.flatten(screen.getByTestId("month-day-2026-09-28").props.style).backgroundColor).toBe(
      contributionColors.light.cells[4]
    );
    expect(StyleSheet.flatten(screen.getByText("28").props.style).color).toBe(contributionColors.light.text[4]);

    await fireEvent.press(screen.getByTestId("month-day-2026-09-03"));

    expect(onSelect).toHaveBeenCalledWith("2026-09-03");
  });

  it("labels days for screen readers and leaves other months' days out", async () => {
    await render(<MonthCalendar weeks={weeks} selectedKey={null} onSelect={jest.fn()} />);
    expect(screen.getByTestId("month-day-2026-09-03").props.accessibilityLabel).toBe("September 3, 2026, 1 task completed");
    expect(screen.queryByTestId("month-day-2026-08-31")).toBeNull();
    expect(screen.getAllByText(/^\d+$/)).toHaveLength(30);
  });

  it("shows days still to come in a readable grey instead of fading them", async () => {
    const midMonth = buildMonthCalendar(new Map(), new Date(2026, 8, 15, 14, 0));
    await render(<MonthCalendar weeks={midMonth} selectedKey={null} onSelect={jest.fn()} />);
    expect(StyleSheet.flatten(screen.getByText("16").props.style).color).toBe(contributionColors.light.futureText);
    expect(screen.getByTestId("month-day-2026-09-16").props.className).not.toContain("opacity-50");
  });
});
