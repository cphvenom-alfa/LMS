import { auth } from "@/server/better-auth/config";
import { db } from "@/server/db";
import { user } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { StudentSidebar } from "@/components/ui/student-sidebar";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  const dbUser = await db.query.user.findFirst({
    where: eq(user.id, session.user.id),
    columns: { role: true, isActive: true },
  });

  if (!dbUser?.isActive) redirect("/suspended");

  // Teachers and admins go to their own portals
  if (dbUser?.role === "teacher") redirect("/dashboard");
  if (dbUser?.role === "admin")   redirect("/admin/dashboard");

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <StudentSidebar />
      <div className="flex-1 flex flex-col overflow-hidden">{children}</div>
    </div>
  );
}
