import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Project } from "../types/project";
import { defaultProjects } from "../data/seedData";

const STORAGE_KEY = "projects";
const CORRUPT_BACKUP_KEY = "projects.corrupt-backup";

// `recovered` is true when the stored list was unreadable and the defaults
// stand in for it: tasks may still point at projects only the backup knows.
export async function loadProjects(): Promise<{ projects: Project[]; recovered: boolean }> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(defaultProjects));
    return { projects: defaultProjects, recovered: false };
  }
  try {
    return { projects: JSON.parse(raw) as Project[], recovered: false };
  } catch {
    // Projects can be edited now, so the next save would overwrite the
    // unreadable value — keep a copy first, as taskStorage does.
    await AsyncStorage.setItem(CORRUPT_BACKUP_KEY, raw);
    return { projects: defaultProjects, recovered: true };
  }
}

export async function getAllProjects(): Promise<Project[]> {
  return (await loadProjects()).projects;
}

export async function saveAllProjects(projects: Project[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
}
