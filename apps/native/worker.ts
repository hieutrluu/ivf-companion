import { createRequestHandler } from "expo-adapter-workers";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { RPCHandler } from "@orpc/server/fetch";
import { onError } from "@orpc/server";
import { createContext } from "@template/api/context";
import { appRouter } from "@template/api/routers/index";

const requestHandler = createRequestHandler();

const rpcHandler = new RPCHandler(appRouter, {
  interceptors: [
    onError((error) => {
      console.error(JSON.stringify(error));
    }),
  ],
});

const app = new Hono();

app.use(
  "/rpc/*",
  cors({
    origin: (origin) => {
      if (!origin) return "";
      if (origin.startsWith("exp://")) return origin;
      try {
        const url = new URL(origin);
        if (url.hostname.endsWith(".yboard.app")) return origin;
      } catch {}
      return "";
    },
    credentials: true,
    allowHeaders: ["Content-Type", "Cookie", "X-Organization-Id"],
  }),
);

app.all("/rpc/*", async (c) => {
  const context = await createContext({ context: c });
  const { matched, response } = await rpcHandler.handle(c.req.raw, {
    prefix: "/rpc",
    context,
  });
  if (matched) {
    return c.newResponse(response.body, response);
  }
  return c.text("Not found", 404);
});

app.all("*", async (c) => {
  try {
    return await requestHandler(c.req.raw, c.env, c.executionCtx);
  } catch (e) {
    const pathname = new URL(c.req.url).pathname;
    return c.text(`"${pathname}" not found ${e}`, 404);
  }
});

export default app;
