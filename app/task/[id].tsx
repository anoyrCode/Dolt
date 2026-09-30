import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ModalHeader } from "../../src/components/layout/ModalHeader";
import { TaskEditor } from "../../src/components/tasks/TaskEditor";

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  return (
    <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-bg dark:bg-bg-dark">
      <ModalHeader title="Edit Task" onClose={() => router.back()} />
      <TaskEditor taskId={id} afterSave="close" onClose={() => router.back()} />
    </SafeAreaView>
  );
}
