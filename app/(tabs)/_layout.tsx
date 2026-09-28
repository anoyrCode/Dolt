import { Tabs } from "expo-router";
import { AppTabBar } from "../../src/components/layout/AppTabBar";
import { useTabBarPosition } from "../../src/hooks/useTabBarPosition";

export default function TabsLayout() {
  const tabBarPosition = useTabBarPosition();

  return (
    <Tabs
      screenOptions={{ headerShown: false, tabBarPosition }}
      tabBar={(props) => <AppTabBar {...props} />}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="tasks" />
      <Tabs.Screen name="stats" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}
