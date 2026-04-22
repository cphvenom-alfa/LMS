"use client";
import { api } from "@/trpc/react";
import Link from "next/link";
import { ClipboardList, CheckCircle, XCircle } from "lucide-react";

export default function StudentQuizzesPage() {
  const { data: attempts = [] } = api.quiz.myAttempts.useQuery();

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b border-gray-100 bg-white px-8 py-5">
        <h1 className="text-2xl font-bold text-gray-900">Quiz History</h1>
        <p className="text-sm text-gray-400 mt-0.5">{attempts.length} quizzes attempted</p>
      </div>

      <div className="px-8 py-6">
        {attempts.length === 0 ? (
          <div className="flex flex-col items-center py-20 text-center">
            <ClipboardList className="w-12 h-12 text-gray-200 mb-3" />
            <p className="text-gray-400">No quiz attempts yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {attempts.map(att => {
              const pct = att.totalMarks > 0 ? Math.round((att.score / att.totalMarks) * 100) : 0;
              return (
                <Link key={att.id} href={`/student/learn/${(att.quiz as any)?.courseId}`}
                  className="flex items-center gap-4 bg-white rounded-2xl border border-gray-100 p-4 shadow-sm hover:shadow-md transition">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                    att.isPassed ? "bg-green-50" : "bg-red-50"
                  }`}>
                    {att.isPassed
                      ? <CheckCircle className="w-6 h-6 text-green-600" />
                      : <XCircle className="w-6 h-6 text-red-500" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-gray-900 text-sm">{(att.quiz as any)?.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {new Date(att.startedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      {att.timeTaken && ` · ${Math.round(att.timeTaken / 60)} min`}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`text-xl font-black ${att.isPassed ? "text-green-700" : "text-red-600"}`}>
                      {att.score}<span className="text-sm font-normal text-gray-400">/{att.totalMarks}</span>
                    </p>
                    <p className="text-xs text-gray-400">{pct}%</p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
