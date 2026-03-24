import { z } from "zod/v4";
import { eq, inArray } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { protectedProcedure } from "../index";
import { createDb } from "@template/db";
import {
  nursePatientAssignments,
  insertNursePatientAssignmentsSchema,
  updateNursePatientAssignmentsSchema,
  nursePatientAssignmentsRouterOutputSchema,
} from "@template/db/schema";

export const nursePatientAssignmentsRouter = {
  selectAll: protectedProcedure
    .output(z.array(nursePatientAssignmentsRouterOutputSchema))
    .handler(async () => {
      const db = createDb();
      return await db.select().from(nursePatientAssignments);
    }),

  selectById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .output(nursePatientAssignmentsRouterOutputSchema)
    .handler(async ({ input }) => {
      const db = createDb();
      const results = await db
        .select()
        .from(nursePatientAssignments)
        .where(eq(nursePatientAssignments.id, input.id))
        .limit(1);
      if (!results[0]) {
        throw new ORPCError("NOT_FOUND", {
          message: "Assignment not found",
        });
      }
      return results[0];
    }),

  insertMany: protectedProcedure
    .input(z.object({ items: z.array(insertNursePatientAssignmentsSchema) }))
    .handler(async ({ input }) => {
      const db = createDb();
      return await db
        .insert(nursePatientAssignments)
        .values(input.items)
        .returning();
    }),

  updateMany: protectedProcedure
    .input(z.object({ items: z.array(updateNursePatientAssignmentsSchema) }))
    .handler(async ({ input }) => {
      const db = createDb();
      const results = await Promise.all(
        input.items.map(async (item) => {
          const { id, ...data } = item;
          const updated = await db
            .update(nursePatientAssignments)
            .set(data)
            .where(eq(nursePatientAssignments.id, id))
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
        .delete(nursePatientAssignments)
        .where(inArray(nursePatientAssignments.id, input.ids));
      return { deleted: input.ids };
    }),
};
