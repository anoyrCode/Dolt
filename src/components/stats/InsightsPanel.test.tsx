import { useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react-native";
import type { Task } from "../../types/task";
import { buildDailyCounts } from "../../utils/contributionHelpers";
import { InsightsPanel, type InsightPeriod } from "./InsightsPanel";

const now = new Date(2026, 8, 30, 14, 0); // Wednesday

function doneAt(id: string, date: Date): Task {
  return {
    id,
    title: id,
    completed: true,
    priority: "medium",
    projectId: "personal",
    createdAt: "2026-01-01T00:00:00.000Z",
    completedAt: date.toISOString(),
  };
}

const tasks: Task[] = [
  doneAt("today-1", new Date(2026, 8, 30, 9, 10)),
  doneAt("today-2", new Date(2026, 8, 30, 9, 40)),
  doneAt("mon-1", new Date(2026, 8, 28, 8, 0)),
  doneAt("mon-2", new Date(2026, 8, 28, 9, 0)),
  doneAt("mon-3", new Date(2026, 8, 28, 10, 0)),
  doneAt("mid-sep", new Date(2026, 8, 14, 9, 0)),
  doneAt("march", new Date(2026, 2, 3, 9, 0)),
  { ...doneAt("open", new Date(2026, 8, 1)), completed: false, completedAt: null },
];

function Harness() {
  const [period, setPeriod] = useState<InsightPeriod>("week");
  return <InsightsPanel tasks={tasks} counts={buildDailyCounts(tasks)} now={now} period={period} onPeriodChange={setPeriod} />;
}

describe("InsightsPanel", () => {
  it("opens on this week's bars", async () => {
    await render(<Harness />);
    expect(screen.getByTestId("insights-period-week").props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByTestId("week-bar-Mon").props.accessibilityLabel).toBe("Monday, 3 tasks completed");
    expect(screen.getByText("5 completed this week")).toBeTruthy();
  });

  it("shows today's total and hourly bars on Day", async () => {
    await render(<Harness />);
    await fireEvent.press(screen.getByTestId("insights-period-day"));
    expect(screen.getByTestId("day-total").props.children).toBe("2 tasks");
    expect(screen.getByTestId("hour-bar-9").props.accessibilityLabel).toBe("09:00, 2 tasks completed");
  });

  it("shows this month's total, average and best day with a tappable calendar on Month", async () => {
    await render(<Harness />);
    await fireEvent.press(screen.getByTestId("insights-period-month"));
    expect(screen.getByTestId("month-total").props.accessibilityLabel).toBe("Total Completed, 6");
    expect(screen.getByTestId("month-average").props.accessibilityLabel).toBe("Average / Day, 0.2");
    expect(screen.getByTestId("month-best").props.accessibilityLabel).toBe("Best Day, 3, Sep 28");

    await fireEvent.press(screen.getByTestId("month-day-2026-09-28"));

    expect(screen.getByText("September 28, 2026 · 3 tasks completed")).toBeTruthy();
  });

  it("shows the whole year with month labels and a one-line summary on Year", async () => {
    await render(<Harness />);
    await fireEvent.press(screen.getByTestId("insights-period-year"));
    expect(screen.getByText("Jan", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText("2026: 7 tasks completed on 4 days")).toBeTruthy();
    expect(screen.getByTestId("year-grid-2026-03-03")).toBeTruthy();
  });

  it("always ends with the all-time Productivity Summary", async () => {
    await render(<Harness />);
    expect(screen.getByTestId("summary-total").props.accessibilityLabel).toBe("Total Completed, 7");
    expect(screen.getByTestId("summary-average").props.accessibilityLabel).toBe("Average / Day, 0.0");
    expect(screen.getByTestId("summary-best").props.accessibilityLabel).toBe("Best Day, 3, Sep 28");
    expect(screen.getByTestId("summary-rate").props.accessibilityLabel).toBe("Completion Rate, 88%, of all tasks");
  });

  it("keeps the weekday labels in place while the year scrolls", async () => {
    await render(<Harness />);
    await fireEvent.press(screen.getByTestId("insights-period-year"));
    expect(screen.getByTestId("year-grid-row-labels", { includeHiddenElements: true })).toBeTruthy();
    expect(
      within(screen.getByTestId("year-scroll")).queryByTestId("year-grid-row-labels", { includeHiddenElements: true })
    ).toBeNull();
  });
});
