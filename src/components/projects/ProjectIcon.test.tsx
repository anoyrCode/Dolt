import { render, screen } from "@testing-library/react-native";
import { ProjectIcon } from "./ProjectIcon";

describe("ProjectIcon", () => {
  it("draws the catalog icon in the project's color", async () => {
    await render(<ProjectIcon icon="Code2" color="#3B82F6" testID="icon" />);
    const icon = screen.getByTestId("icon", { includeHiddenElements: true });
    expect(icon.props.className).toContain("lucide-code-xml");
    expect(icon.props.stroke).toBe("#3B82F6");
  });

  it("draws a folder for an icon name it doesn't know", async () => {
    await render(<ProjectIcon icon="Mystery" color="#22C55E" testID="icon" />);
    expect(screen.getByTestId("icon", { includeHiddenElements: true }).props.className).toContain("lucide-folder");
  });
});
