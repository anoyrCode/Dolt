import { useWindowDimensions } from "react-native";
import { render, screen, within } from "@testing-library/react-native";
import { TodaySummary } from "./TodaySummary";

jest.mock("react-native/Libraries/Utilities/useWindowDimensions");
const mockedUseWindowDimensions = useWindowDimensions as jest.Mock;

beforeEach(() => mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900, scale: 2, fontScale: 1 }));

describe("TodaySummary", () => {
  it("reads each card as one short sentence", async () => {
    await render(<TodaySummary dueToday={8} completedToday={3} overdue={2} />);
    expect(screen.getByTestId("today-summary-due").props.accessibilityLabel).toBe("8 tasks today");
    expect(screen.getByTestId("today-summary-completed").props.accessibilityLabel).toBe("3 completed");
    expect(screen.getByTestId("today-summary-overdue").props.accessibilityLabel).toBe("2 overdue");
    expect(screen.getByText("8")).toBeTruthy();
  });

  it("says 'task today' for one task", async () => {
    await render(<TodaySummary dueToday={1} completedToday={0} overdue={0} />);
    expect(screen.getByText("task today")).toBeTruthy();
  });

  it("tints each icon circle in both themes", async () => {
    await render(<TodaySummary dueToday={0} completedToday={0} overdue={0} />);
    expect(screen.getByTestId("today-summary-due-circle").props.className).toContain("dark:bg-accent-soft-dark");
    expect(screen.getByTestId("today-summary-completed-circle").props.className).toContain("dark:bg-success-soft-dark");
    expect(screen.getByTestId("today-summary-overdue-circle").props.className).toContain("dark:bg-danger-soft-dark");
  });

  it("puts the icon beside the number on a regular phone", async () => {
    await render(<TodaySummary dueToday={0} completedToday={0} overdue={0} />);
    expect(screen.getByTestId("today-summary-due-row").props.className).toContain("flex-row");
  });

  it.each([
    ["a 320pt phone", { width: 320, height: 568, scale: 2, fontScale: 1 }],
    ["large system text", { width: 400, height: 900, scale: 2, fontScale: 1.5 }],
  ])("stacks the icon above the number on %s", async (_case, window) => {
    mockedUseWindowDimensions.mockReturnValue(window);
    await render(<TodaySummary dueToday={12} completedToday={10} overdue={2} />);
    expect(screen.getByTestId("today-summary-due-row").props.className).not.toContain("flex-row");
  });

  // Beside a 32pt icon, "completed" (65px at 13px) gets about 36pt on a 360pt
  // phone and would break mid-word; under the row it gets the card's full width.
  it("gives each label its own line under the icon and number, shrinking it rather than breaking the word", async () => {
    await render(<TodaySummary dueToday={2} completedToday={1} overdue={1} />);
    expect(within(screen.getByTestId("today-summary-completed-row")).queryByText("completed")).toBeNull();
    expect(within(screen.getByTestId("today-summary-completed")).getByText("completed").props).toMatchObject({
      numberOfLines: 1,
      adjustsFontSizeToFit: true,
    });
  });
});
