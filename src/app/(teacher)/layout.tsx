import { auth } from "@/server/better-auth/config";
import { db } from "@/server/db";
import { user } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { TeacherSidebar } from "@/components/ui/teacher-sidebar";

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  const dbUser = await db.query.user.findFirst({
    where: eq(user.id, session.user.id),
    columns: { role: true, isActive: true },
  });

  if (!dbUser?.isActive) redirect("/suspended");

  // Only teachers and admins can access teacher portal
  // Students trying to hit /dashboard get redirected to their portal
  if (dbUser?.role === "student") redirect("/student/dashboard");

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <TeacherSidebar />
      <div className="flex-1 flex flex-col overflow-hidden">{children}</div>
    </div>
  );
}

