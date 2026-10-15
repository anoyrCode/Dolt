// The frame every form field shares (visual refresh §5): white, 10px corners.
// Heights are added by each field (min-h-12 for one line).
export const FIELD_FRAME = "rounded border bg-surface dark:bg-surface-dark";

// Touchable's inline 44pt minimum outranks a min-h-12 class at runtime, so
// pressable fields and buttons pass their 48pt minimum inline as well.
export const CONTROL_MIN_HEIGHT = { minHeight: 48 };

// Accent while a text field has the keyboard, neutral otherwise.
export function fieldBorder(focused: boolean): string {
  return focused ? "border-accent dark:border-accent-dark" : "border-border dark:border-border-dark";
}
