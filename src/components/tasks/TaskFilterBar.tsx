import { useState } from "react";
import { Keyboard, ScrollView, View } from "react-native";
import type { Project } from "../../types/project";
import type { Priority } from "../../types/task";
import { priorityColors } from "../../theme/colors";
import { getProjectIcon } from "../../theme/projectCatalog";
import { PRIORITY_ORDER, getPriorityLabel } from "../../utils/priorityHelpers";
import {
  DEFAULT_SORT_DIRECTION,
  clearChipFilters,
  countChipFilters,
  toggleValue,
  type DeadlineFilter,
  type SortDirection,
  type SortField,
  type TaskQuery,
} from "../../utils/taskQuery";
import { Chip } from "../ui/Chip";
import { OptionList } from "../ui/OptionList";
import { Sheet } from "../ui/Sheet";
import { Text } from "../ui/Text";
import { Touchable } from "../ui/Touchable";

type OpenSheet = "priority" | "project" | "deadline" | "sort" | null;

const DEADLINE_ORDER: DeadlineFilter[] = ["today", "tomorrow", "thisWeek", "upcoming", "noDeadline", "overdue"];
const DEADLINE_LABELS: Record<DeadlineFilter, string> = {
  today: "Today",
  tomorrow: "Tomorrow",
  thisWeek: "This week",
  upcoming: "Upcoming",
  noDeadline: "No deadline",
  overdue: "Overdue",
};

const SORT_FIELDS: SortField[] = ["dueDate", "priority", "createdAt", "title"];
const SORT_FIELD_LABELS: Record<SortField, string> = {
  dueDate: "Due date",
  priority: "Priority",
  createdAt: "Created date",
  title: "Alphabetical",
};
const DIRECTION_LABELS: Record<SortField, Record<SortDirection, string>> = {
  dueDate: { asc: "Nearest first", desc: "Latest first" },
  priority: { desc: "Highest first", asc: "Lowest first" },
  createdAt: { desc: "Newest first", asc: "Oldest first" },
  title: { asc: "A–Z", desc: "Z–A" },
};
const SORT_CHIP_LABELS: Record<SortField, Record<SortDirection, string>> = {
  dueDate: { asc: "Nearest deadline", desc: "Latest deadline" },
  priority: { desc: "Highest priority", asc: "Lowest priority" },
  createdAt: { desc: "Newest", asc: "Oldest" },
  title: { asc: "A–Z", desc: "Z–A" },
};

// Low → Urgent, matching the task form's priority row.
const PRIORITY_CHOICES: Priority[] = [...PRIORITY_ORDER].reverse();

function chosenPriorities(priorities: Priority[]): Priority[] {
  return PRIORITY_ORDER.filter((priority) => priorities.includes(priority));
}

function priorityChipLabel(priorities: Priority[]): string {
  const chosen = chosenPriorities(priorities);
  if (chosen.length === 0) return "Priority";
  const first = getPriorityLabel(chosen[0]);
  return chosen.length === 1 ? first : `${first} +${chosen.length - 1}`;
}

function projectChipLabel(projectIds: string[], projects: Project[]): string {
  if (projectIds.length === 0) return "Project";
  if (projectIds.length === 1) return projects.find((project) => project.id === projectIds[0])?.name ?? "1 project";
  return `${projectIds.length} projects`;
}

interface TaskFilterBarProps {
  query: TaskQuery;
  projects: Project[];
  onChange: (query: TaskQuery) => void;
}

export function TaskFilterBar({ query, projects, onChange }: TaskFilterBarProps) {
  const [openSheet, setOpenSheet] = useState<OpenSheet>(null);
  const close = () => setOpenSheet(null);
  const open = (sheet: Exclude<OpenSheet, null>) => {
    // On iOS the keyboard sits above RN modals and would cover the sheet.
    Keyboard.dismiss();
    setOpenSheet(sheet);
  };

  const priorityNames = chosenPriorities(query.priorities).map(getPriorityLabel).join(", ");
  const projectNames = projects
    .filter((project) => query.projectIds.includes(project.id))
    .map((project) => project.name)
    .join(", ");
  const sortLabel = SORT_CHIP_LABELS[query.sort.field][query.sort.direction];
  const directions: SortDirection[] = DEFAULT_SORT_DIRECTION[query.sort.field] === "asc" ? ["asc", "desc"] : ["desc", "asc"];

  const doneButton = (
    <Touchable
      accessibilityRole="button"
      accessibilityLabel="Done"
      onPress={close}
      className="mx-4 mt-2 min-h-11 items-center justify-center rounded-lg bg-accent"
      testID="filter-sheet-done"
    >
      <Text className="text-base font-medium text-white">Done</Text>
    </Touchable>
  );

  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="items-center gap-2 py-2"
      >
        <Chip
          label={priorityChipLabel(query.priorities)}
          active={query.priorities.length > 0}
          onPress={() => open("priority")}
          onClear={() => onChange({ ...query, priorities: [] })}
          accessibilityLabel={`Priority filter: ${priorityNames || "any"}`}
          clearAccessibilityLabel="Clear priority filter"
          testID="filter-priority"
        />
        <Chip
          label={projectChipLabel(query.projectIds, projects)}
          active={query.projectIds.length > 0}
          onPress={() => open("project")}
          onClear={() => onChange({ ...query, projectIds: [] })}
          accessibilityLabel={`Project filter: ${projectNames || "any"}`}
          clearAccessibilityLabel="Clear project filter"
          testID="filter-project"
        />
        <Chip
          label={query.deadline ? DEADLINE_LABELS[query.deadline] : "Deadline"}
          active={query.deadline !== null}
          onPress={() => open("deadline")}
          onClear={() => onChange({ ...query, deadline: null })}
          accessibilityLabel={`Deadline filter: ${query.deadline ? DEADLINE_LABELS[query.deadline] : "any"}`}
          clearAccessibilityLabel="Clear deadline filter"
          testID="filter-deadline"
        />
        <Chip
          label={`Sort: ${sortLabel}`}
          active={false}
          onPress={() => open("sort")}
          accessibilityLabel={`Sort: ${sortLabel}`}
          testID="filter-sort"
        />
        {countChipFilters(query) > 0 ? (
          <Touchable
            accessibilityRole="button"
            accessibilityLabel="Clear priority, project and deadline filters"
            onPress={() => onChange(clearChipFilters(query))}
            className="min-h-11 justify-center px-2"
            testID="filter-clear"
          >
            <Text className="text-sm font-medium text-accent dark:text-accent-dark">Clear</Text>
          </Touchable>
        ) : null}
      </ScrollView>

      <Sheet visible={openSheet === "priority"} title="Priority" onClose={close} footer={doneButton} testID="priority-sheet">
        <OptionList
          mode="multiple"
          options={PRIORITY_CHOICES.map((priority) => ({
            value: priority,
            label: getPriorityLabel(priority),
            color: priorityColors[priority],
          }))}
          selected={query.priorities}
          onSelect={(value) => onChange({ ...query, priorities: toggleValue(query.priorities, value as Priority) })}
          testID="priority-option"
        />
      </Sheet>

      <Sheet visible={openSheet === "project"} title="Project" onClose={close} footer={doneButton} testID="project-sheet">
        <OptionList
          mode="multiple"
          options={projects.map((project) => ({
            value: project.id,
            label: project.name,
            color: project.color,
            icon: getProjectIcon(project.icon),
          }))}
          selected={query.projectIds}
          onSelect={(value) => onChange({ ...query, projectIds: toggleValue(query.projectIds, value) })}
          testID="project-option"
        />
      </Sheet>

      <Sheet visible={openSheet === "deadline"} title="Deadline" onClose={close} testID="deadline-sheet">
        <OptionList
          mode="single"
          options={[
            { value: "any", label: "Any deadline" },
            ...DEADLINE_ORDER.map((deadline) => ({ value: deadline, label: DEADLINE_LABELS[deadline] })),
          ]}
          selected={[query.deadline ?? "any"]}
          onSelect={(value) => {
            onChange({ ...query, deadline: value === "any" ? null : (value as DeadlineFilter) });
            close();
          }}
          testID="deadline-option"
        />
      </Sheet>

      <Sheet visible={openSheet === "sort"} title="Sort by" onClose={close} footer={doneButton} testID="sort-sheet">
        <OptionList
          mode="single"
          options={SORT_FIELDS.map((field) => ({ value: field, label: SORT_FIELD_LABELS[field] }))}
          selected={[query.sort.field]}
          onSelect={(value) => {
            const field = value as SortField;
            onChange({ ...query, sort: { field, direction: DEFAULT_SORT_DIRECTION[field] } });
          }}
          testID="sort-field"
        />
        <Text className="px-4 pb-1 pt-4 text-xs font-medium uppercase text-text-secondary dark:text-text-secondary-dark">
          Order
        </Text>
        <OptionList
          mode="single"
          options={directions.map((direction) => ({
            value: direction,
            label: DIRECTION_LABELS[query.sort.field][direction],
          }))}
          selected={[query.sort.direction]}
          onSelect={(value) => onChange({ ...query, sort: { ...query.sort, direction: value as SortDirection } })}
          testID="sort-direction"
        />
      </Sheet>
    </View>
  );
}
