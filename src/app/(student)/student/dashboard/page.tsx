import { api } from "@/trpc/server";
import Link from "next/link";
import { BookOpen, CheckCircle, Clock, TrendingUp } from "lucide-react";
export const dynamic = "force-dynamic";

export default async function StudentDashboardPage() {
  const [profile, enrollments, myBids, myAttempts] = await Promise.all([
    api.profile.me(),
    api.course.myEnrollments(),
    api.assignment.mySubmissions(),
    api.quiz.myAttempts(),
  ]);

  const active    = enrollments.filter(e => e.status === "active").length;
  const completed = enrollments.filter(e => e.status === "completed").length;
  const graded    = myBids.filter(s => s.status === "graded").length;
  const avgProgress = enrollments.length > 0
    ? Math.round(enrollments.reduce((s, e) => s + (e.progressPercent ?? 0), 0) / enrollments.length)
    : 0;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b border-gray-100 bg-white px-8 py-5">
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {profile?.name?.split(" ")[0]} 👋
        </h1>
        <p className="text-sm text-gray-400 mt-0.5">Keep up the great work. Here's your learning overview.</p>
      </div>

      <div className="px-8 py-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-4 gap-4">
          {[
            { label: "Active Courses",    value: active,       icon: BookOpen,    color: "text-indigo-600", bg: "bg-indigo-50"  },
            { label: "Completed",         value: completed,    icon: CheckCircle, color: "text-green-600",  bg: "bg-green-50"   },
            { label: "Avg Progress",      value: `${avgProgress}%`, icon: TrendingUp, color: "text-purple-600", bg: "bg-purple-50" },
            { label: "Graded Work",       value: graded,       icon: Clock,       color: "text-amber-600",  bg: "bg-amber-50"   },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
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

        {/* My Courses */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-black text-gray-900">My Courses</h2>
            <Link href="/student/courses" className="text-sm text-indigo-600 font-semibold hover:underline">Browse more</Link>
          </div>

          {enrollments.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-12 text-center">
              <BookOpen className="w-10 h-10 text-gray-200 mx-auto mb-3" />
              <p className="text-gray-400 mb-4">You haven't enrolled in any courses yet.</p>
              <Link href="/student/courses"
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-500">
                Browse Courses
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-4">
              {enrollments.slice(0, 6).map(enr => {
                const c = enr.course;
                return (
                  <Link key={enr.id} href={`/student/learn/${c?.id}`}
                    className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition group">
                    {c?.thumbnail ? (
                      <img src={c.thumbnail} alt={c.title} className="w-full h-32 object-cover" />
                    ) : (
                      <div className="w-full h-32 bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center">
                        <BookOpen className="w-8 h-8 text-indigo-200" />
                      </div>
                    )}
                    <div className="p-4">
                      <p className="font-bold text-gray-900 text-sm line-clamp-2 group-hover:text-indigo-700 transition">{c?.title}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{c?.teacher?.name}</p>
                      <div className="mt-3">
                        <div className="flex justify-between text-xs text-gray-400 mb-1">
                          <span>Progress</span>
                          <span className="font-semibold">{enr.progressPercent ?? 0}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                          <div className="h-full rounded-full bg-indigo-500 transition-all"
                            style={{ width: `${enr.progressPercent ?? 0}%` }} />
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent submissions */}
        {myBids.length > 0 && (
          <div>
            <h2 className="text-lg font-black text-gray-900 mb-3">Recent Submissions</h2>
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {["Assignment","Due","Status","Marks"].map(h => (
                      <th key={h} className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-400">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {myBids.slice(0, 5).map(sub => (
                    <tr key={sub.id} className="hover:bg-gray-50">
                      <td className="px-5 py-3 font-semibold text-gray-800">{(sub.assignment as any)?.title}</td>
                      <td className="px-5 py-3 text-xs text-gray-400">
                        {(sub.assignment as any)?.dueDate
                          ? new Date((sub.assignment as any).dueDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
                          : "—"}
                      </td>
                      <td className="px-5 py-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          sub.status === "graded"    ? "bg-green-100 text-green-700"
                          : sub.status === "returned" ? "bg-blue-100 text-blue-700"
                          : "bg-amber-100 text-amber-700"
                        }`}>{sub.status}</span>
                      </td>
                      <td className="px-5 py-3 font-bold text-indigo-700">
                        {sub.marks != null ? `${sub.marks}/${(sub.assignment as any)?.maxMarks}` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

