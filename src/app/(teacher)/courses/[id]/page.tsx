"use client";
import { use, useState } from "react";
import { api } from "@/trpc/react";
import Link from "next/link";
import {
  Plus, ChevronDown, ChevronUp, Pencil, Trash2, FileText,
  Video, Image as ImageIcon, Link as LinkIcon, BookOpen, GripVertical,
  Users, ClipboardList,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AddModuleDialog }   from "@/components/ui/add-module-dialog";
import { AddMaterialDialog } from "@/components/ui/add-material-dialog";
import { AnnouncementDialog } from "@/components/ui/announcement-dialog";

const MATERIAL_ICONS: Record<string, any> = {
  pdf:   FileText,
  video: Video,
  image: ImageIcon,
  link:  LinkIcon,
  note:  BookOpen,
};
const MATERIAL_COLORS: Record<string, string> = {
  pdf:   "text-red-500 bg-red-50",
  video: "text-blue-500 bg-blue-50",
  image: "text-green-500 bg-green-50",
  link:  "text-purple-500 bg-purple-50",
  note:  "text-amber-500 bg-amber-50",
};

export default function CourseBuilderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const utils  = api.useUtils();

  const { data: courses = [] } = api.course.myCourses.useQuery();
  const course = courses.find(c => c.id === id);

  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  const [showAddModule,   setShowAddModule]   = useState(false);
  const [addMatModuleId,  setAddMatModuleId]  = useState<string | null>(null);
  const [showAnnounce,    setShowAnnounce]    = useState(false);

  const { data: assignments = [] } = api.assignment.byCourse.useQuery({ courseId: id });

  const deleteModule   = api.course.deleteModule.useMutation({ onSuccess: () => void utils.course.myCourses.invalidate() });
  const deleteMaterial = api.course.deleteMaterial.useMutation({ onSuccess: () => void utils.course.myCourses.invalidate() });
  const submitForReview = api.course.submitForReview.useMutation({ onSuccess: () => void utils.course.myCourses.invalidate() });

  function toggleModule(id: string) {
    setExpandedModules(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  if (!course) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  const modules = (course as any).modules ?? [];

  return (
    <div className="flex-1 overflow-y-auto">
      {/* Header */}
      <div className="border-b border-gray-100 bg-white px-8 py-5">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Link href="/courses" className="text-xs text-gray-400 hover:text-gray-600">Courses</Link>
              <span className="text-gray-300">/</span>
              <span className="text-xs text-gray-600 font-medium">{course.title}</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">{course.title}</h1>
            <div className="flex items-center gap-3 mt-1">
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                course.status === "published"         ? "bg-green-100 text-green-700"
                : course.status === "pending_approval" ? "bg-amber-100 text-amber-700"
                : "bg-blue-100 text-blue-700"
              }`}>{course.status.replace(/_/g, " ")}</span>
              <span className="text-xs text-gray-400">{modules.length} modules</span>
              <span className="text-xs text-gray-400 flex items-center gap-1">
                <Users className="w-3 h-3" />{(course.enrollments as any[]).length} students
              </span>
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setShowAnnounce(true)} variant="outline"
              className="rounded-xl border-gray-200 text-sm font-semibold">
              📢 Announce
            </Button>
            <Link href={`/courses/${id}/assignments/create`}>
              <Button variant="outline" className="rounded-xl border-gray-200 text-sm font-semibold">
                <FileText className="w-4 h-4 mr-1.5" /> Assignment
              </Button>
            </Link>
            <Link href={`/courses/${id}/quizzes/create`}>
              <Button variant="outline" className="rounded-xl border-gray-200 text-sm font-semibold">
                <ClipboardList className="w-4 h-4 mr-1.5" /> Quiz
              </Button>
            </Link>
            {course.status === "draft" && (
              <Button onClick={() => submitForReview.mutate({ id })} disabled={submitForReview.isPending}
                className="rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold">
                {submitForReview.isPending ? "Submitting..." : "Submit for Review"}
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="px-8 py-6 grid grid-cols-3 gap-6">
        {/* Left: Modules + Materials */}
        <div className="col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-gray-900">Course Content</h2>
            <Button onClick={() => setShowAddModule(true)} variant="outline"
              className="rounded-xl border-indigo-200 text-indigo-600 hover:bg-indigo-50 text-sm font-semibold">
              <Plus className="w-4 h-4 mr-1.5" /> Add Module
            </Button>
          </div>

          {modules.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-12 text-center">
              <BookOpen className="w-8 h-8 text-gray-200 mx-auto mb-3" />
              <p className="text-gray-400 text-sm">No modules yet. Add your first module to start building the course.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {modules.map((mod: any, idx: number) => (
                <div key={mod.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                  {/* Module header */}
                  {/** biome-ignore lint/a11y/useKeyWithClickEvents: <explanation> */}
{/** biome-ignore lint/a11y/noStaticElementInteractions: <explanation> */}
<div className="flex items-center gap-3 px-5 py-4 cursor-pointer hover:bg-gray-50"
                    onClick={() => toggleModule(mod.id)}>
                    <GripVertical className="w-4 h-4 text-gray-300 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-gray-900 text-sm">
                        Module {idx + 1}: {mod.title}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">{mod.materials?.length ?? 0} materials</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={e => { e.stopPropagation(); deleteModule.mutate({ id: mod.id }); }}
                        className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 transition">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      {expandedModules.has(mod.id) ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                    </div>
                  </div>

                  {/* Materials */}
                  {expandedModules.has(mod.id) && (
                    <div className="border-t border-gray-50 px-5 py-3 space-y-2">
                      {(mod.materials ?? []).map((mat: any) => {
                        const Icon  = MATERIAL_ICONS[mat.type] ?? BookOpen;
                        const color = MATERIAL_COLORS[mat.type] ?? "text-gray-500 bg-gray-50";
                        return (
                          <div key={mat.id} className="flex items-center gap-3 rounded-xl border border-gray-50 bg-gray-50 px-4 py-2.5 group">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${color}`}>
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-gray-800 truncate">{mat.title}</p>
                              <p className="text-[10px] text-gray-400 capitalize">{mat.type}</p>
                            </div>
                            {mat.isPreview && (
                              <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-bold text-green-700">Preview</span>
                            )}
                            <button type="button" onClick={() => deleteMaterial.mutate({ id: mat.id })}
                              className="opacity-0 group-hover:opacity-100 p-1 rounded-lg text-red-400 hover:bg-red-50 transition">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                      <button type="button" onClick={() => setAddMatModuleId(mod.id)}
                        className="w-full rounded-xl border border-dashed border-indigo-200 py-2.5 text-xs font-semibold text-indigo-500 hover:bg-indigo-50 transition flex items-center justify-center gap-1.5">
                        <Plus className="w-3.5 h-3.5" /> Add Material
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Assignments + Quick Info */}
        <div className="space-y-4">
          {/* Assignments panel */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-gray-900 text-sm">Assignments</h3>
              <Link href={`/courses/${id}/assignments/create`}
                className="text-xs text-indigo-600 font-semibold hover:underline">
                + New
              </Link>
            </div>
            {assignments.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-4">No assignments yet</p>
            ) : (
              <div className="space-y-2">
                {assignments.slice(0, 5).map(a => (
                  <Link key={a.id} href={`/courses/${id}/assignments/${a.id}`}
                    className="flex items-center justify-between rounded-xl border border-gray-50 bg-gray-50 px-3 py-2.5 hover:bg-gray-100 transition">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-gray-800 truncate">{a.title}</p>
                      <p className="text-[10px] text-gray-400">{(a.submissions as any[]).length} submissions</p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      a.status === "published" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                    }`}>{a.status}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Course info */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
            <h3 className="font-bold text-gray-900 text-sm">Course Details</h3>
            {[
              { label: "Difficulty",  value: course.difficulty },
              { label: "Language",    value: course.language   },
              { label: "Modules",     value: course.totalModules.toString() },
              { label: "Category",    value: (course.category as any)?.name ?? "Uncategorized" },
            ].map(d => (
              <div key={d.label} className="flex justify-between text-sm">
                <span className="text-gray-400">{d.label}</span>
                <span className="font-semibold text-gray-700 capitalize">{d.value}</span>
              </div>
            ))}
            <Link href={`/courses/${id}/edit`}>
              <Button variant="outline" className="w-full rounded-xl border-gray-200 mt-1 text-sm">
                <Pencil className="w-3.5 h-3.5 mr-1.5" /> Edit Details
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <AddModuleDialog open={showAddModule} courseId={id}
        onClose={() => setShowAddModule(false)}
        onSuccess={() => { void utils.course.myCourses.invalidate(); setShowAddModule(false); }} />

      <AddMaterialDialog open={!!addMatModuleId} moduleId={addMatModuleId ?? ""} courseId={id}
        onClose={() => setAddMatModuleId(null)}
        onSuccess={() => { void utils.course.myCourses.invalidate(); setAddMatModuleId(null); }} />

      <AnnouncementDialog open={showAnnounce} courseId={id}
        onClose={() => setShowAnnounce(false)} onSuccess={() => setShowAnnounce(false)} />
    </div>
  );
}

