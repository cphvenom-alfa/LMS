"use client";
import { api } from "@/trpc/react";
import Link from "next/link";
import { BookOpen, CheckCircle, Clock } from "lucide-react";

export default function MyCoursesPage() {
  const { data: enrollments = [] } = api.course.myEnrollments.useQuery();

  const active    = enrollments.filter(e => e.status === "active");
  const completed = enrollments.filter(e => e.status === "completed");

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b border-gray-100 bg-white px-8 py-5">
        <h1 className="text-2xl font-bold text-gray-900">My Learning</h1>
        <p className="text-sm text-gray-400 mt-0.5">Track your progress across enrolled courses</p>
      </div>

      <div className="px-8 py-6 space-y-6">
        {/* Active */}
        <div>
          <h2 className="text-lg font-black text-gray-900 mb-3">
            In Progress <span className="text-sm font-normal text-gray-400">({active.length})</span>
          </h2>
          {active.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-10 text-center">
              <BookOpen className="w-8 h-8 text-gray-200 mx-auto mb-2" />
              <p className="text-gray-400 text-sm">No active courses.</p>
              <Link href="/student/courses" className="mt-2 inline-block text-sm text-indigo-600 font-semibold hover:underline">
                Browse courses →
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-4">
              {active.map(enr => {
                const c = enr.course as any;
                return (
                  <Link key={enr.id} href={`/student/learn/${c?.id}`}
                    className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition group">
                    {c?.thumbnail ? (
                      <img src={c.thumbnail} alt={c.title} className="w-full h-36 object-cover" />
                    ) : (
                      <div className="w-full h-36 bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center">
                        <BookOpen className="w-8 h-8 text-indigo-200" />
                      </div>
                    )}
                    <div className="p-4">
                      <p className="font-bold text-gray-900 text-sm line-clamp-2 group-hover:text-indigo-700 transition mb-1">
                        {c?.title}
                      </p>
                      <p className="text-xs text-gray-400 mb-3">by {c?.teacher?.name}</p>
                      <div className="flex justify-between text-xs text-gray-400 mb-1.5">
                        <span>Progress</span>
                        <span className="font-semibold text-gray-700">{enr.progressPercent ?? 0}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                        <div className={`h-full rounded-full transition-all ${
                          (enr.progressPercent ?? 0) >= 80 ? "bg-green-500"
                          : (enr.progressPercent ?? 0) >= 40 ? "bg-indigo-500"
                          : "bg-amber-500"
                        }`} style={{ width: `${enr.progressPercent ?? 0}%` }} />
                      </div>
                      {enr.lastAccessedAt && (
                        <p className="text-[10px] text-gray-400 mt-2 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Last studied {new Date(enr.lastAccessedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                        </p>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Completed */}
        {completed.length > 0 && (
          <div>
            <h2 className="text-lg font-black text-gray-900 mb-3">
              Completed <span className="text-sm font-normal text-gray-400">({completed.length})</span>
            </h2>
            <div className="grid grid-cols-3 gap-4">
              {completed.map(enr => {
                const c = enr.course as any;
                return (
                  <Link key={enr.id} href={`/student/learn/${c?.id}`}
                    className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition group">
                    {c?.thumbnail ? (
                      <img src={c.thumbnail} alt={c.title} className="w-full h-36 object-cover opacity-80" />
                    ) : (
                      <div className="w-full h-36 bg-gradient-to-br from-green-50 to-teal-50 flex items-center justify-center">
                        <CheckCircle className="w-8 h-8 text-green-300" />
                      </div>
                    )}
                    <div className="p-4">
                      <div className="flex items-start gap-2 mb-1">
                        <p className="font-bold text-gray-900 text-sm line-clamp-2 flex-1">{c?.title}</p>
                        <CheckCircle className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                      </div>
                      <p className="text-xs text-gray-400">by {c?.teacher?.name}</p>
                      {enr.completedAt && (
                        <p className="text-[10px] text-green-600 font-semibold mt-2">
                          Completed {new Date(enr.completedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                        </p>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
