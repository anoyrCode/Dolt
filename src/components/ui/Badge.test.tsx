import { StyleSheet } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { Badge } from "./Badge";

describe("Badge", () => {
  it("shows the label next to a dot in the given color", async () => {
    await render(<Badge label="High" color="#F43F5E" testID="badge" />);
    expect(screen.getByText("High")).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId("badge-dot").props.style).backgroundColor).toBe("#F43F5E");
  });
});
