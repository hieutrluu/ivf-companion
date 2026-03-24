import { z } from "zod/v4";
import { eq, inArray } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { protectedProcedure } from "../index";
import { createDb } from "@template/db";
import {
  notifications,
  insertNotificationsSchema,
  updateNotificationsSchema,
  notificationsRouterOutputSchema,
} from "@template/db/schema";

export const notificationsRouter = {
  selectAll: protectedProcedure
    .output(z.array(notificationsRouterOutputSchema))
    .handler(async () => {
      const db = createDb();
      return await db.select().from(notifications);
    }),

  selectById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .output(notificationsRouterOutputSchema)
    .handler(async ({ input }) => {
      const db = createDb();
      const results = await db
        .select()
        .from(notifications)
        .where(eq(notifications.id, input.id))
        .limit(1);
      if (!results[0]) {
        throw new ORPCError("NOT_FOUND", { message: "Notification not found" });
      }
      return results[0];
    }),

  insertMany: protectedProcedure
    .input(z.object({ items: z.array(insertNotificationsSchema) }))
    .handler(async ({ input }) => {
      const db = createDb();
      return await db.insert(notifications).values(input.items).returning();
    }),

  updateMany: protectedProcedure
    .input(z.object({ items: z.array(updateNotificationsSchema) }))
    .handler(async ({ input }) => {
      const db = createDb();
      const results = await Promise.all(
        input.items.map(async (item) => {
          const { id, ...data } = item;
          const updated = await db
            .update(notifications)
            .set(data)
            .where(eq(notifications.id, id))
            .returning();
          return updated[0];
        }),
      );
      return results;
    }),

  deleteMany: protectedProcedure
    .input(z.object({ ids: z.array(z.string()) }))
    .handler(async ({ input }) => {
      const db = createDb();
      await db
        .delete(notifications)
        .where(inArray(notifications.id, input.ids));
      return { deleted: input.ids };
    }),
};
