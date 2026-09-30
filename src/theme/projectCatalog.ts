import type { ComponentType } from "react";
import {
  Book,
  Briefcase,
  Camera,
  CodeXml,
  Dumbbell,
  Folder,
  Gamepad2,
  GraduationCap,
  Heart,
  House,
  Leaf,
  Music,
  Palette,
  Plane,
  ShoppingCart,
  Star,
  User,
  Utensils,
  Wallet,
  Wrench,
  type LucideProps,
} from "lucide-react-native";
import { projectColors } from "./colors";

export type IconComponent = ComponentType<LucideProps>;

export interface ProjectIconOption {
  name: string; // what a project stores in `icon`
  label: string; // what screen readers say
  Icon: IconComponent;
}

// "Code2" stays the stored name because the seeded Coding project already uses it (§3.7).
export const PROJECT_ICONS: ProjectIconOption[] = [
  { name: "User", label: "User", Icon: User },
  { name: "Code2", label: "Code", Icon: CodeXml },
  { name: "GraduationCap", label: "Graduation cap", Icon: GraduationCap },
  { name: "Briefcase", label: "Briefcase", Icon: Briefcase },
  { name: "Folder", label: "Folder", Icon: Folder },
  { name: "House", label: "Home", Icon: House },
  { name: "Heart", label: "Heart", Icon: Heart },
  { name: "Book", label: "Book", Icon: Book },
  { name: "ShoppingCart", label: "Shopping cart", Icon: ShoppingCart },
  { name: "Dumbbell", label: "Dumbbell", Icon: Dumbbell },
  { name: "Plane", label: "Plane", Icon: Plane },
  { name: "Music", label: "Music", Icon: Music },
  { name: "Wallet", label: "Wallet", Icon: Wallet },
  { name: "Utensils", label: "Utensils", Icon: Utensils },
  { name: "Palette", label: "Palette", Icon: Palette },
  { name: "Camera", label: "Camera", Icon: Camera },
  { name: "Leaf", label: "Leaf", Icon: Leaf },
  { name: "Gamepad2", label: "Gamepad", Icon: Gamepad2 },
  { name: "Wrench", label: "Wrench", Icon: Wrench },
  { name: "Star", label: "Star", Icon: Star },
];

export const DEFAULT_PROJECT_ICON = "Folder";

const ICONS_BY_NAME = new Map(PROJECT_ICONS.map((option) => [option.name, option.Icon]));

export function getProjectIcon(name: string): IconComponent {
  return ICONS_BY_NAME.get(name) ?? Folder;
}

export interface ProjectColorOption {
  name: string;
  hex: string;
  // the check mark drawn on the swatch — dark on light colors (≥3:1)
  checkColor: string;
}

export const PROJECT_COLORS: ProjectColorOption[] = [
  { name: "Green", hex: projectColors.personal, checkColor: "#18181B" },
  { name: "Blue", hex: projectColors.coding, checkColor: "#FFFFFF" },
  { name: "Purple", hex: projectColors.kuliah, checkColor: "#FFFFFF" },
  { name: "Orange", hex: projectColors.kerja, checkColor: "#18181B" },
  { name: "Teal", hex: "#14B8A6", checkColor: "#18181B" },
  { name: "Cyan", hex: "#06B6D4", checkColor: "#18181B" },
  { name: "Indigo", hex: "#6366F1", checkColor: "#FFFFFF" },
  { name: "Pink", hex: "#EC4899", checkColor: "#FFFFFF" },
  { name: "Amber", hex: "#F59E0B", checkColor: "#18181B" },
  { name: "Slate", hex: "#64748B", checkColor: "#FFFFFF" },
];
