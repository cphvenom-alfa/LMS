import { z } from "zod";
import { createTRPCRouter, protectedProcedure, publicProcedure } from "@/server/api/trpc";
import {
  course, courseModule, material, enrollment, materialProgress,
  notification, user, category,
} from "@/server/db/schema";
import { and, eq, desc, ilike, or, ne } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import Pusher from "pusher";

const pusher = new Pusher({
  appId:   process.env.PUSHER_APP_ID!,
  key:     process.env.NEXT_PUBLIC_PUSHER_KEY!,
  secret:  process.env.PUSHER_SECRET!,
  cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
  useTLS:  true,
});

async function getRole(ctx: any) {
  const dbUser = await ctx.db.query.user.findFirst({
    where: eq(user.id, ctx.session.user.id),
    columns: { role: true },
  });
  return dbUser?.role ?? "student";
}

export const courseRouter = createTRPCRouter({

  // ── Public browse ────────────────────────────────────────

  list: publicProcedure
    .input(z.object({
      search:     z.string().optional(),
      categoryId: z.string().uuid().optional(),
      difficulty: z.string().optional(),
      limit:      z.number().default(12),
      offset:     z.number().default(0),
    }).optional())
    .query(async ({ ctx, input }) => {
      const filters = [eq(course.status, "published")];
      if (input?.search) {
        filters.push(or(
          ilike(course.title,       `%${input.search}%`),
          ilike(course.description, `%${input.search}%`),
        )!);
      }
      if (input?.categoryId) filters.push(eq(course.categoryId, input.categoryId));
      if (input?.difficulty && input.difficulty !== "all") {
        filters.push(eq(course.difficulty, input.difficulty as any));
      }

      const courses = await ctx.db.query.course.findMany({
        where: and(...filters),
        with: {
          teacher:     { columns: { id: true, name: true, image: true } },
          category:    { columns: { id: true, name: true, icon: true } },
          enrollments: { columns: { id: true } },
        },
        orderBy: desc(course.createdAt),
        limit:   input?.limit  ?? 12,
        offset:  input?.offset ?? 0,
      });

      // Attach enrollment status if logged in
      let enrolledIds = new Set<string>();
      if (ctx.session?.user) {
        const myEnrollments = await ctx.db.query.enrollment.findMany({
          where: eq(enrollment.studentId, ctx.session.user.id),
          columns: { courseId: true },
        });
        enrolledIds = new Set(myEnrollments.map(e => e.courseId));
      }

      return courses.map(c => ({
        ...c,
        enrollmentCount: c.enrollments.length,
        isEnrolled:      enrolledIds.has(c.id),
      }));
    }),

    bySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ ctx, input }) => {
      const c = await ctx.db.query.course.findFirst({
        where: eq(course.slug, input.slug),
        with: {
          teacher:  { columns: { id: true, name: true, image: true, bio: true } },
          category: { columns: { id: true, name: true } },
          modules: {
            // ✅ asc so Module 1 comes before Module 2
            orderBy: (courseModule: any, { asc }: any) => [asc(courseModule.order)],
            with: {
              materials: {
                orderBy: (material: any, { asc }: any) => [asc(material.order)],
                columns: {
                  id: true, title: true, type: true, isPreview: true,
                  duration: true, order: true,
                },
              },
            },
          },
          enrollments: { columns: { id: true } },
        },
      });
      if (!c) throw new TRPCError({ code: "NOT_FOUND" });

      let myEnrollment = null;
      if (ctx.session?.user) {
        myEnrollment = await ctx.db.query.enrollment.findFirst({
          where: and(
            eq(enrollment.studentId, ctx.session.user.id),
            eq(enrollment.courseId,  c.id),
          ),
        });
      }

      return { ...c, enrollmentCount: c.enrollments.length, myEnrollment };
    }),


  // Teacher's own courses
    myCourses: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db.query.course.findMany({
      where: eq(course.teacherId, ctx.session.user.id),
      with: {
        // ✅ Include enrollments count
        enrollments: { columns: { id: true } },
        // ✅ Include category
        category: { columns: { id: true, name: true } },
        // ✅ FIXED: include modules with their materials
        modules: {
          orderBy: (courseModule: any, { asc }: any) => [asc(courseModule.order)],
          with: {
            materials: {
              orderBy: (material: any, { asc }: any) => [asc(material.order)],
              columns: {
                id:        true,
                title:     true,
                type:      true,
                isPreview: true,
                duration:  true,
                order:     true,
                fileUrl:   true,
                content:   true,
              },
            },
          },
        },
      },
      orderBy: desc(course.updatedAt),
    });
  }),



  // ── CRUD ────────────────────────────────────────────────

  create: protectedProcedure
    .input(z.object({
      title:       z.string().min(3).max(200),
      description: z.string().min(10),
      thumbnail:   z.string().optional(),
      difficulty:  z.enum(["beginner","intermediate","advanced"]).default("beginner"),
      language:    z.string().default("English"),
      categoryId:  z.string().uuid().optional(),
      tags:        z.array(z.string()).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const role = await getRole(ctx);
      if (role !== "teacher" && role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });

      const slug = input.title.toLowerCase()
        .replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
        + "-" + Date.now();

      const [c] = await ctx.db.insert(course).values({
        teacherId:   ctx.session.user.id,
        title:       input.title,
        slug,
        description: input.description,
        thumbnail:   input.thumbnail,
        difficulty:  input.difficulty,
        language:    input.language,
        categoryId:  input.categoryId,
        tags:        input.tags ?? [],
      }).returning();
      return c;
    }),

  update: protectedProcedure
    .input(z.object({
      id:          z.string().uuid(),
      title:       z.string().min(3).max(200).optional(),
      description: z.string().min(10).optional(),
      thumbnail:   z.string().optional(),
      difficulty:  z.enum(["beginner","intermediate","advanced"]).optional(),
      language:    z.string().optional(),
      categoryId:  z.string().uuid().optional(),
      tags:        z.array(z.string()).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.query.course.findFirst({
        where: and(eq(course.id, input.id), eq(course.teacherId, ctx.session.user.id)),
      });
      if (!existing) throw new TRPCError({ code: "FORBIDDEN" });
      const { id, ...data } = input;
      await ctx.db.update(course)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(course.id, id));
    }),

  submitForReview: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.query.course.findFirst({
        where: and(eq(course.id, input.id), eq(course.teacherId, ctx.session.user.id)),
      });
      if (!existing) throw new TRPCError({ code: "FORBIDDEN" });
      await ctx.db.update(course)
        .set({ status: "pending_approval", updatedAt: new Date() })
        .where(eq(course.id, input.id));
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const role = await getRole(ctx);
      const existing = await ctx.db.query.course.findFirst({ where: eq(course.id, input.id) });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });
      if (existing.teacherId !== ctx.session.user.id && role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN" });
      }
      await ctx.db.delete(course).where(eq(course.id, input.id));
    }),

  // ── Modules ─────────────────────────────────────────────

  addModule: protectedProcedure
    .input(z.object({
      courseId:    z.string().uuid(),
      title:       z.string().min(1).max(200),
      description: z.string().optional(),
      order:       z.number().int().default(0),
    }))
    .mutation(async ({ ctx, input }) => {
      const c = await ctx.db.query.course.findFirst({ where: eq(course.id, input.courseId) });
      if (!c || c.teacherId !== ctx.session.user.id) throw new TRPCError({ code: "FORBIDDEN" });
      const [mod] = await ctx.db.insert(courseModule).values(input).returning();
      await ctx.db.update(course)
        .set({ totalModules: c.totalModules + 1 })
        .where(eq(course.id, input.courseId));
      return mod;
    }),

  updateModule: protectedProcedure
    .input(z.object({ id: z.string().uuid(), title: z.string().optional(), description: z.string().optional(), order: z.number().optional() }))
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;
      await ctx.db.update(courseModule).set(data).where(eq(courseModule.id, id));
    }),

  deleteModule: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.delete(courseModule).where(eq(courseModule.id, input.id));
    }),

  // ── Materials ────────────────────────────────────────────

  addMaterial: protectedProcedure
    .input(z.object({
      moduleId:  z.string().uuid(),
      courseId:  z.string().uuid(),
      title:     z.string().min(1).max(200),
      type:      z.enum(["pdf","video","image","link","note"]),
      content:   z.string().optional(),
      fileUrl:   z.string().optional(),
      fileName:  z.string().optional(),
      fileSize:  z.number().optional(),
      duration:  z.number().optional(),
      order:     z.number().default(0),
      isPreview: z.boolean().default(false),
    }))
    .mutation(async ({ ctx, input }) => {
      const c = await ctx.db.query.course.findFirst({ where: eq(course.id, input.courseId) });
      if (!c || c.teacherId !== ctx.session.user.id) throw new TRPCError({ code: "FORBIDDEN" });
      const [mat] = await ctx.db.insert(material).values(input).returning();
      return mat;
    }),

  deleteMaterial: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.delete(material).where(eq(material.id, input.id));
    }),

  // ── Enrollment ───────────────────────────────────────────

  enroll: protectedProcedure
    .input(z.object({ courseId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.query.enrollment.findFirst({
        where: and(eq(enrollment.studentId, ctx.session.user.id), eq(enrollment.courseId, input.courseId)),
      });
      if (existing) throw new TRPCError({ code: "BAD_REQUEST", message: "Already enrolled" });

      const c = await ctx.db.query.course.findFirst({ where: eq(course.id, input.courseId) });
      if (!c || c.status !== "published") throw new TRPCError({ code: "BAD_REQUEST", message: "Course not available" });

      const [enroll] = await ctx.db.insert(enrollment).values({
        studentId: ctx.session.user.id,
        courseId:  input.courseId,
      }).returning();

      // Notify teacher
      await ctx.db.insert(notification).values({
        userId:  c.teacherId,
        type:    "enrollment",
        title:   "New Student Enrolled",
        body:    `A new student enrolled in your course "${c.title}"`,
        refId:   input.courseId,
        refType: "course",
      });

      return enroll;
    }),

    myEnrollments: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db.query.enrollment.findMany({
      where: eq(enrollment.studentId, ctx.session.user.id),
      with: {
        course: {
          with: {
            teacher:  { columns: { id: true, name: true, image: true } },
            category: { columns: { id: true, name: true } },
            // ✅ FIXED: include modules and their materials
            modules: {
              orderBy: (courseModule: any, { asc }: any) => [asc(courseModule.order)],
              with: {
                materials: {
                  orderBy: (material: any, { asc }: any) => [asc(material.order)],
                  // Include all fields the learn page needs
                  columns: {
                    id:        true,
                    title:     true,
                    type:      true,
                    isPreview: true,
                    duration:  true,
                    order:     true,
                    fileUrl:   true,
                    content:   true,   // ← needed for note type
                    fileName:  true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: desc(enrollment.enrolledAt),
    });
  }),



  // ── Material Progress ────────────────────────────────────

  markMaterialComplete: protectedProcedure
    .input(z.object({ materialId: z.string().uuid(), courseId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.query.materialProgress.findFirst({
        where: and(
          eq(materialProgress.studentId,  ctx.session.user.id),
          eq(materialProgress.materialId, input.materialId),
        ),
      });

      if (existing) {
        await ctx.db.update(materialProgress)
          .set({ isCompleted: true, completedAt: new Date() })
          .where(eq(materialProgress.id, existing.id));
      } else {
        await ctx.db.insert(materialProgress).values({
          studentId:   ctx.session.user.id,
          materialId:  input.materialId,
          courseId:    input.courseId,
          isCompleted: true,
          completedAt: new Date(),
        });
      }

      // Recalculate enrollment progress
      const allMaterials = await ctx.db.query.material.findMany({
        where: eq(material.courseId, input.courseId),
        columns: { id: true },
      });
      const completed = await ctx.db.query.materialProgress.findMany({
        where: and(
          eq(materialProgress.studentId, ctx.session.user.id),
          eq(materialProgress.courseId,  input.courseId),
          eq(materialProgress.isCompleted, true),
        ),
      });

      const pct = allMaterials.length > 0
        ? Math.round((completed.length / allMaterials.length) * 100)
        : 0;

      await ctx.db.update(enrollment)
        .set({
          progressPercent:    pct,
          completedMaterials: completed.length,
          lastAccessedAt:     new Date(),
          completedAt:        pct === 100 ? new Date() : undefined,
        })
        .where(and(
          eq(enrollment.studentId, ctx.session.user.id),
          eq(enrollment.courseId,  input.courseId),
        ));
    }),

  // ── Categories ───────────────────────────────────────────

  categories: publicProcedure.query(async ({ ctx }) => {
    return ctx.db.query.category.findMany({ orderBy: desc(category.name) });
  }),

  // ── Stats ────────────────────────────────────────────────

  teacherStats: protectedProcedure.query(async ({ ctx }) => {
    const courses = await ctx.db.query.course.findMany({
      where: eq(course.teacherId, ctx.session.user.id),
      with: { enrollments: { columns: { id: true } } },
    });
    const totalStudents = courses.reduce((s, c) => s + c.enrollments.length, 0);
    return {
      totalCourses:   courses.length,
      publishedCourses: courses.filter(c => c.status === "published").length,
      draftCourses:   courses.filter(c => c.status === "draft").length,
      pendingCourses: courses.filter(c => c.status === "pending_approval").length,
      totalStudents,
    };
  }),
});
