import { auth } from "@/server/better-auth/config";
import { db } from "@/server/db";
import { user } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export default async function RootPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) redirect("/sign-in");

  const dbUser = await db.query.user.findFirst({
    where: eq(user.id, session.user.id),
    columns: { role: true },
  });

  if (dbUser?.role === "admin")   redirect("/admin/dashboard");
  if (dbUser?.role === "teacher") redirect("/dashboard");   // ← (teacher)/dashboard
  redirect("/student/dashboard");                           // ← (student)/student/dashboard
}
