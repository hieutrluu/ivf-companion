import { z } from "zod/v4";
import { eq, inArray } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { protectedProcedure } from "../index";
import { createDb } from "@template/db";
import {
  patientProfiles,
  insertPatientProfilesSchema,
  updatePatientProfilesSchema,
  patientProfilesRouterOutputSchema,
} from "@template/db/schema";

export const patientProfilesRouter = {
  selectAll: protectedProcedure
    .output(z.array(patientProfilesRouterOutputSchema))
    .handler(async () => {
      const db = createDb();
      return await db.select().from(patientProfiles);
    }),

  selectById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .output(patientProfilesRouterOutputSchema)
    .handler(async ({ input }) => {
      const db = createDb();
      const results = await db
        .select()
        .from(patientProfiles)
        .where(eq(patientProfiles.id, input.id))
        .limit(1);
      if (!results[0]) {
        throw new ORPCError("NOT_FOUND", { message: "Patient profile not found" });
      }
      return results[0];
    }),

  insertMany: protectedProcedure
    .input(z.object({ items: z.array(insertPatientProfilesSchema) }))
    .handler(async ({ input }) => {
      const db = createDb();
      return await db.insert(patientProfiles).values(input.items).returning();
    }),

  updateMany: protectedProcedure
    .input(z.object({ items: z.array(updatePatientProfilesSchema) }))
    .handler(async ({ input }) => {
      const db = createDb();
      const results = await Promise.all(
        input.items.map(async (item) => {
          const { id, ...data } = item;
          const updated = await db
            .update(patientProfiles)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(patientProfiles.id, id))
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
        .delete(patientProfiles)
        .where(inArray(patientProfiles.id, input.ids));
      return { deleted: input.ids };
    }),
};
