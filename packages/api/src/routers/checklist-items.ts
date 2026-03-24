import { z } from "zod/v4";
import { eq, inArray } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { protectedProcedure } from "../index";
import { createDb } from "@template/db";
import {
  checklistItems,
  insertChecklistItemsSchema,
  updateChecklistItemsSchema,
  checklistItemsRouterOutputSchema,
} from "@template/db/schema";

export const checklistItemsRouter = {
  selectAll: protectedProcedure
    .output(z.array(checklistItemsRouterOutputSchema))
    .handler(async () => {
      const db = createDb();
      return await db.select().from(checklistItems);
    }),

  selectById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .output(checklistItemsRouterOutputSchema)
    .handler(async ({ input }) => {
      const db = createDb();
      const results = await db
        .select()
        .from(checklistItems)
        .where(eq(checklistItems.id, input.id))
        .limit(1);
      if (!results[0]) {
        throw new ORPCError("NOT_FOUND", { message: "Checklist item not found" });
      }
      return results[0];
    }),

  insertMany: protectedProcedure
    .input(z.object({ items: z.array(insertChecklistItemsSchema) }))
    .handler(async ({ input }) => {
      const db = createDb();
      return await db.insert(checklistItems).values(input.items).returning();
    }),

  updateMany: protectedProcedure
    .input(z.object({ items: z.array(updateChecklistItemsSchema) }))
    .handler(async ({ input }) => {
      const db = createDb();
      const results = await Promise.all(
        input.items.map(async (item) => {
          const { id, ...data } = item;
          const updated = await db
            .update(checklistItems)
            .set(data)
            .where(eq(checklistItems.id, id))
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
        .delete(checklistItems)
        .where(inArray(checklistItems.id, input.ids));
      return { deleted: input.ids };
    }),
};
