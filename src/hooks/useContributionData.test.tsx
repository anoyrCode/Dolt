import { act, renderHook, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { TasksProvider } from "../context/TasksContext";
import { useContributionData } from "./useContributionData";
import { useTasks } from "./useTasks";

function useBoth() {
  return { data: useContributionData(), tasks: useTasks() };
}

describe("useContributionData", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("counts stored completions by local day and drops a task the moment it is unticked", async () => {
    await AsyncStorage.setItem(
      "tasks",
      JSON.stringify([
        {
          id: "t1",
          title: "Essay",
          completed: true,
          priority: "medium",
          projectId: "kuliah",
          createdAt: "2026-09-20T01:00:00.000Z",
          completedAt: new Date(2026, 8, 28, 9, 0).toISOString(),
        },
      ])
    );
    const { result } = await renderHook(() => useBoth(), { wrapper: TasksProvider });
    await waitFor(() => expect(result.current.data.counts.get("2026-09-28")).toBe(1));
    expect(result.current.data.now).toBeInstanceOf(Date);

    await act(async () => {
      result.current.tasks.toggleComplete("t1");
    });

    expect(result.current.data.counts.get("2026-09-28")).toBeUndefined();
  });

  it("keeps the same counts while the tasks are unchanged", async () => {
    const { result, rerender } = await renderHook(() => useBoth(), { wrapper: TasksProvider });
    await waitFor(() => expect(result.current.tasks.isLoaded).toBe(true));
    const first = result.current.data.counts;

    await rerender(undefined);

    expect(result.current.data.counts).toBe(first);
  });
});
