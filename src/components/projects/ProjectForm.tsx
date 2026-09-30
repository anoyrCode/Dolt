import { useRef, useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from "react-native";
import { useColorScheme } from "nativewind";
import type { Project } from "../../types/project";
import { colors } from "../../theme/colors";
import { useFontStyle } from "../../theme/fonts";
import { PROJECT_NAME_MAX_LENGTH, validateProjectName } from "../../utils/projectRules";
import { Text } from "../ui/Text";
import { Touchable } from "../ui/Touchable";
import { ColorPicker } from "./ColorPicker";
import { IconPicker } from "./IconPicker";
import { ProjectIcon } from "./ProjectIcon";

export interface ProjectFormValues {
  name: string;
  icon: string;
  color: string;
}

interface ProjectFormProps {
  projects: Project[];
  initialValues: ProjectFormValues;
  editingId?: string;
  submitLabel: string;
  onSubmit: (values: ProjectFormValues) => void;
  footer?: ReactNode;
}

function FieldLabel({ children }: { children: ReactNode }) {
  return <Text className="mb-1.5 text-sm font-medium text-text-primary dark:text-text-primary-dark">{children}</Text>;
}

export function ProjectForm({ projects, initialValues, editingId, submitLabel, onSubmit, footer }: ProjectFormProps) {
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;
  const [name, setName] = useState(initialValues.name);
  const [icon, setIcon] = useState(initialValues.icon);
  const [color, setColor] = useState(initialValues.color);
  const [nameError, setNameError] = useState<string | null>(null);
  const fontStyle = useFontStyle();
  // The screen closes right after a save; a second tap during the closing
  // transition must not create or save the project twice.
  const submittedRef = useRef(false);

  const unchanged =
    editingId !== undefined &&
    name.trim() === initialValues.name &&
    icon === initialValues.icon &&
    color === initialValues.color;

  function handleSubmit() {
    if (submittedRef.current || unchanged) return;
    const error = validateProjectName(name, projects, editingId);
    if (error) {
      setNameError(error);
      return;
    }
    submittedRef.current = true;
    onSubmit({ name: name.trim(), icon, color });
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1">
      <ScrollView className="flex-1" contentContainerClassName="gap-5 px-4 pb-10 pt-4" keyboardShouldPersistTaps="handled">
        <View>
          <FieldLabel>
            Name <Text className="text-red-600 dark:text-red-400">*</Text>
          </FieldLabel>
          <TextInput
            value={name}
            onChangeText={(text) => {
              setName(text);
              if (nameError) setNameError(null);
            }}
            placeholder="Project name"
            placeholderTextColor={palette.textSecondary}
            maxLength={PROJECT_NAME_MAX_LENGTH}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={handleSubmit}
            accessibilityLabel="Name"
            className="min-h-11 rounded-sm border border-border px-3 text-base text-text-primary dark:border-border-dark dark:text-text-primary-dark"
            style={fontStyle}
            testID="project-name-input"
          />
          {nameError ? (
            <Text
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
              className="mt-1 text-sm text-red-600 dark:text-red-400"
              testID="project-name-error"
            >
              {nameError}
            </Text>
          ) : null}
        </View>

        <View>
          <FieldLabel>Icon</FieldLabel>
          <IconPicker value={icon} color={color} onChange={setIcon} />
        </View>

        <View>
          <FieldLabel>Color</FieldLabel>
          <ColorPicker value={color} onChange={setColor} />
        </View>

        <View>
          <FieldLabel>Preview</FieldLabel>
          <View
            className="min-h-11 flex-row items-center gap-2 rounded-lg border border-border px-3 dark:border-border-dark"
            testID="project-preview"
          >
            <ProjectIcon icon={icon} color={color} testID="project-preview-icon" />
            <Text numberOfLines={1} className="flex-1 text-base text-text-primary dark:text-text-primary-dark">
              {name.trim() || "Project name"}
            </Text>
          </View>
        </View>

        <Touchable
          accessibilityRole="button"
          accessibilityLabel={submitLabel}
          disabled={unchanged}
          onPress={handleSubmit}
          className={`min-h-11 items-center justify-center rounded-lg bg-accent ${unchanged ? "opacity-50" : ""}`}
          testID="project-submit"
        >
          <Text className="text-base font-medium text-white">{submitLabel}</Text>
        </Touchable>
        {footer}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
