import { createUploadthing, type FileRouter } from "uploadthing/next";
import { auth } from "@/server/better-auth/config";
import { headers } from "next/headers";

const f = createUploadthing();

const authMiddleware = async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) throw new Error("Unauthorized");
  return { userId: session.user.id };
};

export const ourFileRouter = {
  courseThumbnail: f({ image: { maxFileSize: "4MB", maxFileCount: 1 } })
    .middleware(authMiddleware).onUploadComplete(async ({ file }) => ({ url: file.url })),
  courseMaterial: f({ pdf: { maxFileSize: "32MB" }, video: { maxFileSize: "512MB" }, image: { maxFileSize: "8MB" } })
    .middleware(authMiddleware).onUploadComplete(async ({ file }) => ({ url: file.url, name: file.name, size: file.size })),
  assignmentFile: f({ pdf: { maxFileSize: "16MB" }, image: { maxFileSize: "8MB" } })
    .middleware(authMiddleware).onUploadComplete(async ({ file }) => ({ url: file.url, name: file.name })),
  userAvatar: f({ image: { maxFileSize: "4MB", maxFileCount: 1 } })
    .middleware(authMiddleware).onUploadComplete(async ({ file }) => ({ url: file.url })),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;

