import { useEffect, useState, type ReactNode } from "react";
import { View, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";

export const SKELETON_DELAY_MS = 150;

export function useDelayedFlag(delayMs: number): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setOn(true), delayMs);
    return () => clearTimeout(timer);
  }, [delayMs]);
  return on;
}

// Only appears when loading takes longer than 150ms, so quick loads don't flicker (§29).
export function Skeleton({ children, testID = "skeleton" }: { children: ReactNode; testID?: string }) {
  const visible = useDelayedFlag(SKELETON_DELAY_MS);
  if (!visible) return null;
  return (
    <View accessible accessibilityLabel="Loading" testID={testID}>
      {children}
    </View>
  );
}

// A grey bar with a slow pulse — still when Reduce Motion is on (§15).
// Classes go on the inner View: NativeWind doesn't style Reanimated components.
export function SkeletonBlock({ className = "", style }: { className?: string; style?: ViewStyle }) {
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(1);
  useEffect(() => {
    if (!reduceMotion) opacity.value = withRepeat(withTiming(0.5, { duration: 800 }), -1, true);
  }, [reduceMotion, opacity]);
  const pulse = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View style={[pulse, style]}>
      <View className={`rounded-sm bg-border dark:bg-border-dark ${className}`} />
    </Animated.View>
  );
}

export function TaskListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <Skeleton>
      {Array.from({ length: rows }, (_, index) => (
        <View key={index} className="flex-row items-start gap-3 border-b border-border py-3 dark:border-border-dark">
          <SkeletonBlock className="h-6 w-6" />
          <View className="flex-1 gap-2">
            <SkeletonBlock className="h-4 w-2/3" />
            <SkeletonBlock className="h-3 w-1/3" />
          </View>
        </View>
      ))}
    </Skeleton>
  );
}

export function RowsSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <Skeleton>
      <View className="gap-3">
        {Array.from({ length: rows }, (_, index) => (
          <SkeletonBlock key={index} className="h-11 w-full" />
        ))}
      </View>
    </Skeleton>
  );
}

export function FormSkeleton() {
  return (
    <Skeleton>
      <View className="gap-5 px-4 pt-4">
        {Array.from({ length: 4 }, (_, index) => (
          <View key={index} className="gap-2">
            <SkeletonBlock className="h-3 w-24" />
            <SkeletonBlock className="h-11 w-full" />
          </View>
        ))}
      </View>
    </Skeleton>
  );
}

export function StatsSkeleton() {
  return (
    <Skeleton>
      <View className="gap-4">
        <SkeletonBlock className="h-40 w-full" />
        <View className="flex-row gap-2">
          <SkeletonBlock className="h-24" style={{ flex: 1 }} />
          <SkeletonBlock className="h-24" style={{ flex: 1 }} />
          <SkeletonBlock className="h-24" style={{ flex: 1 }} />
        </View>
      </View>
    </Skeleton>
  );
}
