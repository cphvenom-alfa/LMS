import { api } from "@/trpc/server";
import Link from "next/link";
import { BookOpen, Users, FileText, ClipboardList } from "lucide-react";
export const dynamic = "force-dynamic";

export default async function TeacherDashboardPage() {
  const [stats, profile, myCourses] = await Promise.all([
    api.course.teacherStats(),
    api.profile.me(),
    api.course.myCourses(),
  ]);

  return (
    <div className="flex-1 overflow-y-auto">
      {/* Header */}
      <div className="border-b border-gray-100 bg-white px-8 py-5">
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {profile?.name?.split(" ")[0]} 👋
        </h1>
        <p className="text-sm text-gray-400 mt-0.5">Here&apos;s an overview of your teaching activity.</p>
      </div>

      <div className="px-8 py-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-4 gap-4">
          {[
            { label: "Total Courses",    value: stats.totalCourses,    icon: BookOpen,      color: "text-indigo-600", bg: "bg-indigo-50"  },
            { label: "Total Students",   value: stats.totalStudents,   icon: Users,         color: "text-teal-600",   bg: "bg-teal-50"    },
            { label: "Published",        value: stats.publishedCourses, icon: FileText,     color: "text-green-600",  bg: "bg-green-50"   },
            { label: "Pending Approval", value: stats.pendingCourses,  icon: ClipboardList, color: "text-amber-600",  bg: "bg-amber-50"   },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition">
              <div className="flex items-start gap-3">
                <div className={`w-10 h-10 rounded-xl ${s.bg} flex items-center justify-center shrink-0`}>
                  <s.icon className={`w-5 h-5 ${s.color}`} />
                </div>
                <div>
                  <p className="text-xs text-gray-400 font-medium">{s.label}</p>
                  <p className={`text-2xl font-bold mt-0.5 ${s.color}`}>{s.value}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Quick actions */}
        <div className="grid grid-cols-3 gap-4">
          <Link href="/courses/create"
            className="flex items-center gap-4 rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50 p-5 hover:bg-indigo-100 transition group">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-bold text-indigo-900 text-sm">Create New Course</p>
              <p className="text-xs text-indigo-500 mt-0.5">Build a new course from scratch</p>
            </div>
          </Link>
          <Link href="/assignments"
            className="flex items-center gap-4 rounded-2xl border border-gray-100 bg-white p-5 hover:shadow-md transition">
            <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center">
              <FileText className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="font-bold text-gray-900 text-sm">Assignments</p>
              <p className="text-xs text-gray-400 mt-0.5">View and grade submissions</p>
            </div>
          </Link>
          <Link href="/students"
            className="flex items-center gap-4 rounded-2xl border border-gray-100 bg-white p-5 hover:shadow-md transition">
            <div className="w-10 h-10 rounded-xl bg-teal-50 flex items-center justify-center">
              <Users className="w-5 h-5 text-teal-600" />
            </div>
            <div>
              <p className="font-bold text-gray-900 text-sm">Students</p>
              <p className="text-xs text-gray-400 mt-0.5">Track enrollment & progress</p>
            </div>
          </Link>
        </div>

        {/* Recent Courses */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-black text-gray-900">My Courses</h2>
            <Link href="/courses" className="text-sm text-indigo-600 font-semibold hover:underline">View all</Link>
          </div>
          {myCourses.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-12 text-center">
              <BookOpen className="w-10 h-10 text-gray-200 mx-auto mb-3" />
              <p className="text-gray-400 mb-4">No courses yet. Create your first one!</p>
              <Link href="/courses/create"
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-500">
                Create Course
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-4">
              {myCourses.slice(0, 6).map(c => (
                <Link key={c.id} href={`/courses/${c.id}`}
                  className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition group">
                  {c.thumbnail ? (
                    <img src={c.thumbnail} alt={c.title} className="w-full h-32 object-cover rounded-xl mb-3" />
                  ) : (
                    <div className="w-full h-32 rounded-xl bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center mb-3">
                      <BookOpen className="w-8 h-8 text-indigo-300" />
                    </div>
                  )}
                  <p className="font-bold text-gray-900 text-sm line-clamp-2 group-hover:text-indigo-700 transition">{c.title}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                      c.status === "published"         ? "bg-green-100 text-green-700"
                      : c.status === "pending_approval" ? "bg-amber-100 text-amber-700"
                      : c.status === "archived"         ? "bg-gray-100 text-gray-500"
                      : "bg-blue-100 text-blue-700"
                    }`}>{c.status.replace(/_/g, " ")}</span>
                    <span className="text-xs text-gray-400 flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      {(c.enrollments as any[]).length}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

