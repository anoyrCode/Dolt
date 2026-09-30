import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { buildYearWeeks, describeDay } from "../../utils/contributionHelpers";
import { ContributionGrid } from "./ContributionGrid";

// Pass-through spy, so the test can count how many squares rebuild their label.
jest.mock("../../utils/contributionHelpers", () => {
  const actual = jest.requireActual("../../utils/contributionHelpers");
  return { ...actual, describeDay: jest.fn(actual.describeDay) };
});

const weeks = buildYearWeeks(
  new Map([
    ["2026-09-28", 5],
    ["2026-09-29", 1],
  ]),
  2026,
  new Date(2026, 8, 30, 14, 0)
);

function Harness() {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  return <ContributionGrid weeks={weeks} selectedKey={selectedKey} onSelect={setSelectedKey} testID="grid" />;
}

describe("ContributionGrid redraws", () => {
  it("redraws only the squares whose selection changed when a day is tapped", async () => {
    await render(<Harness />);
    const describeDaySpy = describeDay as jest.Mock;
    describeDaySpy.mockClear();

    await fireEvent.press(screen.getByTestId("grid-2026-09-28"));
    await fireEvent.press(screen.getByTestId("grid-2026-09-29"));

    // First tap changes one square (Sep 28); the second changes two (Sep 28 and Sep 29).
    expect(describeDaySpy).toHaveBeenCalledTimes(3);
  });
});
