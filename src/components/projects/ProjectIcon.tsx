import { getProjectIcon } from "../../theme/projectCatalog";

interface ProjectIconProps {
  icon: string;
  color: string;
  size?: number;
  testID?: string;
}

export function ProjectIcon({ icon, color, size = 16, testID }: ProjectIconProps) {
  const Icon = getProjectIcon(icon);
  return <Icon size={size} color={color} testID={testID} />;
}
