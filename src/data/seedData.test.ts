import { defaultProjects } from "./seedData";

describe("defaultProjects", () => {
  it("defines exactly the four default projects from the spec", () => {
    expect(defaultProjects.map((p) => p.id).sort()).toEqual(
      ["coding", "kerja", "kuliah", "personal"].sort()
    );
  });

  it("gives every project a unique id", () => {
    const ids = defaultProjects.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every project a name, icon, and color", () => {
    for (const project of defaultProjects) {
      expect(project.name.length).toBeGreaterThan(0);
      expect(project.icon.length).toBeGreaterThan(0);
      expect(project.color).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });
});
