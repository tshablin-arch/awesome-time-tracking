import { Tabs } from "expo-router";

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: "#1f6feb" }}>
      <Tabs.Screen name="index" options={{ title: "Clock" }} />
      <Tabs.Screen name="entries" options={{ title: "Timesheet" }} />
    </Tabs>
  );
}
