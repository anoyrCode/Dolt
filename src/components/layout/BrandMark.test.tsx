import { StyleSheet } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { BrandMark } from "./BrandMark";

describe("BrandMark", () => {
  it("reads as Taskra and is not a control", async () => {
    await render(<BrandMark />);
    expect(screen.getByTestId("brand-mark").props.accessibilityLabel).toBe("Taskra");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("sets the wordmark bold", async () => {
    await render(<BrandMark />);
    expect(StyleSheet.flatten(screen.getByText("Taskra").props.style)).toMatchObject({ fontWeight: "700" });
  });
});
