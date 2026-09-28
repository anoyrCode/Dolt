import { renderHook, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ProjectsProvider } from "./ProjectsContext";
import { useProjects } from "../hooks/useProjects";
import { defaultProjects } from "../data/seedData";

describe("ProjectsProvider", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("loads the seeded default projects on mount", async () => {
    const { result } = await renderHook(() => useProjects(), { wrapper: ProjectsProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    expect(result.current.projects).toEqual(defaultProjects);
  });

  it("throws when used outside a ProjectsProvider", async () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    await expect(renderHook(() => useProjects())).rejects.toThrow(
      "useProjects must be used within a ProjectsProvider"
    );
    spy.mockRestore();
  });
});
