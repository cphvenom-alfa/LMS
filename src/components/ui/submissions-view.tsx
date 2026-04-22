"use client";
// src/components/submissions-view.tsx
import { useState } from "react";
import Link from "next/link";
import { api } from "@/trpc/react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, CheckCircle, Clock, FileText } from "lucide-react";

export function SubmissionsView({
  courseId,
  assignmentId,
}: {
  courseId: string;
  assignmentId: string;
}) {
  const utils = api.useUtils();

  // assignmentId is always a real UUID string (resolved server-side)
  // so no enabled guard needed — just call it directly
  const { data: submissions = [], isLoading } = api.assignment.submissions.useQuery({
    assignmentId,
  });

  const [grading, setGrading] = useState<{
    id: string;
    marks: string;
    feedback: string;
  } | null>(null);

  const grade = api.assignment.grade.useMutation({
    onSuccess: () => {
      void utils.assignment.submissions.invalidate();
      setGrading(null);
    },
  });

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {/* Header */}
      <div className="border-b border-gray-100 bg-white px-8 py-5">
        <Link
          href={`/courses/${courseId}`}
          className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-600 mb-2 w-fit"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to course
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Assignment Submissions</h1>
        <p className="text-sm text-gray-400 mt-0.5">
          {submissions.length} submission{submissions.length !== 1 ? "s" : ""} received
        </p>
      </div>

      <div className="px-8 py-6">
        {submissions.length === 0 ? (
          <div className="flex flex-col items-center py-20 text-center">
            <FileText className="w-10 h-10 text-gray-200 mb-3" />
            <p className="text-gray-500 font-medium">No submissions yet.</p>
            <p className="text-gray-400 text-xs mt-1">
              Students will appear here once they submit their work.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {submissions.map(sub => (
              <div
                key={sub.id}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5"
              >
                <div className="flex items-start gap-4">
                  {/* Avatar */}
                  <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center font-bold text-indigo-700 shrink-0 overflow-hidden">
                    {(sub.student as any)?.image ? (
                      <img
                        src={(sub.student as any).image}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      (sub.student as any)?.name?.charAt(0).toUpperCase() ?? "?"
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-gray-900">
                      {(sub.student as any)?.name ?? "Unknown Student"}
                    </p>
                    <p className="text-xs text-gray-400">{(sub.student as any)?.email}</p>

                    {/* Written answer */}
                    {sub.content && (
                      <div
                        className="mt-2 rounded-xl bg-gray-50 border border-gray-100 p-3 text-sm text-gray-700 prose prose-sm max-w-none line-clamp-3"
                        // biome-ignore lint/security/noDangerouslySetInnerHtml: <explanation>
                        dangerouslySetInnerHTML={{ __html: sub.content }}
                      />
                    )}

                    {/* File */}
                    {sub.fileUrl && (
                      <a
                        href={sub.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 flex items-center gap-2 text-sm text-indigo-600 font-semibold hover:underline"
                      >
                        <FileText className="w-4 h-4" />
                        {sub.fileName ?? "Download submission"}
                      </a>
                    )}

                    {/* Meta */}
                    <div className="flex items-center gap-3 mt-2 flex-wrap">
                      <span className="flex items-center gap-1 text-xs text-gray-400">
                        <Clock className="w-3 h-3" />
                        {new Date(sub.submittedAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          sub.status === "graded"
                            ? "bg-green-100 text-green-700"
                            : sub.status === "returned"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {sub.status}
                      </span>
                      {sub.marks != null && (
                        <span className="text-xs font-bold text-indigo-700 flex items-center gap-1">
                          <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                          {sub.marks} marks
                        </span>
                      )}
                    </div>

                    {/* Feedback */}
                    {sub.feedback && (
                      <p className="mt-1.5 text-xs text-gray-500 italic bg-gray-50 rounded-lg px-3 py-1.5">
                        Feedback: {sub.feedback}
                      </p>
                    )}
                  </div>

                  {/* Grade / Re-grade panel */}
                  {grading?.id === sub.id ? (
                    <div className="flex flex-col gap-2 shrink-0 w-48">
                      <input
                        type="number"
                        min="0"
                        placeholder="Marks"
                        value={grading.marks}
                        onChange={e =>
                          setGrading(p => p && ({ ...p, marks: e.target.value }))
                        }
                        className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                      <textarea
                        placeholder="Feedback (optional)"
                        rows={2}
                        value={grading.feedback}
                        onChange={e =>
                          setGrading(p => p && ({ ...p, feedback: e.target.value }))
                        }
                        className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none resize-none"
                      />
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          onClick={() => setGrading(null)}
                          className="flex-1 rounded-xl h-8 text-xs"
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={() =>
                            grade.mutate({
                              submissionId: sub.id,
                              marks:        parseInt(grading.marks),
                              feedback:     grading.feedback || undefined,
                            })
                          }
                          disabled={!grading.marks || grade.isPending}
                          className="flex-1 rounded-xl h-8 text-xs bg-green-600 hover:bg-green-500 text-white font-bold"
                        >
                          {grade.isPending ? "..." : "Save"}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button
                      onClick={() =>
                        setGrading({
                          id:       sub.id,
                          marks:    sub.marks?.toString() ?? "",
                          feedback: sub.feedback ?? "",
                        })
                      }
                      className="shrink-0 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-9 px-4"
                    >
                      {sub.status === "graded" ? "Re-grade" : "Grade"}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

