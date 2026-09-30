import { StyleSheet } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { defaultProjects } from "../../data/seedData";
import { ProjectBars } from "./ProjectBars";

const rows = [
  { project: defaultProjects[0], count: 12 }, // Personal
  { project: defaultProjects[1], count: 6 }, // Coding
  { project: defaultProjects[3], count: 0 }, // Kerja
];

function fill(projectId: string) {
  return StyleSheet.flatten(screen.getByTestId(`project-bars-${projectId}-fill`).props.style);
}

describe("ProjectBars", () => {
  it("draws each project's bar in its color, relative to the busiest project", async () => {
    await render(<ProjectBars rows={rows} />);
    expect(fill("personal")).toMatchObject({ width: "100%", backgroundColor: "#22C55E" });
    expect(fill("coding")).toMatchObject({ width: "50%", backgroundColor: "#3B82F6" });
    expect(fill("kerja").width).toBe("0%");
  });

  it("labels each row with its project and count", async () => {
    await render(<ProjectBars rows={rows} />);
    expect(screen.getByTestId("project-bars-coding").props.accessibilityLabel).toBe("Coding, 6 tasks completed");
    expect(screen.getByTestId("project-bars-kerja").props.accessibilityLabel).toBe("Kerja, No tasks completed");
    expect(screen.getByText("12")).toBeTruthy();
  });
});
