import { projectColors } from "../theme/colors";
import type { Project } from "../types/project";

export const defaultProjects: Project[] = [
  { id: "personal", name: "Personal", icon: "User", color: projectColors.personal },
  { id: "coding", name: "Coding", icon: "Code2", color: projectColors.coding },
  { id: "kuliah", name: "Kuliah", icon: "GraduationCap", color: projectColors.kuliah },
  { id: "kerja", name: "Kerja", icon: "Briefcase", color: projectColors.kerja },
];
