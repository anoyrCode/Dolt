import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Task } from "../types/task";

const STORAGE_KEY = "tasks";
const CORRUPT_BACKUP_KEY = "tasks.corrupt-backup";

export async function getAllTasks(): Promise<Task[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as Task[];
  } catch {
    await AsyncStorage.setItem(CORRUPT_BACKUP_KEY, raw);
    return [];
  }
}

export async function saveAllTasks(tasks: Task[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}
