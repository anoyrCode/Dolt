import { StyleSheet, View } from "react-native";
import Animated, { FadeInDown, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColorScheme } from "nativewind";
import { AlertCircle, Check } from "lucide-react-native";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { useToast } from "../../hooks/useToast";
import { colors } from "../../theme/colors";
import { SIDEBAR_WIDTH } from "../layout/TabletSidebar";
import { Text } from "./Text";
import { Touchable } from "./Touchable";

// Room kept free for the phone's bottom tab bar under the toast.
const PHONE_TAB_BAR_CLEARANCE = 72;

export function ToastHost() {
  const { toast, hideToast } = useToast();
  const insets = useSafeAreaInsets();
  const { isTablet } = useBreakpoint();
  const { colorScheme } = useColorScheme();
  const palette = colorScheme === "dark" ? colors.dark : colors.light;

  return (
    <View
      pointerEvents="box-none"
      style={[
        StyleSheet.absoluteFill,
        {
          justifyContent: "flex-end",
          alignItems: "center",
          // On tablets the toast centres in the content area, beside the sidebar (§31).
          paddingLeft: isTablet ? SIDEBAR_WIDTH + 16 : 16,
          paddingRight: 16,
          paddingBottom: insets.bottom + (isTablet ? 24 : PHONE_TAB_BAR_CLEARANCE),
        },
      ]}
      testID="toast-host"
    >
      {toast ? (
        <Animated.View
          key={toast.id}
          entering={FadeInDown.duration(200)}
          exiting={FadeOut.duration(150)}
          style={{ width: "100%", maxWidth: 420 }}
        >
          {/* Screen readers hear it through announceForAccessibility (ToastProvider), so no live region here. */}
          <View
            className="flex-row items-center gap-3 rounded-lg border border-border bg-surface pl-4 pr-2 dark:border-border-dark dark:bg-surface-dark"
            testID="toast"
          >
            {toast.kind === "error" ? (
              <AlertCircle size={16} color={palette.danger} />
            ) : (
              <Check size={16} color={palette.accent} />
            )}
            <Touchable
              accessibilityRole="button"
              accessibilityLabel={toast.message}
              accessibilityHint="Dismisses the message"
              onPress={() => hideToast(toast.id)}
              className="flex-1 justify-center"
              testID="toast-message"
            >
              <Text className="text-sm text-text-primary dark:text-text-primary-dark">{toast.message}</Text>
            </Touchable>
            {toast.action ? (
              <Touchable
                accessibilityRole="button"
                accessibilityLabel={toast.action.label}
                onPress={() => {
                  hideToast(toast.id);
                  toast.action?.onPress();
                }}
                className="justify-center px-2"
                testID="toast-action"
              >
                <Text className="text-sm font-semibold text-accent dark:text-accent-dark">{toast.action.label}</Text>
              </Touchable>
            ) : null}
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}
