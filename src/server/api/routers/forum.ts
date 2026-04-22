import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { forumPost, notification } from "@/server/db/schema";
import { and, eq, desc, isNull } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import Pusher from "pusher";

const pusher = new Pusher({
  appId:   process.env.PUSHER_APP_ID!,
  key:     process.env.NEXT_PUBLIC_PUSHER_KEY!,
  secret:  process.env.PUSHER_SECRET!,
  cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
  useTLS:  true,
});

export const forumRouter = createTRPCRouter({

  listPosts: protectedProcedure
    .input(z.object({ courseId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.query.forumPost.findMany({
        where: and(eq(forumPost.courseId, input.courseId), isNull(forumPost.parentId)),
        with: {
          author:  { columns: { id: true, name: true, image: true, role: true } },
          replies: {
            with: { author: { columns: { id: true, name: true, image: true, role: true } } },
            orderBy: desc(forumPost.createdAt),
          },
        },
        orderBy: desc(forumPost.isPinned),
      });
    }),

  createPost: protectedProcedure
    .input(z.object({
      courseId: z.string().uuid(),
      title:    z.string().min(1).max(200).optional(),
      content:  z.string().min(1),
      parentId: z.string().uuid().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const [post] = await ctx.db.insert(forumPost).values({
        courseId:  input.courseId,
        authorId:  ctx.session.user.id,
        parentId:  input.parentId,
        title:     input.title,
        content:   input.content,
      }).returning();

      // If reply, notify parent author
      if (input.parentId) {
        const parent = await ctx.db.query.forumPost.findFirst({
          where: eq(forumPost.id, input.parentId),
        });
        if (parent && parent.authorId !== ctx.session.user.id) {
          await ctx.db.insert(notification).values({
            userId:  parent.authorId,
            type:    "forum_reply",
            title:   "New Reply in Discussion",
            body:    `Someone replied to your forum post.`,
            refId:   input.courseId,
            refType: "course",
          });
        }
        await pusher.trigger(`course-${input.courseId}`, "forum-reply", { postId: post!.id, parentId: input.parentId });
      }

      return post;
    }),

  deletePost: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const post = await ctx.db.query.forumPost.findFirst({ where: eq(forumPost.id, input.id) });
      if (!post) throw new TRPCError({ code: "NOT_FOUND" });
      if (post.authorId !== ctx.session.user.id) throw new TRPCError({ code: "FORBIDDEN" });
      await ctx.db.delete(forumPost).where(eq(forumPost.id, input.id));
    }),

  togglePin: protectedProcedure
    .input(z.object({ id: z.string().uuid(), pinned: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.update(forumPost)
        .set({ isPinned: input.pinned })
        .where(eq(forumPost.id, input.id));
    }),

  markResolved: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.update(forumPost)
        .set({ isResolved: true })
        .where(eq(forumPost.id, input.id));
    }),
});

