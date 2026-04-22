"use client";
import { api } from "@/trpc/react";
import Link from "next/link";
import { FileText, Clock, CheckCircle } from "lucide-react";

export default function StudentAssignmentsPage() {
  const { data: submissions = [] } = api.assignment.mySubmissions.useQuery();

  const pending = submissions.filter(s => s.status === "submitted");
  const graded  = submissions.filter(s => s.status === "graded");

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b border-gray-100 bg-white px-8 py-5">
        <h1 className="text-2xl font-bold text-gray-900">My Assignments</h1>
        <p className="text-sm text-gray-400 mt-0.5">{submissions.length} total submissions</p>
      </div>

      <div className="px-8 py-6 space-y-6">
        {/* Pending grading */}
        {pending.length > 0 && (
          <div>
            <h2 className="text-base font-black text-gray-900 mb-3">
              ⏳ Awaiting Grade <span className="text-sm font-normal text-gray-400">({pending.length})</span>
            </h2>
            <div className="space-y-3">
              {pending.map(sub => (
                <Link key={sub.id} href={`/student/learn/${(sub.assignment as any)?.courseId}`}
                  className="flex items-center gap-4 bg-white rounded-2xl border border-amber-100 bg-amber-50 p-4 hover:shadow-sm transition">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5 text-amber-600" />
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-gray-900 text-sm">{(sub.assignment as any)?.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Submitted {new Date(sub.submittedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-amber-600 bg-amber-100 rounded-full px-3 py-1">Pending</span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Graded */}
        {graded.length > 0 && (
          <div>
            <h2 className="text-base font-black text-gray-900 mb-3">
              ✅ Graded <span className="text-sm font-normal text-gray-400">({graded.length})</span>
            </h2>
            <div className="space-y-3">
              {graded.map(sub => {
                const pct = (sub.assignment as any)?.maxMarks > 0
                  ? Math.round(((sub.marks ?? 0) / (sub.assignment as any).maxMarks) * 100)
                  : 0;
                return (
                  <div key={sub.id} className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        pct >= 75 ? "bg-green-50" : pct >= 50 ? "bg-amber-50" : "bg-red-50"
                      }`}>
                        <CheckCircle className={`w-5 h-5 ${
                          pct >= 75 ? "text-green-600" : pct >= 50 ? "text-amber-600" : "text-red-500"
                        }`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-gray-900 text-sm">{(sub.assignment as any)?.title}</p>
                        {sub.feedback && <p className="text-xs text-gray-500 mt-0.5 italic line-clamp-1">{sub.feedback}</p>}
                      </div>
                      <div className="text-right shrink-0">
                        <p className={`text-xl font-black ${
                          pct >= 75 ? "text-green-700" : pct >= 50 ? "text-amber-700" : "text-red-600"
                        }`}>{sub.marks}<span className="text-sm font-normal text-gray-400">/{(sub.assignment as any)?.maxMarks}</span></p>
                        <p className="text-xs text-gray-400">{pct}%</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {submissions.length === 0 && (
          <div className="flex flex-col items-center py-20 text-center">
            <FileText className="w-12 h-12 text-gray-200 mb-3" />
            <p className="text-gray-400">No submissions yet. Enroll in a course to get started.</p>
          </div>
        )}
      </div>
    </div>
  );
}
