import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { assignment, submission, enrollment, notification, user } from "@/server/db/schema";
import { and, eq, desc } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import Pusher from "pusher";

const pusher = new Pusher({
  appId:   process.env.PUSHER_APP_ID!,
  key:     process.env.NEXT_PUBLIC_PUSHER_KEY!,
  secret:  process.env.PUSHER_SECRET!,
  cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
  useTLS:  true,
});

export const assignmentRouter = createTRPCRouter({

  byCourse: protectedProcedure
    .input(z.object({ courseId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const assignments = await ctx.db.query.assignment.findMany({
        where: eq(assignment.courseId, input.courseId),
        with:  { submissions: { columns: { id: true, studentId: true, status: true, marks: true } } },
        orderBy: desc(assignment.createdAt),
      });

      // Attach my submission if student
      const mySubmissions = await ctx.db.query.submission.findMany({
        where: eq(submission.studentId, ctx.session.user.id),
        columns: { id: true, assignmentId: true, status: true, marks: true },
      });
      const mySubMap = new Map(mySubmissions.map(s => [s.assignmentId, s]));

      return assignments.map(a => ({ ...a, mySubmission: mySubMap.get(a.id) ?? null }));
    }),

  create: protectedProcedure
    .input(z.object({
      courseId:    z.string().uuid(),
      title:       z.string().min(1).max(200),
      description: z.string().min(1),
      maxMarks:    z.number().int().positive().default(100),
      dueDate:     z.string().optional(),
      allowLate:   z.boolean().default(false),
    }))
    .mutation(async ({ ctx, input }) => {
      const [a] = await ctx.db.insert(assignment).values({
        courseId:    input.courseId,
        teacherId:   ctx.session.user.id,
        title:       input.title,
        description: input.description,
        maxMarks:    input.maxMarks,
        dueDate:     input.dueDate ? new Date(input.dueDate) : undefined,
        allowLate:   input.allowLate,
        status:      "published",
      }).returning();

      // Notify enrolled students
      const students = await ctx.db.query.enrollment.findMany({
        where: eq(enrollment.courseId, input.courseId),
        columns: { studentId: true },
      });
      if (students.length > 0) {
        await ctx.db.insert(notification).values(
          students.map(s => ({
            userId:  s.studentId,
            type:    "new_assignment" as const,
            title:   `New Assignment: ${input.title}`,
            body:    `A new assignment has been posted. Due: ${input.dueDate ? new Date(input.dueDate).toLocaleDateString() : "No deadline"}`,
            refId:   a!.id,
            refType: "assignment",
          }))
        );
        await pusher.trigger("lms", "new-assignment", { assignmentId: a!.id, courseId: input.courseId, title: input.title });
      }

      return a;
    }),

  update: protectedProcedure
    .input(z.object({
      id:          z.string().uuid(),
      title:       z.string().optional(),
      description: z.string().optional(),
      maxMarks:    z.number().int().positive().optional(),
      dueDate:     z.string().optional(),
      status:      z.enum(["draft","published","closed"]).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const { id, dueDate, ...data } = input;
      await ctx.db.update(assignment)
        .set({ ...data, dueDate: dueDate ? new Date(dueDate) : undefined, updatedAt: new Date() })
        .where(and(eq(assignment.id, id), eq(assignment.teacherId, ctx.session.user.id)));
    }),

  // ── Student submission ───────────────────────────────────

  submit: protectedProcedure
    .input(z.object({
      assignmentId: z.string().uuid(),
      content:      z.string().optional(),
      fileUrl:      z.string().optional(),
      fileName:     z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const a = await ctx.db.query.assignment.findFirst({ where: eq(assignment.id, input.assignmentId) });
      if (!a) throw new TRPCError({ code: "NOT_FOUND" });
      if (a.status !== "published") throw new TRPCError({ code: "BAD_REQUEST", message: "Assignment is not open" });

      const existing = await ctx.db.query.submission.findFirst({
        where: and(eq(submission.assignmentId, input.assignmentId), eq(submission.studentId, ctx.session.user.id)),
      });

      if (existing) {
        await ctx.db.update(submission)
          .set({ content: input.content, fileUrl: input.fileUrl, fileName: input.fileName, status: "submitted", updatedAt: new Date() })
          .where(eq(submission.id, existing.id));
        return existing;
      }

      const [sub] = await ctx.db.insert(submission).values({
        assignmentId: input.assignmentId,
        studentId:    ctx.session.user.id,
        content:      input.content,
        fileUrl:      input.fileUrl,
        fileName:     input.fileName,
      }).returning();

      // Notify teacher
      await ctx.db.insert(notification).values({
        userId:  a.teacherId,
        type:    "new_assignment",
        title:   "Assignment Submitted",
        body:    `A student submitted: "${a.title}"`,
        refId:   a.id,
        refType: "assignment",
      });

      return sub;
    }),

  // ── Teacher grading ──────────────────────────────────────

  grade: protectedProcedure
    .input(z.object({
      submissionId: z.string().uuid(),
      marks:        z.number().int().min(0),
      feedback:     z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const sub = await ctx.db.query.submission.findFirst({
        where: eq(submission.id, input.submissionId),
        with:  { assignment: { columns: { title: true, courseId: true } } },
      });
      if (!sub) throw new TRPCError({ code: "NOT_FOUND" });

      await ctx.db.update(submission)
        .set({
          marks:    input.marks,
          feedback: input.feedback,
          status:   "graded",
          gradedBy: ctx.session.user.id,
          gradedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(submission.id, input.submissionId));

      // Notify student
      await ctx.db.insert(notification).values({
        userId:  sub.studentId,
        type:    "grade_posted",
        title:   "Assignment Graded",
        body:    `Your submission for "${(sub.assignment as any)?.title}" has been graded. Marks: ${input.marks}`,
        refId:   sub.assignmentId,
        refType: "assignment",
      });
      await pusher.trigger("lms", "grade-posted", { studentId: sub.studentId, marks: input.marks });
    }),

  submissions: protectedProcedure
    .input(z.object({ assignmentId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.query.submission.findMany({
        where: eq(submission.assignmentId, input.assignmentId),
        with:  { student: { columns: { id: true, name: true, image: true, email: true } } },
        orderBy: desc(submission.submittedAt),
      });
    }),

  mySubmissions: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db.query.submission.findMany({
      where: eq(submission.studentId, ctx.session.user.id),
      with:  { assignment: { columns: { id: true, title: true, maxMarks: true, dueDate: true, courseId: true } } },
      orderBy: desc(submission.submittedAt),
    });
  }),
});
