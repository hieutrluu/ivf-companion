import "react-native-get-random-values";
import { init } from "@instantdb/react-native";
import schema from "@/instant.schema";

const appId = process.env.EXPO_PUBLIC_INSTANT_APP_ID;

if (!appId) {
  throw new Error(
    "Missing EXPO_PUBLIC_INSTANT_APP_ID. Add it to apps/native/.env",
  );
}

export const db = init({ appId, schema });
