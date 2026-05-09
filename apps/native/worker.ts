// Cloudflare Worker entrypoint that serves the static Expo web export.
// Backend data access is handled directly by InstantDB from the client —
// this worker no longer hosts an ORPC API.

import { createRequestHandler } from "expo-adapter-workers";
import { Hono } from "hono";

const requestHandler = createRequestHandler();
const app = new Hono();

app.all("*", async (c) => {
  try {
    return await requestHandler(c.req.raw, c.env, c.executionCtx);
  } catch (e) {
    const pathname = new URL(c.req.url).pathname;
    return c.text(`"${pathname}" not found ${e}`, 404);
  }
});

export default app;
