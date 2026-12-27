import { Tabs } from "expo-router";

import { CustomTabBar, TAB_BAR_HEIGHT } from "@/components/navigation/CustomTabBar";

function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        // CustomTabBar renders its own bar; this only tells the framework our
        // real height, so scene content gets padded correctly (see getTabBarHeight
        // in expo-router's BottomTabBar).
        tabBarStyle: { height: TAB_BAR_HEIGHT },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="search" options={{ title: "Search" }} />
      <Tabs.Screen name="loops" options={{ title: "Loops" }} />
      <Tabs.Screen name="new" options={{ title: "Commit" }} />
      <Tabs.Screen name="chat" options={{ title: "Chat" }} />
      <Tabs.Screen name="today" options={{ title: "Today" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}

export default TabLayout;
