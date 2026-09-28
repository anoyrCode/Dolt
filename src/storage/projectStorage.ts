import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Project } from "../types/project";
import { defaultProjects } from "../data/seedData";

const STORAGE_KEY = "projects";

export async function getAllProjects(): Promise<Project[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(defaultProjects));
    return defaultProjects;
  }
  try {
    return JSON.parse(raw) as Project[];
  } catch {
    return defaultProjects;
  }
}

export async function saveAllProjects(projects: Project[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
}
