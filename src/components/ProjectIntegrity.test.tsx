import { waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Task } from "../types/task";
import { renderWithProviders } from "../test-utils/renderWithProviders";
import { ProjectIntegrity } from "./ProjectIntegrity";

function buildTask(id: string, projectId: string): Task {
  return {
    id,
    title: id,
    completed: false,
    priority: "medium",
    projectId,
    createdAt: "2026-09-20T01:00:00.000Z",
    completedAt: null,
  };
}

async function storedProjectIds(): Promise<string[]> {
  return JSON.parse((await AsyncStorage.getItem("tasks")) as string).map((task: Task) => task.projectId);
}

function settle(ms = 30) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

describe("ProjectIntegrity", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("moves tasks whose project no longer exists to the first project", async () => {
    await AsyncStorage.setItem("tasks", JSON.stringify([buildTask("t1", "gone"), buildTask("t2", "coding")]));
    await renderWithProviders(<ProjectIntegrity />);
    await waitFor(async () => expect(await storedProjectIds()).toEqual(["personal", "coding"]));
  });

  it("leaves tasks alone right after a corrupt project list was replaced by the defaults", async () => {
    await AsyncStorage.setItem("projects", "not valid json{{{");
    await AsyncStorage.setItem("tasks", JSON.stringify([buildTask("t1", "custom")]));
    await renderWithProviders(<ProjectIntegrity />);
    await settle();
    expect(await storedProjectIds()).toEqual(["custom"]);
  });
});
