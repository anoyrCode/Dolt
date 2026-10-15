import { StyleSheet, useWindowDimensions } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { ScreenHeader } from "./ScreenHeader";

jest.mock("react-native/Libraries/Utilities/useWindowDimensions");
const mockedUseWindowDimensions = useWindowDimensions as jest.Mock;

beforeEach(() => mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900, scale: 2, fontScale: 1 }));

describe("ScreenHeader", () => {
  it("shows the Taskra mark above the title on a phone", async () => {
    await render(<ScreenHeader title="Tasks" />);
    expect(screen.getByTestId("brand-mark")).toBeTruthy();
  });

  it("leaves the mark to the sidebar on a tablet, also after rotating", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 900, height: 1200, scale: 2, fontScale: 1 });
    const { rerender } = await render(<ScreenHeader title="Tasks" />);
    expect(screen.queryByTestId("brand-mark")).toBeNull();
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900, scale: 2, fontScale: 1 });
    await rerender(<ScreenHeader title="Tasks" />);
    expect(screen.getAllByTestId("brand-mark")).toHaveLength(1);
  });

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
