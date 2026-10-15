import { Folder } from "lucide-react-native";
import { StyleSheet } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { Badge } from "./Badge";

describe("Badge", () => {
  it("shows the label next to a dot in the given color", async () => {
    await render(<Badge label="High" color="#F43F5E" testID="badge" />);
    expect(screen.getByText("High")).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId("badge-dot").props.style).backgroundColor).toBe("#F43F5E");
  });

  it("sets its label at the 13px metadata size", async () => {
    await render(<Badge label="High" color="#F43F5E" testID="badge" />);
    expect(screen.getByText("High").props.className).toContain("text-[13px]");
  });

  it("draws an icon in the given color instead of the dot when one is given", async () => {
    await render(<Badge label="Coding" color="#3B82F6" icon={Folder} testID="badge" />);
    expect(screen.getByTestId("badge-icon", { includeHiddenElements: true }).props.stroke).toBe("#3B82F6");
    expect(screen.queryByTestId("badge-dot")).toBeNull();
  });
});
