import { StyleSheet } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { StreaksPanel } from "./StreaksPanel";

const now = new Date(2026, 8, 30, 14, 0);

function days(...keys: string[]): Map<string, number> {
  return new Map(keys.map((key) => [key, 1]));
}

describe("StreaksPanel", () => {
  it("shows the current streak and the longest one with its dates", async () => {
    await render(
      <StreaksPanel
        counts={days("2026-09-03", "2026-09-04", "2026-09-05", "2026-09-06", "2026-09-07", "2026-09-29", "2026-09-30")}
        now={now}
      />
    );
    expect(screen.getByTestId("current-streak").props.accessibilityLabel).toBe("Current streak, 2 days");
    expect(screen.getByTestId("longest-streak").props.accessibilityLabel).toBe("Longest streak, 5 days, Sep 3 – Sep 7");
    expect(screen.getByText("You've completed a task today. Keep it going!")).toBeTruthy();
  });

  it("nudges to keep a streak alive when nothing is done yet today", async () => {
    await render(<StreaksPanel counts={days("2026-09-28", "2026-09-29")} now={now} />);
    expect(screen.getByText("Complete a task today to keep your 2-day streak.")).toBeTruthy();
  });

  it("invites starting a streak when there is none, using 'day' for one", async () => {
    await render(<StreaksPanel counts={days("2026-09-20")} now={now} />);
    expect(screen.getByText("Complete a task to start a streak.")).toBeTruthy();
    expect(screen.getByTestId("current-streak").props.accessibilityLabel).toBe("Current streak, 0 days");
    expect(screen.getByTestId("longest-streak").props.accessibilityLabel).toBe("Longest streak, 1 day, Sep 20");
  });

  it("shows the last 14 days, lighting active ones and outlining today", async () => {
    await render(<StreaksPanel counts={days("2026-09-17", "2026-09-30")} now={now} />);
    expect(screen.getByTestId("streak-strip").props.accessibilityLabel).toBe("Last 14 days: active on 2 days");
    expect(StyleSheet.flatten(screen.getByTestId("streak-day-2026-09-30").props.style)).toMatchObject({ borderWidth: 2 });
    expect(StyleSheet.flatten(screen.getByTestId("streak-day-2026-09-29").props.style).borderWidth).toBeUndefined();
  });
});
