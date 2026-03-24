import { z } from "zod/v4";
import { eq, inArray } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { protectedProcedure } from "../index";
import { createDb } from "@template/db";
import {
  symptomEntries,
  insertSymptomEntriesSchema,
  updateSymptomEntriesSchema,
  symptomEntriesRouterOutputSchema,
} from "@template/db/schema";

export const symptomEntriesRouter = {
  selectAll: protectedProcedure
    .output(z.array(symptomEntriesRouterOutputSchema))
    .handler(async () => {
      const db = createDb();
      return await db.select().from(symptomEntries);
    }),

  selectById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .output(symptomEntriesRouterOutputSchema)
    .handler(async ({ input }) => {
      const db = createDb();
      const results = await db
        .select()
        .from(symptomEntries)
        .where(eq(symptomEntries.id, input.id))
        .limit(1);
      if (!results[0]) {
        throw new ORPCError("NOT_FOUND", { message: "Symptom entry not found" });
      }
      return results[0];
    }),

  insertMany: protectedProcedure
    .input(z.object({ items: z.array(insertSymptomEntriesSchema) }))
    .handler(async ({ input }) => {
      const db = createDb();
      return await db.insert(symptomEntries).values(input.items).returning();
    }),

  updateMany: protectedProcedure
    .input(z.object({ items: z.array(updateSymptomEntriesSchema) }))
    .handler(async ({ input }) => {
      const db = createDb();
      const results = await Promise.all(
        input.items.map(async (item) => {
          const { id, ...data } = item;
          const updated = await db
            .update(symptomEntries)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(symptomEntries.id, id))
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
        .delete(symptomEntries)
        .where(inArray(symptomEntries.id, input.ids));
      return { deleted: input.ids };
    }),
};
