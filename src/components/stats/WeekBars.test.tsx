import { StyleSheet } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { buildWeekdayBars } from "../../utils/contributionHelpers";
import { HourBars } from "./HourBars";
import { SummaryGrid } from "./SummaryGrid";
import { WeekBars } from "./WeekBars";

describe("WeekBars", () => {
  it("draws a bar per weekday relative to the busiest day, with days to come left empty", async () => {
    const days = buildWeekdayBars(
      new Map([
        ["2026-09-28", 4],
        ["2026-09-29", 2],
      ]),
      new Date(2026, 8, 30, 14, 0)
    );
    await render(<WeekBars days={days} />);

    const width = (label: string) => StyleSheet.flatten(screen.getByTestId(`week-bar-${label}-fill`).props.style).width;
    expect([width("Mon"), width("Tue"), width("Wed"), width("Thu")]).toEqual(["100%", "50%", "0%", "0%"]);
    expect(screen.getByTestId("week-bar-Mon").props.accessibilityLabel).toBe("Monday, 4 tasks completed");
    expect(screen.getByTestId("week-bar-Thu").props.accessibilityLabel).toBe("Thursday, upcoming");
  });
});

describe("HourBars", () => {
  it("draws 24 hourly bars, labels them and dims the hours still to come", async () => {
    const hours = Array.from({ length: 24 }, (_, hour) => (hour === 9 ? 2 : 0));
    await render(<HourBars hours={hours} currentHour={14} />);

    expect(screen.getAllByTestId(/^hour-bar-\d+$/)).toHaveLength(24);
    expect(screen.getByTestId("hour-bar-9").props.accessibilityLabel).toBe("09:00, 2 tasks completed");
    expect(screen.getByTestId("hour-bar-15").props.className).toContain("opacity-40");
    expect(screen.getByTestId("hour-bar-14").props.className).not.toContain("opacity-40");
    expect(screen.getByText("18")).toBeTruthy();
  });
});

describe("SummaryGrid", () => {
  it("shows each figure with its label and reads them out together", async () => {
    await render(
      <SummaryGrid
        items={[
          { label: "Total Completed", value: "42", testID: "total" },
          { label: "Best Day", value: "5", detail: "Sep 14", testID: "best" },
        ]}
      />
    );
    expect(screen.getByText("42")).toBeTruthy();
    expect(screen.getByTestId("best").props.accessibilityLabel).toBe("Best Day, 5, Sep 14");
  });
});
