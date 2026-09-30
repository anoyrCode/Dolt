import { Pressable, Text } from "react-native";
import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useProjects } from "../hooks/useProjects";
import { useTasks } from "../hooks/useTasks";
import { renderWithProviders } from "../test-utils/renderWithProviders";

function AddButtons() {
  const { addTask, isLoaded: tasksLoaded } = useTasks();
  const { addProject, isLoaded: projectsLoaded } = useProjects();
  if (!tasksLoaded || !projectsLoaded) return null;
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add task"
        onPress={() => addTask({ title: "Buy milk", projectId: "personal" })}
        testID="add-task"
      >
        <Text>Add task</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add project"
        onPress={() => addProject({ name: "Groceries", icon: "ShoppingCart", color: "#14B8A6" })}
        testID="add-project"
      >
        <Text>Add project</Text>
      </Pressable>
    </>
  );
}

function failWritesTo(key: string) {
  const setItem = AsyncStorage.setItem as jest.Mock;
  const original = setItem.getMockImplementation()!;
  setItem.mockImplementation(async (itemKey: string, value: string) => {
    if (itemKey === key) throw new Error("disk full");
    return original(itemKey, value);
  });
  return () => setItem.mockImplementation(original);
}

describe("SaveErrorWatcher", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("shows a lasting 'Try again' error when tasks can't be saved, and clears it after a successful retry", async () => {
    const restore = failWritesTo("tasks");
    try {
      await renderWithProviders(<AddButtons />);
      await fireEvent.press(await screen.findByTestId("add-task"));
      expect(await screen.findByText("Couldn't save your tasks.")).toBeTruthy();
      expect(screen.getByText("Try again")).toBeTruthy();

      restore();
      await fireEvent.press(screen.getByTestId("toast-action"));

      await waitFor(async () => {
        const stored = JSON.parse((await AsyncStorage.getItem("tasks")) as string);
        expect(stored.map((task: { title: string }) => task.title)).toEqual(["Buy milk"]);
      });
      expect(screen.queryByText("Couldn't save your tasks.")).toBeNull();
    } finally {
      restore();
    }
  });

  it("names projects when it is the project list that can't be saved", async () => {
    await renderWithProviders(<AddButtons />);
    const addProject = await screen.findByTestId("add-project");
    // Only after loading: a first launch seeds the default projects with a write.
    const restore = failWritesTo("projects");
    try {
      await fireEvent.press(addProject);
      expect(await screen.findByText("Couldn't save your projects.")).toBeTruthy();
    } finally {
      restore();
    }
  });
});
