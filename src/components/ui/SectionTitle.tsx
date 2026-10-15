import { Text } from "./Text";

interface SectionTitleProps {
  children: string;
  // Spacing only, e.g. "mt-6" or "px-4 py-3".
  className?: string;
}

// A section or card heading: 16px semibold in sentence case (visual refresh §4.1).
export function SectionTitle({ children, className = "" }: SectionTitleProps) {
  return (
    <Text
      accessibilityRole="header"
      className={`text-base font-semibold text-text-primary dark:text-text-primary-dark ${className}`}
    >
      {children}
    </Text>
  );
}
