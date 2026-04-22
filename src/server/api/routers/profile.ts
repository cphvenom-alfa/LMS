import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { user } from "@/server/db/schema";
import { eq } from "drizzle-orm";

export const profileRouter = createTRPCRouter({
  me: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db.query.user.findFirst({ where: eq(user.id, ctx.session.user.id) });
  }),
  update: protectedProcedure
    .input(z.object({
      name:       z.string().min(1).max(100).optional(),
      bio:        z.string().max(500).optional(),
      phone:      z.string().max(20).optional(),
      image:      z.string().optional(),
      notifEmail: z.boolean().optional(),
      notifInApp: z.boolean().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.update(user).set({ ...input, updatedAt: new Date() }).where(eq(user.id, ctx.session.user.id));
    }),
});
