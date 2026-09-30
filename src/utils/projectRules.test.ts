import { defaultProjects } from "../data/seedData";
import { PROJECT_COLORS } from "../theme/projectCatalog";
import type { Project } from "../types/project";
import type { Task } from "../types/task";
import { countOpenTasksByProject, pickDefaultColor, validateProjectName } from "./projectRules";

function task(overrides: Partial<Task>): Task {
  return {
    id: "t",
    title: "T",
    completed: false,
    priority: "medium",
    projectId: "personal",
    createdAt: "2026-09-01T00:00:00.000Z",
    completedAt: null,
    ...overrides,
  };
}

describe("validateProjectName", () => {
  it("requires a name that isn't just spaces", () => {
    expect(validateProjectName("   ", defaultProjects)).toBe("Name is required");
  });

  it("allows 30 characters, measured after trimming, but not 31", () => {
    expect(validateProjectName(`  ${"a".repeat(30)}  `, defaultProjects)).toBeNull();
    expect(validateProjectName("a".repeat(31), defaultProjects)).toBe("Name can be at most 30 characters");
  });

  it("rejects another project's name, ignoring case and surrounding spaces", () => {
    expect(validateProjectName("  coding ", defaultProjects)).toBe("A project with that name already exists");
  });

  it("lets a project keep its own name, even in a different case, while editing", () => {
    expect(validateProjectName("CODING", defaultProjects, "coding")).toBeNull();
  });

  it("still rejects a different project's name while editing", () => {
    expect(validateProjectName("Kuliah", defaultProjects, "coding")).toBe("A project with that name already exists");
  });
});

describe("pickDefaultColor", () => {
  it("picks the first catalog color no project uses", () => {
    expect(pickDefaultColor(defaultProjects)).toBe("#14B8A6");
  });

  it("falls back to the first color once every color is taken", () => {
    const everyColor: Project[] = PROJECT_COLORS.map((color, index) => ({
      id: `p${index}`,
      name: color.name,
      icon: "Folder",
      color: color.hex.toLowerCase(),
    }));
    expect(pickDefaultColor(everyColor)).toBe("#22C55E");
  });
});

describe("countOpenTasksByProject", () => {
  it("counts only unfinished tasks, per project", () => {
    const counts = countOpenTasksByProject([
      task({ id: "a", projectId: "coding" }),
      task({ id: "b", projectId: "coding" }),
      task({ id: "c", projectId: "coding", completed: true, completedAt: "2026-09-29T01:00:00.000Z" }),
      task({ id: "d", projectId: "kuliah" }),
    ]);
    expect(counts.get("coding")).toBe(2);
    expect(counts.get("kuliah")).toBe(1);
    expect(counts.get("personal")).toBeUndefined();
  });
});
