import { StyleSheet } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { ChangeBadge } from "./ChangeBadge";
import { StatCard } from "./StatCard";

describe("ChangeBadge", () => {
  it("shows the direction and size of a change", async () => {
    const { rerender } = await render(<ChangeBadge change={{ kind: "up", percent: 33 }} />);
    expect(screen.getByText("↑ +33%")).toBeTruthy();
    await rerender(<ChangeBadge change={{ kind: "down", percent: 20 }} />);
    expect(screen.getByText("↓ −20%")).toBeTruthy();
    await rerender(<ChangeBadge change={{ kind: "same", percent: 0 }} />);
    expect(screen.getByText("0%")).toBeTruthy();
    await rerender(<ChangeBadge change={{ kind: "new" }} />);
    expect(screen.getByText("New")).toBeTruthy();
  });

  it("shows nothing when there is nothing to compare", async () => {
    const result = await render(<ChangeBadge change={{ kind: "none" }} />);
    expect(result.toJSON()).toBeNull();
  });
});

describe("StatCard", () => {
  it("draws the count bold with tightened tracking", async () => {
    await render(<StatCard label="Today" period="day" stat={{ count: 3, change: { kind: "none" } }} testID="stat" />);
    const count = screen.getByText("3");
    expect(StyleSheet.flatten(count.props.style)).toMatchObject({ fontWeight: "700" });
    expect(count.props.className).toContain("tracking-number");
  });

  it("shows the count and reads the whole card as one sentence", async () => {
    await render(
      <StatCard label="This Week" period="week" stat={{ count: 12, change: { kind: "up", percent: 33 } }} testID="card" />
    );
    expect(screen.getByText("12")).toBeTruthy();
    expect(screen.getByTestId("card").props.accessibilityLabel).toBe("This Week, 12 completed, up 33% from last week");
  });

  it("leaves the change out of the sentence when there is none", async () => {
    await render(<StatCard label="Today" period="day" stat={{ count: 0, change: { kind: "none" } }} testID="card" />);
    expect(screen.getByTestId("card").props.accessibilityLabel).toBe("Today, 0 completed");
  });
});
