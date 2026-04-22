import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { course, user, enrollment, notification, category } from "@/server/db/schema";
import { eq, desc } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

async function requireAdmin(ctx: any) {
  const dbUser = await ctx.db.query.user.findFirst({
    where: eq(user.id, ctx.session.user.id), columns: { role: true },
  });
  if (dbUser?.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
}

export const adminRouter = createTRPCRouter({

  stats: protectedProcedure.query(async ({ ctx }) => {
    await requireAdmin(ctx);
    const [users, courses, enrollments] = await Promise.all([
      ctx.db.query.user.findMany({ columns: { id: true, role: true, isActive: true } }),
      ctx.db.query.course.findMany({ columns: { id: true, status: true } }),
      ctx.db.query.enrollment.findMany({ columns: { id: true } }),
    ]);
    return {
      totalUsers:    users.length,
      students:      users.filter(u => u.role === "student").length,
      teachers:      users.filter(u => u.role === "teacher").length,
      totalCourses:  courses.length,
      published:     courses.filter(c => c.status === "published").length,
      pending:       courses.filter(c => c.status === "pending_approval").length,
      totalEnrollments: enrollments.length,
    };
  }),

  pendingCourses: protectedProcedure.query(async ({ ctx }) => {
    await requireAdmin(ctx);
    return ctx.db.query.course.findMany({
      where: eq(course.status, "pending_approval"),
      with:  { teacher: { columns: { id: true, name: true, email: true } }, category: { columns: { id: true, name: true } } },
      orderBy: desc(course.createdAt),
    });
  }),

  allCourses: protectedProcedure.query(async ({ ctx }) => {
    await requireAdmin(ctx);
    return ctx.db.query.course.findMany({
      with: {
        teacher:     { columns: { id: true, name: true } },
        enrollments: { columns: { id: true } },
      },
      orderBy: desc(course.createdAt),
    });
  }),

  approveCourse: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireAdmin(ctx);
      const c = await ctx.db.query.course.findFirst({ where: eq(course.id, input.id) });
      if (!c) throw new TRPCError({ code: "NOT_FOUND" });
      await ctx.db.update(course)
        .set({ status: "published", updatedAt: new Date() })
        .where(eq(course.id, input.id));
      await ctx.db.insert(notification).values({
        userId:  c.teacherId,
        type:    "course_approved",
        title:   "Course Approved! 🎉",
        body:    `Your course "${c.title}" has been approved and is now live.`,
        refId:   c.id,
        refType: "course",
      });
    }),

  rejectCourse: protectedProcedure
    .input(z.object({ id: z.string().uuid(), note: z.string().min(5) }))
    .mutation(async ({ ctx, input }) => {
      await requireAdmin(ctx);
      const c = await ctx.db.query.course.findFirst({ where: eq(course.id, input.id) });
      if (!c) throw new TRPCError({ code: "NOT_FOUND" });
      await ctx.db.update(course)
        .set({ status: "draft", adminNote: input.note, updatedAt: new Date() })
        .where(eq(course.id, input.id));
      await ctx.db.insert(notification).values({
        userId:  c.teacherId,
        type:    "course_approved",
        title:   "Course Needs Revision",
        body:    `Your course "${c.title}" was not approved. Reason: ${input.note}`,
        refId:   c.id,
        refType: "course",
      });
    }),

  allUsers: protectedProcedure.query(async ({ ctx }) => {
    await requireAdmin(ctx);
    return ctx.db.query.user.findMany({ orderBy: desc(user.createdAt) });
  }),

  setUserRole: protectedProcedure
    .input(z.object({ userId: z.string(), role: z.enum(["student","teacher","admin"]) }))
    .mutation(async ({ ctx, input }) => {
      await requireAdmin(ctx);
      await ctx.db.update(user).set({ role: input.role, updatedAt: new Date() }).where(eq(user.id, input.userId));
    }),

  toggleUserActive: protectedProcedure
    .input(z.object({ userId: z.string(), isActive: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      await requireAdmin(ctx);
      await ctx.db.update(user).set({ isActive: input.isActive, updatedAt: new Date() }).where(eq(user.id, input.userId));
    }),

  createCategory: protectedProcedure
    .input(z.object({ name: z.string(), slug: z.string(), icon: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      await requireAdmin(ctx);
      const [cat] = await ctx.db.insert(category).values(input).returning();
      return cat;
    }),
});

