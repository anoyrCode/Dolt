import { StyleSheet } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { contributionColors } from "../../theme/colors";
import { buildRecentWeeks, buildYearWeeks, monthLabelsForWeeks } from "../../utils/contributionHelpers";
import { CellCaption } from "./CellCaption";
import { ContributionGrid, ContributionLegend } from "./ContributionGrid";

const now = new Date(2026, 8, 30, 14, 0);
const counts = new Map([
  ["2026-09-28", 5],
  ["2026-09-29", 1],
]);

function background(testID: string) {
  return StyleSheet.flatten(screen.getByTestId(testID).props.style).backgroundColor;
}

describe("ContributionGrid", () => {
  it("shades each day by how many tasks were completed, leaving out days not drawn", async () => {
    await render(<ContributionGrid weeks={buildRecentWeeks(counts, now)} selectedKey={null} onSelect={jest.fn()} testID="grid" />);
    expect(background("grid-2026-09-28")).toBe(contributionColors.light.cells[3]);
    expect(background("grid-2026-09-29")).toBe(contributionColors.light.cells[1]);
    expect(background("grid-2026-09-30")).toBe(contributionColors.light.cells[0]);
    expect(screen.queryByTestId("grid-2026-10-01")).toBeNull();
  });

  it("labels each day for screen readers, marks the chosen one and reports taps", async () => {
    const onSelect = jest.fn();
    await render(
      <ContributionGrid weeks={buildRecentWeeks(counts, now)} selectedKey="2026-09-28" onSelect={onSelect} testID="grid" />
    );
    const monday = screen.getByTestId("grid-2026-09-28");
    expect(monday.props.accessibilityLabel).toBe("September 28, 2026, 5 tasks completed");
    expect(monday.props.accessibilityState).toMatchObject({ selected: true });

    await fireEvent.press(screen.getByTestId("grid-2026-09-29"));

    expect(onSelect).toHaveBeenCalledWith("2026-09-29");
  });

  it("draws future days in a year grid without letting them be picked", async () => {
    const onSelect = jest.fn();
    await render(<ContributionGrid weeks={buildYearWeeks(counts, 2026, now)} selectedKey={null} onSelect={onSelect} testID="grid" />);
    const tomorrow = screen.getByTestId("grid-2026-10-01");
    expect(tomorrow.props.accessibilityRole).toBeUndefined();

    await fireEvent.press(tomorrow);

    expect(onSelect).not.toHaveBeenCalled();
  });

  it("shows month and weekday labels, hidden from screen readers since each square names its date", async () => {
    const weeks = buildYearWeeks(counts, 2026, now);
    await render(
      <ContributionGrid weeks={weeks} selectedKey={null} onSelect={jest.fn()} monthLabels={monthLabelsForWeeks(weeks)} testID="grid" />
    );
    expect(screen.getByText("Jan", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText("Dec", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText("M", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByText("Jan")).toBeNull();
    expect(screen.queryByText("M")).toBeNull();
  });

  it("shrinks its squares to fit a narrow card when asked to fit", async () => {
    await render(<ContributionGrid weeks={buildRecentWeeks(counts, now)} selectedKey={null} onSelect={jest.fn()} fit testID="grid" />);
    await fireEvent(screen.getByTestId("grid"), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 250, height: 120 } } });
    expect(StyleSheet.flatten(screen.getByTestId("grid-2026-09-28").props.style).width).toBe(11);
  });

  it("keeps its full size when it isn't asked to fit", async () => {
    await render(<ContributionGrid weeks={buildRecentWeeks(counts, now)} selectedKey={null} onSelect={jest.fn()} testID="grid" />);
    await fireEvent(screen.getByTestId("grid"), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 250, height: 120 } } });
    expect(StyleSheet.flatten(screen.getByTestId("grid-2026-09-28").props.style).width).toBe(14);
  });

  it("keeps its tiny labels at a fixed size, so large system text can't push them out of line with the squares", async () => {
    const weeks = buildYearWeeks(counts, 2026, now);
    await render(
      <ContributionGrid weeks={weeks} selectedKey={null} onSelect={jest.fn()} monthLabels={monthLabelsForWeeks(weeks)} testID="grid" />
    );
    expect(screen.getByText("M", { includeHiddenElements: true }).props.allowFontScaling).toBe(false);
    expect(screen.getByText("Jan", { includeHiddenElements: true }).props.allowFontScaling).toBe(false);
  });
});

describe("CellCaption", () => {
  it("hints to tap until a day is chosen, then describes that day", async () => {
    const { rerender } = await render(<CellCaption dateKey={null} count={0} />);
    expect(screen.getByText("Tap a square to see that day.")).toBeTruthy();

    await rerender(<CellCaption dateKey="2026-09-28" count={5} />);

    expect(screen.getByText("September 28, 2026 · 5 tasks completed")).toBeTruthy();
  });
});

describe("ContributionLegend", () => {
  it("explains the shades from less to more", async () => {
    await render(<ContributionLegend />);
    expect(screen.getByText("Less")).toBeTruthy();
    expect(screen.getByText("More")).toBeTruthy();
  });
});
