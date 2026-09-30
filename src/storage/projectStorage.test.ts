import AsyncStorage from "@react-native-async-storage/async-storage";
import { getAllProjects, loadProjects, saveAllProjects } from "./projectStorage";
import { defaultProjects } from "../data/seedData";
import type { Project } from "../types/project";

describe("projectStorage", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("seeds the default projects on first read", async () => {
    expect(await getAllProjects()).toEqual(defaultProjects);
  });

  it("persists the seed so a second read doesn't re-seed or duplicate it", async () => {
    await getAllProjects();
    const stored = await AsyncStorage.getItem("projects");

    await getAllProjects();
    const storedAgain = await AsyncStorage.getItem("projects");

    expect(storedAgain).toBe(stored);
    expect(JSON.parse(storedAgain as string)).toHaveLength(defaultProjects.length);
  });

  it("returns a custom saved list instead of the seed once one has been saved", async () => {
    const custom: Project[] = [{ id: "custom", name: "Custom", icon: "Star", color: "#000000" }];
    await saveAllProjects(custom);
    expect(await getAllProjects()).toEqual(custom);
  });

  it("falls back to the seed instead of throwing if the stored value is corrupted", async () => {
    await AsyncStorage.setItem("projects", "not valid json{{{");
    expect(await getAllProjects()).toEqual(defaultProjects);
  });

  it("keeps a copy of a corrupted value before falling back to the seed", async () => {
    await AsyncStorage.setItem("projects", "not valid json{{{");
    await getAllProjects();
    expect(await AsyncStorage.getItem("projects.corrupt-backup")).toBe("not valid json{{{");
  });

  it("says when the list was rebuilt from the defaults after corruption", async () => {
    expect((await loadProjects()).recovered).toBe(false);
    await AsyncStorage.setItem("projects", "not valid json{{{");
    expect(await loadProjects()).toEqual({ projects: defaultProjects, recovered: true });
  });
});
