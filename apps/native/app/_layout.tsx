import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { QueryClientProvider } from "@tanstack/react-query";
import { YboardAuthProvider } from "@yboard/auth-mobile";
import * as AuthSession from "expo-auth-session";
import { Stack } from "expo-router";
import React from "react";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ErrorBoundary } from "@/src/components/error-boundary/ErrorBoundary";
import { queryClient } from "@/src/utils/query-client";
import "@/global.css";

const redirectUri = AuthSession.makeRedirectUri({
  native: "yboardstarter:",
}).toString();

function validateEnvVars() {
  const missing: string[] = [];
  if (!process.env.EXPO_PUBLIC_WORKOS_CLIENT_ID) {
    missing.push("EXPO_PUBLIC_WORKOS_CLIENT_ID");
  }
  if (!process.env.EXPO_PUBLIC_ORGANIZATION_ID) {
    missing.push("EXPO_PUBLIC_ORGANIZATION_ID");
  }
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}. Run \`yboard dev\` to start the app with the correct environment.`,
    );
  }
}

export default function RootLayout() {
  validateEnvVars();

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <BottomSheetModalProvider>
          <SafeAreaProvider>
            <QueryClientProvider client={queryClient}>
              <YboardAuthProvider
                redirectUri={redirectUri}
                clientId={process.env.EXPO_PUBLIC_WORKOS_CLIENT_ID!}
                apiHostname={process.env.EXPO_PUBLIC_API_HOSTNAME}
                https={true}
                organizationId={process.env.EXPO_PUBLIC_ORGANIZATION_ID!}
              >
                <View style={{ flex: 1 }}>
                  <Stack>
                    <Stack.Screen
                      name="(tabs)"
                      options={{ headerShown: false }}
                    />
                  </Stack>
                </View>
              </YboardAuthProvider>
            </QueryClientProvider>
          </SafeAreaProvider>
        </BottomSheetModalProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}
