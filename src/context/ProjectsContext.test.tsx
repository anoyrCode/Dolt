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
});
