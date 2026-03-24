import { z } from "zod/v4";
import { eq, inArray } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { protectedProcedure } from "../index";
import { createDb } from "@template/db";
import {
  checklistCompletions,
  insertChecklistCompletionsSchema,
  updateChecklistCompletionsSchema,
  checklistCompletionsRouterOutputSchema,
} from "@template/db/schema";

export const checklistCompletionsRouter = {
  selectAll: protectedProcedure
    .output(z.array(checklistCompletionsRouterOutputSchema))
    .handler(async () => {
      const db = createDb();
      return await db.select().from(checklistCompletions);
    }),

  selectById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .output(checklistCompletionsRouterOutputSchema)
    .handler(async ({ input }) => {
      const db = createDb();
      const results = await db
        .select()
        .from(checklistCompletions)
        .where(eq(checklistCompletions.id, input.id))
        .limit(1);
      if (!results[0]) {
        throw new ORPCError("NOT_FOUND", {
          message: "Checklist completion not found",
        });
      }
      return results[0];
    }),

  insertMany: protectedProcedure
    .input(z.object({ items: z.array(insertChecklistCompletionsSchema) }))
    .handler(async ({ input }) => {
      const db = createDb();
      return await db
        .insert(checklistCompletions)
        .values(input.items)
        .returning();
    }),

  updateMany: protectedProcedure
    .input(z.object({ items: z.array(updateChecklistCompletionsSchema) }))
    .handler(async ({ input }) => {
      const db = createDb();
      const results = await Promise.all(
        input.items.map(async (item) => {
          const { id, ...data } = item;
          const updated = await db
            .update(checklistCompletions)
            .set(data)
            .where(eq(checklistCompletions.id, id))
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
        .delete(checklistCompletions)
        .where(inArray(checklistCompletions.id, input.ids));
      return { deleted: input.ids };
    }),
};
