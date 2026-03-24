import { z } from "zod/v4";
import { eq, inArray } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { protectedProcedure } from "../index";
import { createDb } from "@template/db";
import {
  notificationPreferences,
  insertNotificationPreferencesSchema,
  updateNotificationPreferencesSchema,
  notificationPreferencesRouterOutputSchema,
} from "@template/db/schema";

export const notificationPreferencesRouter = {
  selectAll: protectedProcedure
    .output(z.array(notificationPreferencesRouterOutputSchema))
    .handler(async () => {
      const db = createDb();
      return await db.select().from(notificationPreferences);
    }),

  selectById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .output(notificationPreferencesRouterOutputSchema)
    .handler(async ({ input }) => {
      const db = createDb();
      const results = await db
        .select()
        .from(notificationPreferences)
        .where(eq(notificationPreferences.id, input.id))
        .limit(1);
      if (!results[0]) {
        throw new ORPCError("NOT_FOUND", {
          message: "Notification preferences not found",
        });
      }
      return results[0];
    }),

  insertMany: protectedProcedure
    .input(z.object({ items: z.array(insertNotificationPreferencesSchema) }))
    .handler(async ({ input }) => {
      const db = createDb();
      return await db
        .insert(notificationPreferences)
        .values(input.items)
        .returning();
    }),

  updateMany: protectedProcedure
    .input(z.object({ items: z.array(updateNotificationPreferencesSchema) }))
    .handler(async ({ input }) => {
      const db = createDb();
      const results = await Promise.all(
        input.items.map(async (item) => {
          const { id, ...data } = item;
          const updated = await db
            .update(notificationPreferences)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(notificationPreferences.id, id))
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
        .delete(notificationPreferences)
        .where(inArray(notificationPreferences.id, input.ids));
      return { deleted: input.ids };
    }),
};
