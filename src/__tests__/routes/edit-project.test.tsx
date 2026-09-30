import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLocalSearchParams, useRouter } from "expo-router";
import EditProjectScreen from "../../../app/project/[id]";
import type { Project } from "../../types/project";
import type { Task } from "../../types/task";
import { renderWithProviders } from "../../test-utils/renderWithProviders";

jest.mock("expo-router", () => ({ useRouter: jest.fn(), useLocalSearchParams: jest.fn() }));

const mockBack = jest.fn();

function buildTask(overrides: Partial<Task>): Task {
  return {
    id: "t",
    title: "T",
    completed: false,
    priority: "medium",
    projectId: "personal",
    createdAt: "2026-09-20T01:00:00.000Z",
    completedAt: null,
    ...overrides,
  };
}

async function readProjects(): Promise<Project[]> {
  return JSON.parse((await AsyncStorage.getItem("projects")) as string);
}

async function readTasks(): Promise<Task[]> {
  return JSON.parse((await AsyncStorage.getItem("tasks")) as string);
}

async function openEditor(id: string) {
  (useLocalSearchParams as jest.Mock).mockReturnValue({ id });
  await renderWithProviders(<EditProjectScreen />);
}

describe("Edit project screen", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ back: mockBack, push: jest.fn() });
  });

  it("confirms a save with a toast", async () => {
    await openEditor("coding");
    await fireEvent.changeText(await screen.findByTestId("project-name-input"), "Code");
    await fireEvent.press(screen.getByTestId("project-submit"));
    expect(screen.getByText("Project updated")).toBeTruthy();
  });

  it("confirms a deleted project with a toast", async () => {
    await openEditor("kerja");
    await fireEvent.press(await screen.findByTestId("project-delete"));
    await fireEvent.press(screen.getByTestId("confirm-dialog-confirm"));
    expect(screen.getByText("Project deleted")).toBeTruthy();
  });

  it("saves a renamed project and closes", async () => {
    await openEditor("coding");

    await fireEvent.changeText(await screen.findByTestId("project-name-input"), "Code");
    await fireEvent.press(screen.getByTestId("project-submit"));

    expect(mockBack).toHaveBeenCalled();
    await waitFor(async () =>
      expect((await readProjects()).find((project) => project.id === "coding")?.name).toBe("Code")
    );
  });

  it("says so when the project no longer exists", async () => {
    await openEditor("gone");
    expect(await screen.findByText("Project not found")).toBeTruthy();
  });

  it("deletes a project without tasks once confirmed", async () => {
    await openEditor("kerja");

    await fireEvent.press(await screen.findByTestId("project-delete"));
    expect(screen.getByText('Delete "Kerja"?')).toBeTruthy();
    expect(screen.getByText("This can't be undone.")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("confirm-dialog-confirm"));

    expect(mockBack).toHaveBeenCalled();
    await waitFor(async () =>
      expect((await readProjects()).map((project) => project.id)).toEqual(["personal", "coding", "kuliah"])
    );
  });

  it("moves every task, open and completed, to the chosen project and deletes the project", async () => {
    await AsyncStorage.setItem(
      "tasks",
      JSON.stringify([
        buildTask({ id: "t1", projectId: "kuliah" }),
        buildTask({ id: "t2", projectId: "kuliah", completed: true, completedAt: "2026-09-29T01:00:00.000Z" }),
        buildTask({ id: "t3", projectId: "coding" }),
      ])
    );
    await openEditor("kuliah");

    await fireEvent.press(await screen.findByTestId("project-delete"));
    expect(screen.getByText("Its 2 tasks will move to:")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("move-target-kerja"));
    await fireEvent.press(screen.getByTestId("confirm-dialog-confirm"));

    await waitFor(async () => {
      expect((await readTasks()).map((task) => [task.id, task.projectId])).toEqual([
        ["t1", "kerja"],
        ["t2", "kerja"],
        ["t3", "coding"],
      ]);
      expect((await readProjects()).map((project) => project.id)).toEqual(["personal", "coding", "kerja"]);
    });
    expect((await readTasks())[1]).toMatchObject({ completed: true, completedAt: "2026-09-29T01:00:00.000Z" });
  });

  it("moves tasks to the first remaining project unless another is chosen", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify([buildTask({ id: "t1", projectId: "kuliah" })]));
    await openEditor("kuliah");

    await fireEvent.press(await screen.findByTestId("project-delete"));
    expect(screen.getByText("Its 1 task will move to:")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("confirm-dialog-confirm"));

    await waitFor(async () => expect((await readTasks())[0].projectId).toBe("personal"));
  });

  it("won't delete the last project", async () => {
    await AsyncStorage.setItem(
      "projects",
      JSON.stringify([{ id: "only", name: "Only", icon: "Folder", color: "#22C55E" }])
    );
    await openEditor("only");

    expect(await screen.findByText("You need at least one project.")).toBeTruthy();
    expect(screen.queryByTestId("project-delete")).toBeNull();
  });
});
