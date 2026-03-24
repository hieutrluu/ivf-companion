import { z } from "zod/v4";
import { eq, inArray } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { protectedProcedure } from "../index";
import { createDb } from "@template/db";
import {
  otpVerifications,
  insertOtpVerificationsSchema,
  updateOtpVerificationsSchema,
  otpVerificationsRouterOutputSchema,
} from "@template/db/schema";

export const otpVerificationsRouter = {
  selectAll: protectedProcedure
    .output(z.array(otpVerificationsRouterOutputSchema))
    .handler(async () => {
      const db = createDb();
      return await db.select().from(otpVerifications);
    }),

  selectById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .output(otpVerificationsRouterOutputSchema)
    .handler(async ({ input }) => {
      const db = createDb();
      const results = await db
        .select()
        .from(otpVerifications)
        .where(eq(otpVerifications.id, input.id))
        .limit(1);
      if (!results[0]) {
        throw new ORPCError("NOT_FOUND", {
          message: "OTP verification not found",
        });
      }
      return results[0];
    }),

  insertMany: protectedProcedure
    .input(z.object({ items: z.array(insertOtpVerificationsSchema) }))
    .handler(async ({ input }) => {
      const db = createDb();
      return await db.insert(otpVerifications).values(input.items).returning();
    }),

  updateMany: protectedProcedure
    .input(z.object({ items: z.array(updateOtpVerificationsSchema) }))
    .handler(async ({ input }) => {
      const db = createDb();
      const results = await Promise.all(
        input.items.map(async (item) => {
          const { id, ...data } = item;
          const updated = await db
            .update(otpVerifications)
            .set(data)
            .where(eq(otpVerifications.id, id))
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
        .delete(otpVerifications)
        .where(inArray(otpVerifications.id, input.ids));
      return { deleted: input.ids };
    }),
};
