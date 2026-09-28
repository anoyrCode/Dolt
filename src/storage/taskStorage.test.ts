import AsyncStorage from "@react-native-async-storage/async-storage";
import { getAllTasks, saveAllTasks } from "./taskStorage";
import type { Task } from "../types/task";

const sampleTask: Task = {
  id: "task-1",
  title: "Sample task",
  completed: false,
  priority: "medium",
  projectId: "personal",
  createdAt: "2026-09-28T10:00:00.000Z",
  completedAt: null,
};

describe("taskStorage", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("returns an empty array when nothing has been saved yet", async () => {
    expect(await getAllTasks()).toEqual([]);
  });

  it("round-trips a saved list of tasks", async () => {
    await saveAllTasks([sampleTask]);
    expect(await getAllTasks()).toEqual([sampleTask]);
  });

  it("overwrites the previous list on each save", async () => {
    await saveAllTasks([sampleTask]);
    await saveAllTasks([]);
    expect(await getAllTasks()).toEqual([]);
  });

  it("returns an empty array instead of throwing if the stored value is corrupted", async () => {
    await AsyncStorage.setItem("tasks", "not valid json{{{");
    expect(await getAllTasks()).toEqual([]);
  });

  it("backs up a corrupted stored value so a later save can't destroy it", async () => {
    await AsyncStorage.setItem("tasks", "not valid json{{{");
    await getAllTasks();
    expect(await AsyncStorage.getItem("tasks.corrupt-backup")).toBe("not valid json{{{");
  });
});
