import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { announcement, enrollment, notification } from "@/server/db/schema";
import { and, eq, desc, or } from "drizzle-orm";
import Pusher from "pusher";

const pusher = new Pusher({
  appId:   process.env.PUSHER_APP_ID!,
  key:     process.env.NEXT_PUBLIC_PUSHER_KEY!,
  secret:  process.env.PUSHER_SECRET!,
  cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
  useTLS:  true,
});

export const announcementRouter = createTRPCRouter({

  list: protectedProcedure
    .input(z.object({ courseId: z.string().uuid().optional() }))
    .query(async ({ ctx, input }) => {
      const filters = input?.courseId
        ? [eq(announcement.courseId, input.courseId)]
        : [eq(announcement.isGlobal, true)];

      return ctx.db.query.announcement.findMany({
        where: and(...filters),
        with:  { author: { columns: { id: true, name: true, image: true, role: true } } },
        orderBy: [desc(announcement.isPinned), desc(announcement.createdAt)],
      });
    }),

  create: protectedProcedure
    .input(z.object({
      courseId: z.string().uuid().optional(),
      title:    z.string().min(1).max(200),
      content:  z.string().min(1),
      isPinned: z.boolean().default(false),
      isGlobal: z.boolean().default(false),
    }))
    .mutation(async ({ ctx, input }) => {
      const [ann] = await ctx.db.insert(announcement).values({
        courseId: input.courseId,
        authorId: ctx.session.user.id,
        title:    input.title,
        content:  input.content,
        isPinned: input.isPinned,
        isGlobal: input.isGlobal,
      }).returning();

      // Notify students
      if (input.courseId) {
        const students = await ctx.db.query.enrollment.findMany({
          where: eq(enrollment.courseId, input.courseId),
          columns: { studentId: true },
        });
        if (students.length > 0) {
          await ctx.db.insert(notification).values(
            students.map(s => ({
              userId:  s.studentId,
              type:    "announcement" as const,
              title:   `Announcement: ${input.title}`,
              body:    input.content.replace(/<[^>]+>/g, "").slice(0, 100),
              refId:   input.courseId,
              refType: "course",
            }))
          );
          await pusher.trigger("lms", "announcement", { courseId: input.courseId, title: input.title });
        }
      }

      return ann;
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.delete(announcement).where(eq(announcement.id, input.id));
    }),
});

