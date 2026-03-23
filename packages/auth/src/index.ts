import { createClient } from "@yboard/auth-web";
import { env } from "../env";
import type { User } from "@yboard/auth-web";
// DO NOT REMOVE THIS EXPORT
export { env, type User };

export const auth = await createClient(env.YB_WORKOS_CLIENT_ID, {
  apiHostname: env.YB_API_HOSTNAME,
  https: env.ENVIRONMENT === "production",
  ...(env.ENVIRONMENT !== "production" && { port: 8787 }),
  organizationId: env.YB_ORGANIZATION_ID,
  redirectUri: env.YB_URL,
});
