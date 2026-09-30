import { contrastRatio } from "../test-utils/contrast";
import { colors, contributionColors, projectColors, priorityColors } from "./colors";

describe("theme colors", () => {
  it("defines a light and dark background, and dark is not pure black", () => {
    expect(colors.light.background).toBe("#FAFAFA");
    expect(colors.dark.background).toBe("#0F0F10");
    expect(colors.dark.background).not.toBe("#000000");
  });

  it("defines exactly one accent color per mode", () => {
    expect(colors.light.accent).toBe("#2563EB");
    expect(colors.dark.accent).toBe("#3B82F6");
  });

  it("defines a color for every default project", () => {
    expect(Object.keys(projectColors).sort()).toEqual(
      ["coding", "kerja", "kuliah", "personal"].sort()
    );
  });

  it("defines a color for every priority level", () => {
    expect(Object.keys(priorityColors).sort()).toEqual(
      ["high", "low", "medium", "urgent"].sort()
    );
  });
});

describe("contribution shades", () => {
  it.each(["light", "dark"] as const)("step clearly away from 'none' and keep every day number readable (%s)", (scheme) => {
    const { cells, text, futureText } = contributionColors[scheme];
    expect(contrastRatio(cells[0], cells[1])).toBeGreaterThanOrEqual(1.2);
    cells.forEach((cell, level) => expect(contrastRatio(cell, text[level])).toBeGreaterThanOrEqual(4.5));
    expect(contrastRatio(cells[0], futureText)).toBeGreaterThanOrEqual(4.5);
  });
});
