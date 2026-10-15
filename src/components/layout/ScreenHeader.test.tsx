import { StyleSheet } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { ScreenHeader } from "./ScreenHeader";

describe("ScreenHeader", () => {
  it("marks the page title as the screen's header and draws it bold", async () => {
    await render(<ScreenHeader title="Tasks" />);
    const title = screen.getByRole("header", { name: "Tasks" });
    expect(StyleSheet.flatten(title.props.style)).toMatchObject({ fontWeight: "700" });
    expect(title.props.className).toContain("text-3xl");
    expect(title.props.className).toContain("tracking-title");
  });

  it("shows the line under the title only when given one", async () => {
    const { rerender } = await render(<ScreenHeader title="Productivity" subtitle="Track your progress and stay consistent." />);
    expect(screen.getByText("Track your progress and stay consistent.")).toBeTruthy();
    await rerender(<ScreenHeader title="Settings" />);
    expect(screen.queryByText("Track your progress and stay consistent.")).toBeNull();
  });
});
