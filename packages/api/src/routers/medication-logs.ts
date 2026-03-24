import { z } from "zod/v4";
import { eq, inArray } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { protectedProcedure } from "../index";
import { createDb } from "@template/db";
import {
  medicationLogs,
  insertMedicationLogsSchema,
  updateMedicationLogsSchema,
  medicationLogsRouterOutputSchema,
} from "@template/db/schema";

export const medicationLogsRouter = {
  selectAll: protectedProcedure
    .output(z.array(medicationLogsRouterOutputSchema))
    .handler(async () => {
      const db = createDb();
      return await db.select().from(medicationLogs);
    }),

  selectById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .output(medicationLogsRouterOutputSchema)
    .handler(async ({ input }) => {
      const db = createDb();
      const results = await db
        .select()
        .from(medicationLogs)
        .where(eq(medicationLogs.id, input.id))
        .limit(1);
      if (!results[0]) {
        throw new ORPCError("NOT_FOUND", { message: "Medication log not found" });
      }
      return results[0];
    }),

  insertMany: protectedProcedure
    .input(z.object({ items: z.array(insertMedicationLogsSchema) }))
    .handler(async ({ input }) => {
      const db = createDb();
      return await db.insert(medicationLogs).values(input.items).returning();
    }),

  updateMany: protectedProcedure
    .input(z.object({ items: z.array(updateMedicationLogsSchema) }))
    .handler(async ({ input }) => {
      const db = createDb();
      const results = await Promise.all(
        input.items.map(async (item) => {
          const { id, ...data } = item;
          const updated = await db
            .update(medicationLogs)
            .set(data)
            .where(eq(medicationLogs.id, id))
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
        .delete(medicationLogs)
        .where(inArray(medicationLogs.id, input.ids));
      return { deleted: input.ids };
    }),
};
