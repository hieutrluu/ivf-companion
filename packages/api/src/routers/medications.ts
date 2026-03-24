import { z } from "zod/v4";
import { eq, inArray } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { protectedProcedure } from "../index";
import { createDb } from "@template/db";
import {
  medications,
  insertMedicationsSchema,
  updateMedicationsSchema,
  medicationsRouterOutputSchema,
} from "@template/db/schema";

export const medicationsRouter = {
  selectAll: protectedProcedure
    .output(z.array(medicationsRouterOutputSchema))
    .handler(async () => {
      const db = createDb();
      return await db.select().from(medications);
    }),

  selectById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .output(medicationsRouterOutputSchema)
    .handler(async ({ input }) => {
      const db = createDb();
      const results = await db
        .select()
        .from(medications)
        .where(eq(medications.id, input.id))
        .limit(1);
      if (!results[0]) {
        throw new ORPCError("NOT_FOUND", { message: "Medication not found" });
      }
      return results[0];
    }),

  insertMany: protectedProcedure
    .input(z.object({ items: z.array(insertMedicationsSchema) }))
    .handler(async ({ input }) => {
      const db = createDb();
      return await db.insert(medications).values(input.items).returning();
    }),

  updateMany: protectedProcedure
    .input(z.object({ items: z.array(updateMedicationsSchema) }))
    .handler(async ({ input }) => {
      const db = createDb();
      const results = await Promise.all(
        input.items.map(async (item) => {
          const { id, ...data } = item;
          const updated = await db
            .update(medications)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(medications.id, id))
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
      await db.delete(medications).where(inArray(medications.id, input.ids));
      return { deleted: input.ids };
    }),
};
