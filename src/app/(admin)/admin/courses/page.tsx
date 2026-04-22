"use client";
import { useState } from "react";
import { api } from "@/trpc/react";
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle, BookOpen, Star } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function AdminCoursesPage() {
  const utils = api.useUtils();
  const [rejectId,   setRejectId]   = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState("");

  const { data: pending  = [] } = api.admin.pendingCourses.useQuery();
  const { data: allCourses = [] } = api.admin.allCourses.useQuery();

  const approve = api.admin.approveCourse.useMutation({
    onSuccess: () => { void utils.admin.pendingCourses.invalidate(); void utils.admin.allCourses.invalidate(); },
  });
  const reject = api.admin.rejectCourse.useMutation({
    onSuccess: () => { void utils.admin.pendingCourses.invalidate(); setRejectId(null); setRejectNote(""); },
  });
  const feature = api.admin.featureToggle?.useMutation?.({ onSuccess: () => void utils.admin.allCourses.invalidate() });

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b border-gray-100 bg-white px-8 py-5">
        <h1 className="text-2xl font-bold text-gray-900">Course Management</h1>
        <p className="text-sm text-gray-400 mt-0.5">Review and approve course submissions</p>
      </div>

      <div className="px-8 py-6 space-y-6">
        {/* Pending */}
        {pending.length > 0 && (
          <div>
            <h2 className="text-base font-black text-amber-700 mb-3">⏳ Pending Approval ({pending.length})</h2>
            <div className="space-y-3">
              {pending.map(c => (
                <div key={c.id} className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex items-start gap-4">
                  {c.thumbnail
                    ? <img src={c.thumbnail} alt={c.title} className="w-16 h-16 rounded-xl object-cover shrink-0" />
                    : <div className="w-16 h-16 rounded-xl bg-indigo-100 flex items-center justify-center shrink-0"><BookOpen className="w-7 h-7 text-indigo-400" /></div>}
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-gray-900">{c.title}</p>
                    <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{c.description}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      by {(c.teacher as any)?.name} · {(c.category as any)?.name ?? "No category"} · {c.difficulty}
                    </p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button onClick={() => approve.mutate({ id: c.id })} disabled={approve.isPending}
                      className="rounded-xl bg-green-600 hover:bg-green-500 text-white font-bold h-9 px-4">
                      <CheckCircle className="w-4 h-4 mr-1.5" /> Approve
                    </Button>
                    <Button onClick={() => setRejectId(c.id)} variant="outline"
                      className="rounded-xl border-red-200 text-red-600 hover:bg-red-50 font-bold h-9 px-4">
                      <XCircle className="w-4 h-4 mr-1.5" /> Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* All courses table */}
        <div>
          <h2 className="text-base font-black text-gray-900 mb-3">All Courses ({allCourses.length})</h2>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  {["Title","Teacher","Category","Status","Students","Featured"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-400">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {allCourses.map(c => (
                  <tr key={c.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-semibold text-gray-800 max-w-xs">
                      <p className="truncate">{c.title}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">{(c.teacher as any)?.name}</td>
                    <td className="px-4 py-3 text-xs text-gray-500">{(c.category as any)?.name ?? "—"}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                        c.status === "published"         ? "bg-green-100 text-green-700"
                        : c.status === "pending_approval" ? "bg-amber-100 text-amber-700"
                        : c.status === "archived"         ? "bg-gray-100 text-gray-500"
                        : "bg-blue-100 text-blue-700"
                      }`}>{c.status.replace(/_/g, " ")}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{(c.enrollments as any[]).length}</td>
                    <td className="px-4 py-3">
                      <span className={`text-sm ${c.isFeatured ? "text-amber-400" : "text-gray-200"}`}>★</span>
                    </td>
                  </tr>
                ))}
                {allCourses.length === 0 && (
                  <tr><td colSpan={6} className="py-10 text-center text-sm text-gray-400">No courses yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Reject dialog */}
      <Dialog open={!!rejectId} onOpenChange={v => { if (!v) { setRejectId(null); setRejectNote(""); } }}>
        <DialogContent className="sm:max-w-sm rounded-3xl border-0 shadow-2xl">
          <DialogHeader><DialogTitle className="text-xl font-black">Reject Course</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <textarea placeholder="Reason for rejection (required)" rows={3}
              value={rejectNote} onChange={e => setRejectNote(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm focus:outline-none resize-none" />
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setRejectId(null)} className="flex-1 rounded-xl">Cancel</Button>
              <Button onClick={() => rejectId && reject.mutate({ id: rejectId, note: rejectNote })}
                disabled={!rejectNote || reject.isPending}
                className="flex-1 rounded-xl bg-red-600 hover:bg-red-500 text-white">Reject</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
