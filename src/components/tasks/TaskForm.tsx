import { useRef, useState, type ReactNode } from "react";
import { ScrollView, TextInput, View } from "react-native";
import { useColorScheme } from "nativewind";
import type { Project } from "../../types/project";
import type { Priority } from "../../types/task";
import { colors, priorityColors } from "../../theme/colors";
import { useFontStyle } from "../../theme/fonts";
import { getProjectIcon } from "../../theme/projectCatalog";
import { PRIORITY_ORDER, getPriorityLabel } from "../../utils/priorityHelpers";
import { DateTimeField } from "../ui/DateTimeField";
import { Dropdown } from "../ui/Dropdown";
import { KeyboardAvoider } from "../ui/KeyboardAvoider";
import { Text } from "../ui/Text";
import { Touchable } from "../ui/Touchable";

export interface TaskFormValues {
  title: string;
  description?: string;
  dueDate?: string;
  dueTime?: string;
  priority: Priority;
  projectId: string;
}

interface TaskFormProps {
  projects: Project[];
  initialValues?: Partial<TaskFormValues>;
  submitLabel: string;
  onSubmit: (values: TaskFormValues) => void;
  autoFocusTitle?: boolean;
  footer?: ReactNode;
}

const PRIORITY_CHOICES: Priority[] = [...PRIORITY_ORDER].reverse();

function FieldLabel({ children }: { children: ReactNode }) {
  return <Text className="mb-1.5 text-sm font-medium text-text-primary dark:text-text-primary-dark">{children}</Text>;
}

export function TaskForm({ projects, initialValues, submitLabel, onSubmit, autoFocusTitle, footer }: TaskFormProps) {
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  const [title, setTitle] = useState(initialValues?.title ?? "");
  const [description, setDescription] = useState(initialValues?.description ?? "");
  const [dueDate, setDueDate] = useState(initialValues?.dueDate);
  const [dueTime, setDueTime] = useState(initialValues?.dueTime);
  const [priority, setPriority] = useState<Priority>(initialValues?.priority ?? "medium");
  const [projectId, setProjectId] = useState(initialValues?.projectId ?? projects[0]?.id ?? "");
  const [titleError, setTitleError] = useState<string | null>(null);
  const fontStyle = useFontStyle();
  // The screen closes right after a submit; a second tap during the closing
  // transition must not create or save the task twice.
  const submittedRef = useRef(false);

  function handleDueDateChange(next: string | undefined) {
    setDueDate(next);
    if (!next) setDueTime(undefined);
  }

  function handleSubmit() {
    if (submittedRef.current) return;
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setTitleError("Title is required");
      return;
    }
    submittedRef.current = true;
    const trimmedDescription = description.trim();
    onSubmit({
      title: trimmedTitle,
      description: trimmedDescription || undefined,
      dueDate,
      dueTime: dueDate ? dueTime : undefined,
      priority,
      projectId,
    });
  }

  const inputClass =
    "rounded-sm border border-border px-3 text-base text-text-primary dark:border-border-dark dark:text-text-primary-dark";

  return (
    <KeyboardAvoider>
      <ScrollView className="flex-1" contentContainerClassName="gap-5 px-4 pb-10 pt-4" keyboardShouldPersistTaps="handled">
        <View>
          <FieldLabel>
            Title <Text className="text-red-600 dark:text-red-400">*</Text>
          </FieldLabel>
          <TextInput
            value={title}
            onChangeText={(text) => {
              setTitle(text);
              if (titleError) setTitleError(null);
            }}
            placeholder="What needs to be done?"
            placeholderTextColor={palette.textSecondary}
            autoFocus={autoFocusTitle}
            returnKeyType="done"
            onSubmitEditing={handleSubmit}
            accessibilityLabel="Title"
            className={`min-h-11 ${inputClass}`}
            style={fontStyle}
            testID="task-title-input"
          />
          {titleError ? (
            <Text
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
              className="mt-1 text-sm text-red-600 dark:text-red-400"
              testID="task-title-error"
            >
              {titleError}
            </Text>
          ) : null}
        </View>

        <View>
          <FieldLabel>Description</FieldLabel>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Add more details (optional)"
            placeholderTextColor={palette.textSecondary}
            multiline
            textAlignVertical="top"
            accessibilityLabel="Description"
            className={`min-h-24 py-2 ${inputClass}`}
            style={fontStyle}
            testID="task-description-input"
          />
        </View>

        <DateTimeField
          mode="date"
          label="Due Date"
          placeholder="No date"
          value={dueDate}
          onChange={handleDueDateChange}
          testID="task-due-date"
        />
        <DateTimeField
          mode="time"
          label="Time"
          placeholder={dueDate ? "No time" : "Set a date first"}
          value={dueTime}
          onChange={setDueTime}
          disabled={!dueDate}
          testID="task-due-time"
        />

        <View>
          <FieldLabel>Priority</FieldLabel>
          <View accessibilityRole="radiogroup" className="flex-row gap-2">
            {PRIORITY_CHOICES.map((choice) => {
              const selected = choice === priority;
              return (
                <Touchable
                  key={choice}
                  accessibilityRole="radio"
                  accessibilityLabel={getPriorityLabel(choice)}
                  accessibilityState={{ checked: selected }}
                  onPress={() => setPriority(choice)}
                  className={`min-h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded border ${
                    selected
                      ? "border-accent bg-accent-soft dark:border-accent-dark dark:bg-accent-soft-dark"
                      : "border-border bg-surface dark:border-border-dark dark:bg-surface-dark"
                  }`}
                  testID={`priority-${choice}`}
                >
                  <View className="h-2 w-2 rounded-full" style={{ backgroundColor: priorityColors[choice] }} />
                  {/* Four across must fit a 320pt phone: the name shrinks instead of overflowing its cell. */}
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                    style={{ flexShrink: 1 }}
                    className={
                      selected
                        ? "text-sm font-semibold text-accent-soft-fg dark:text-accent-soft-fg-dark"
                        : "text-sm text-text-secondary dark:text-text-secondary-dark"
                    }
                  >
                    {getPriorityLabel(choice)}
                  </Text>
                </Touchable>
              );
            })}
          </View>
        </View>

        <View>
          <FieldLabel>Project</FieldLabel>
          <Dropdown
            label="Project"
            value={projectId}
            options={projects.map((project) => ({
              value: project.id,
              label: project.name,
              color: project.color,
              icon: getProjectIcon(project.icon),
            }))}
            onChange={setProjectId}
            testID="task-project"
          />
        </View>

        <Touchable
          accessibilityRole="button"
          accessibilityLabel={submitLabel}
          onPress={handleSubmit}
          className="min-h-11 items-center justify-center rounded-lg bg-accent"
          testID="task-submit"
        >
          <Text className="text-base font-medium text-white">{submitLabel}</Text>
        </Touchable>
        {footer}
      </ScrollView>
    </KeyboardAvoider>
  );
}
