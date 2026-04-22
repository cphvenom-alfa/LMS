import { createCallerFactory, createTRPCRouter } from "@/server/api/trpc";
import { courseRouter }       from "./routers/course";
import { assignmentRouter }   from "./routers/assignment";
import { quizRouter }         from "./routers/quiz";
import { forumRouter }        from "./routers/forum";
import { announcementRouter } from "./routers/announcement";
import { notificationRouter } from "./routers/notification";
import { adminRouter }        from "./routers/admin";
import { profileRouter }      from "./routers/profile";

export const appRouter = createTRPCRouter({
  course:       courseRouter,
  assignment:   assignmentRouter,
  quiz:         quizRouter,
  forum:        forumRouter,
  announcement: announcementRouter,
  notification: notificationRouter,
  admin:        adminRouter,
  profile:      profileRouter,
});

export type AppRouter = typeof appRouter;
export const createCaller = createCallerFactory(appRouter);