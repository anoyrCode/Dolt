import { contrastRatio } from "../test-utils/contrast";
import { colors, contributionColors, projectColors, priorityColors } from "./colors";

describe("theme colors", () => {
  it("defines a light and dark background, and dark is not pure black", () => {
    expect(colors.light.background).toBe("#F7F8FA");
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

describe("tints", () => {
  it.each(["light", "dark"] as const)("keep text and icons readable on the new surfaces (%s)", (scheme) => {
    const c = colors[scheme];
    expect(contrastRatio(c.textSecondary, c.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(c.accentSoftFg, c.accentSoft)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(c.textOnMuted, c.muted)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(c.success, c.successSoft)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(c.danger, c.dangerSoft)).toBeGreaterThanOrEqual(3);
  });

  it.each(["light", "dark"] as const)("make the active tint stand apart from the muted track and the surface (%s)", (scheme) => {
    const c = colors[scheme];
    const minimum = scheme === "light" ? 1.08 : 1.3;
    expect(contrastRatio(c.accentSoft, c.muted)).toBeGreaterThanOrEqual(minimum);
    expect(contrastRatio(c.accentSoft, c.surface)).toBeGreaterThanOrEqual(1.2);
  });

  it("keeps white button text readable on the button fill used in both themes", () => {
    expect(contrastRatio("#FFFFFF", colors.light.accent)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("Tailwind tokens", () => {
  const tailwindColors = require("../../tailwind.config.js").theme.extend.colors;
  const pairs: [string, keyof typeof colors.light][] = [
    ["bg", "background"],
    ["surface", "surface"],
    ["border", "border"],
    ["muted", "muted"],
    ["text-primary", "textPrimary"],
    ["text-secondary", "textSecondary"],
    ["text-on-muted", "textOnMuted"],
    ["accent", "accent"],
    ["accent-soft", "accentSoft"],
    ["accent-soft-fg", "accentSoftFg"],
    ["success", "success"],
    ["success-soft", "successSoft"],
    ["danger", "danger"],
    ["danger-soft", "dangerSoft"],
  ];

  it.each(pairs)("keeps the %s class in step with colors.%s", (token, key) => {
    expect(tailwindColors[token]).toEqual({ DEFAULT: colors.light[key], dark: colors.dark[key] });
  });
});
