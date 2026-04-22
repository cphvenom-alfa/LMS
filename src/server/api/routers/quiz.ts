import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { quiz, quizQuestion, quizAttempt, enrollment, notification } from "@/server/db/schema";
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

export const quizRouter = createTRPCRouter({

  byCourse: protectedProcedure
    .input(z.object({ courseId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const quizzes = await ctx.db.query.quiz.findMany({
        where: eq(quiz.courseId, input.courseId),
        with: { questions: { columns: { id: true } } },
        orderBy: desc(quiz.createdAt),
      });
      const myAttempts = await ctx.db.query.quizAttempt.findMany({
        where: eq(quizAttempt.studentId, ctx.session.user.id),
        columns: { quizId: true, score: true, isPassed: true, submittedAt: true },
      });
      const attemptMap = new Map(myAttempts.map(a => [a.quizId, a]));
      return quizzes.map(q => ({ ...q, questionCount: q.questions.length, myAttempt: attemptMap.get(q.id) ?? null }));
    }),

  byId: protectedProcedure
    .input(z.object({ id: z.string().uuid(), includeAnswers: z.boolean().default(false) }))
    .query(async ({ ctx, input }) => {
      const q = await ctx.db.query.quiz.findFirst({
        where: eq(quiz.id, input.id),
        with: { questions: { orderBy: desc(quizQuestion.order) } },
      });
      if (!q) throw new TRPCError({ code: "NOT_FOUND" });

      // Hide correct answers unless teacher or after attempt
      if (!input.includeAnswers) {
        return {
          ...q,
          questions: q.questions.map(({ correctAnswer, explanation, ...rest }) => rest),
        };
      }
      return q;
    }),

  create: protectedProcedure
    .input(z.object({
      courseId:     z.string().uuid(),
      title:        z.string().min(1).max(200),
      description:  z.string().optional(),
      duration:     z.number().int().positive().optional(),
      passingMarks: z.number().int().min(0).default(0),
      startTime:    z.string().optional(),
      endTime:      z.string().optional(),
      allowReview:  z.boolean().default(true),
    }))
    .mutation(async ({ ctx, input }) => {
      const [q] = await ctx.db.insert(quiz).values({
        courseId:     input.courseId,
        teacherId:    ctx.session.user.id,
        title:        input.title,
        description:  input.description,
        duration:     input.duration,
        passingMarks: input.passingMarks,
        startTime:    input.startTime ? new Date(input.startTime) : undefined,
        endTime:      input.endTime   ? new Date(input.endTime)   : undefined,
        allowReview:  input.allowReview,
      }).returning();

      return q;
    }),

  addQuestion: protectedProcedure
    .input(z.object({
      quizId:        z.string().uuid(),
      question:      z.string().min(1),
      type:          z.enum(["mcq","true_false","short_answer"]),
      options:       z.array(z.string()).optional(),
      correctAnswer: z.string().min(1),
      marks:         z.number().int().positive().default(1),
      explanation:   z.string().optional(),
      order:         z.number().int().default(0),
    }))
    .mutation(async ({ ctx, input }) => {
      const [q] = await ctx.db.insert(quizQuestion).values(input).returning();

      // Update total marks
      const allQs = await ctx.db.query.quizQuestion.findMany({
        where: eq(quizQuestion.quizId, input.quizId),
        columns: { marks: true },
      });
      const total = allQs.reduce((s, q) => s + q.marks, 0);
      await ctx.db.update(quiz).set({ totalMarks: total }).where(eq(quiz.id, input.quizId));

      return q;
    }),

  publish: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const q = await ctx.db.query.quiz.findFirst({ where: eq(quiz.id, input.id) });
      if (!q) throw new TRPCError({ code: "NOT_FOUND" });

      await ctx.db.update(quiz)
        .set({ status: "published", updatedAt: new Date() })
        .where(eq(quiz.id, input.id));

      // Notify enrolled students
      const students = await ctx.db.query.enrollment.findMany({
        where: eq(enrollment.courseId, q.courseId),
        columns: { studentId: true },
      });
      if (students.length > 0) {
        await ctx.db.insert(notification).values(
          students.map(s => ({
            userId:  s.studentId,
            type:    "new_quiz" as const,
            title:   `New Quiz: ${q.title}`,
            body:    `A new quiz is available. ${q.duration ? `Duration: ${q.duration} minutes` : "No time limit"}`,
            refId:   q.id,
            refType: "quiz",
          }))
        );
        await pusher.trigger("lms", "new-quiz", { quizId: q.id, courseId: q.courseId, title: q.title });
      }
    }),

  // ── Student attempt ──────────────────────────────────────

  submitAttempt: protectedProcedure
    .input(z.object({
      quizId:    z.string().uuid(),
      answers:   z.record(z.string()),  // { questionId: answer }
      timeTaken: z.number().int().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.query.quizAttempt.findFirst({
        where: and(eq(quizAttempt.quizId, input.quizId), eq(quizAttempt.studentId, ctx.session.user.id)),
      });
      if (existing?.submittedAt) throw new TRPCError({ code: "BAD_REQUEST", message: "Already attempted" });

      const questions = await ctx.db.query.quizQuestion.findMany({
        where: eq(quizQuestion.quizId, input.quizId),
      });
      const q = await ctx.db.query.quiz.findFirst({ where: eq(quiz.id, input.quizId) });
      if (!q) throw new TRPCError({ code: "NOT_FOUND" });

      // Auto-grade MCQ + true_false
      let score = 0;
      for (const question of questions) {
        const answer = input.answers[question.id];
        if (question.type !== "short_answer" && answer?.toLowerCase() === question.correctAnswer.toLowerCase()) {
          score += question.marks;
        }
      }

      const isPassed = score >= q.passingMarks;

      const [attempt] = await ctx.db.insert(quizAttempt).values({
        quizId:     input.quizId,
        studentId:  ctx.session.user.id,
        answers:    JSON.stringify(input.answers),
        score,
        totalMarks: q.totalMarks,
        isPassed,
        timeTaken:  input.timeTaken,
        submittedAt: new Date(),
      }).returning();

      return { ...attempt, isPassed, score, totalMarks: q.totalMarks };
    }),

  myAttempts: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db.query.quizAttempt.findMany({
      where: eq(quizAttempt.studentId, ctx.session.user.id),
      with:  { quiz: { columns: { id: true, title: true, courseId: true, totalMarks: true } } },
      orderBy: desc(quizAttempt.startedAt),
    });
  }),
});
