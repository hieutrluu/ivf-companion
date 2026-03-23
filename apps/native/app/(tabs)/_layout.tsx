import AppSidebar from "@/src/components/AppSidebar";
import { Stack } from "expo-router";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

export default function TabsLayout() {
  return (
    <SafeAreaProvider>
      <View style={{ flex: 1 }}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { paddingBottom: 80 },
          }}
        />
        <AppSidebar />
      </View>
    </SafeAreaProvider>
  );
}
