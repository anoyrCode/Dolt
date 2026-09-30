import { CodeXml, Folder, House } from "lucide-react-native";
import { defaultProjects } from "../data/seedData";
import { contrastRatio } from "../test-utils/contrast";
import { DEFAULT_PROJECT_ICON, PROJECT_COLORS, PROJECT_ICONS, getProjectIcon } from "./projectCatalog";

describe("project catalog", () => {
  it("offers 20 icons with unique stored names, including every seeded project's icon", () => {
    const names = PROJECT_ICONS.map((option) => option.name);
    expect(names).toHaveLength(20);
    expect(new Set(names).size).toBe(20);
    for (const project of defaultProjects) {
      expect(names).toContain(project.icon);
    }
    expect(names).toContain(DEFAULT_PROJECT_ICON);
  });

  it("resolves stored names to icons, including the seeded Code2 and the Home icon", () => {
    expect(getProjectIcon("Code2")).toBe(CodeXml);
    expect(getProjectIcon("House")).toBe(House);
  });

  it("falls back to the Folder icon for a name it doesn't know", () => {
    expect(getProjectIcon("NotAnIcon")).toBe(Folder);
  });

  it("offers the spec's 10 colors in order, starting with the seeded projects' colors", () => {
    expect(PROJECT_COLORS.map(({ name, hex }) => ({ name, hex }))).toEqual([
      { name: "Green", hex: "#22C55E" },
      { name: "Blue", hex: "#3B82F6" },
      { name: "Purple", hex: "#A855F7" },
      { name: "Orange", hex: "#F97316" },
      { name: "Teal", hex: "#14B8A6" },
      { name: "Cyan", hex: "#06B6D4" },
      { name: "Indigo", hex: "#6366F1" },
      { name: "Pink", hex: "#EC4899" },
      { name: "Amber", hex: "#F59E0B" },
      { name: "Slate", hex: "#64748B" },
    ]);
    expect(defaultProjects.map((project) => project.color)).toEqual(PROJECT_COLORS.slice(0, 4).map((c) => c.hex));
  });

  it("gives every color a check mark that stands out on it (≥3:1)", () => {
    for (const color of PROJECT_COLORS) {
      expect(contrastRatio(color.hex, color.checkColor)).toBeGreaterThanOrEqual(3);
    }
  });
});
