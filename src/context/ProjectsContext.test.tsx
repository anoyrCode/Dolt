import { act, renderHook, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ProjectsProvider } from "./ProjectsContext";
import { useProjects } from "../hooks/useProjects";
import { defaultProjects } from "../data/seedData";
import type { Project } from "../types/project";

async function renderLoaded() {
  const hook = await renderHook(() => useProjects(), { wrapper: ProjectsProvider });
  await waitFor(() => expect(hook.result.current.isLoaded).toBe(true));
  return hook;
}

async function readStored(): Promise<Project[]> {
  return JSON.parse((await AsyncStorage.getItem("projects")) as string);
}

function settle(ms = 20) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

describe("ProjectsProvider", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("tells whether the list was just recovered from corrupt data", async () => {
    await AsyncStorage.setItem("projects", "not valid json{{{");
    const { result } = await renderLoaded();
    expect(result.current.recoveredFromCorruption).toBe(true);
  });

  it("loads the seeded default projects on mount", async () => {
    const { result } = await renderHook(() => useProjects(), { wrapper: ProjectsProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    expect(result.current.projects).toEqual(defaultProjects);
  });

  it("loads a previously saved custom project list on mount (cold start)", async () => {
    const custom = [{ id: "custom", name: "Custom", icon: "Star", color: "#000000" }];
    await AsyncStorage.setItem("projects", JSON.stringify(custom));

    const { result } = await renderHook(() => useProjects(), { wrapper: ProjectsProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));

    expect(result.current.projects).toEqual(custom);
  });

  it("reports a load error instead of staying stuck loading when storage can't be read", async () => {
    (AsyncStorage.getItem as jest.Mock).mockImplementationOnce(async () => {
      throw new Error("storage unavailable");
    });

    const { result } = await renderHook(() => useProjects(), { wrapper: ProjectsProvider });

    await waitFor(() => expect(result.current.loadError).not.toBeNull());
    expect(result.current.loadError?.message).toBe("storage unavailable");
    expect(result.current.isLoaded).toBe(false);
  });

  it("throws when used outside a ProjectsProvider", async () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    await expect(renderHook(() => useProjects())).rejects.toThrow(
      "useProjects must be used within a ProjectsProvider"
    );
    spy.mockRestore();
  });

  describe("editing", () => {
    it("counts a failed save and writes the current list again on retrySave", async () => {
      const setItem = AsyncStorage.setItem as jest.Mock;
      const original = setItem.getMockImplementation()!;
      const { result } = await renderLoaded();
      setItem.mockImplementationOnce(async () => {
        throw new Error("disk full");
      });

      await act(async () => {
        result.current.addProject({ name: "Groceries", icon: "ShoppingCart", color: "#14B8A6" });
      });
      await waitFor(() => expect(result.current.failedSaves).toBe(1));

      setItem.mockImplementation(original);
      await act(async () => {
        result.current.retrySave();
      });
      await waitFor(() => expect(result.current.failedSaves).toBe(0));
      expect((await readStored()).map((project) => project.name)).toContain("Groceries");
    });

    it("adds a project at the end with a fresh id and saves it", async () => {
      const { result } = await renderLoaded();
      let created!: Project;
      await act(async () => {
        created = result.current.addProject({ name: "Groceries", icon: "ShoppingCart", color: "#14B8A6" });
      });

      expect(created).toMatchObject({ name: "Groceries", icon: "ShoppingCart", color: "#14B8A6" });
      expect(created.id).toMatch(/^project-/);
      expect(result.current.projects).toEqual([...defaultProjects, created]);
      await settle();
      expect(await readStored()).toEqual([...defaultProjects, created]);
    });

    it("updates only a project's name, icon and color", async () => {
      const { result } = await renderLoaded();

      await act(async () => {
        result.current.updateProject("coding", { name: "Code", color: "#6366F1", id: "hacked" } as never);
      });

      expect(result.current.projects[1]).toEqual({ id: "coding", name: "Code", icon: "Code2", color: "#6366F1" });
      await settle();
      expect((await readStored())[1]).toEqual({ id: "coding", name: "Code", icon: "Code2", color: "#6366F1" });
    });

    it("deletes a project and saves the removal", async () => {
      const { result } = await renderLoaded();

      await act(async () => {
        result.current.deleteProject("kerja");
      });

      expect(result.current.projects.map((project) => project.id)).toEqual(["personal", "coding", "kuliah"]);
      await settle();
      expect((await readStored()).map((project) => project.id)).toEqual(["personal", "coding", "kuliah"]);
    });

    it("never deletes the last project", async () => {
      const only: Project = { id: "only", name: "Only", icon: "Folder", color: "#22C55E" };
      await AsyncStorage.setItem("projects", JSON.stringify([only]));
      const { result } = await renderLoaded();

      await act(async () => {
        result.current.deleteProject("only");
      });

      expect(result.current.projects).toEqual([only]);
    });

    it("doesn't write the list back just because it was loaded", async () => {
      await AsyncStorage.setItem("projects", JSON.stringify(defaultProjects));
      const setItem = AsyncStorage.setItem as jest.Mock;
      const callsBefore = setItem.mock.calls.length;

      await renderLoaded();
      await settle();

      const projectWrites = setItem.mock.calls.slice(callsBefore).filter(([key]) => key === "projects");
      expect(projectWrites).toHaveLength(0);
    });

    it("keeps edits across a restart", async () => {
      const first = await renderLoaded();
      await act(async () => {
        first.result.current.addProject({ name: "Groceries", icon: "ShoppingCart", color: "#14B8A6" });
      });
      await settle();
      await first.unmount();

      const second = await renderLoaded();

      expect(second.result.current.projects.map((project) => project.name)).toContain("Groceries");
    });
  });
});
