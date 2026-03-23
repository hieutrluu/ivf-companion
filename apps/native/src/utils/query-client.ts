import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { QueryCache, QueryClient } from "@tanstack/react-query";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import type { AppRouterClient } from "@template/api/routers/index";

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error) => {
      console.log(error);
    },
  }),
});

export const link = new RPCLink({
  url: `${process.env.EXPO_PUBLIC_WEB_URL}/rpc`,
  headers: async () => {
    if (Platform.OS === "web") return {};
    const stored = await SecureStore.getItemAsync("yboard-session");
    if (!stored) return {};
    try {
      const cookies = JSON.parse(stored);
      const cookieStr = Object.entries(cookies)
        .filter(([_, v]: any) => v?.value)
        .map(([k, v]: any) => `${k}=${v.value}`)
        .join("; ");
      return cookieStr ? { Cookie: cookieStr } : {};
    } catch {
      return {};
    }
  },
});

export const client: AppRouterClient = createORPCClient(link);

export const orpc = createTanstackQueryUtils(client);
