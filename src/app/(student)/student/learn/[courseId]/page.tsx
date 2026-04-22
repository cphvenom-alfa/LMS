// src/app/(student)/student/learn/[courseId]/page.tsx
"use client";
import { use, useState, useEffect, useRef } from "react";
import { api } from "@/trpc/react";
import {
  BookOpen, FileText, Video, Link as LinkIcon, Image as ImageIcon,
  CheckCircle, ChevronDown, ChevronRight, Clock, ClipboardList,
} from "lucide-react";

const MAT_ICON: Record<string, any> = {
  pdf:   FileText,
  video: Video,
  image: ImageIcon,
  link:  LinkIcon,
  note:  BookOpen,
};

const MAT_COLOR: Record<string, string> = {
  pdf:   "text-red-500",
  video: "text-blue-500",
  image: "text-green-500",
  link:  "text-purple-500",
  note:  "text-amber-500",
};

export default function LearnPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = use(params);
  const utils = api.useUtils();

  const { data: enrollments = [], isLoading } = api.course.myEnrollments.useQuery();

  const enr = enrollments.find(e => (e.course as any)?.id === courseId);
  const c   = enr?.course as any;

  const [expandedMods,  setExpandedMods]  = useState<Set<string>>(new Set());
  const [activeMaterial, setActiveMaterial] = useState<any>(null);

  // Auto-expand the first module once data loads
  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
    useEffect(() => {
    if (c?.modules?.length > 0 && expandedMods.size === 0) {
      setExpandedMods(new Set([c.modules[0].id]));
    }
  }, [c?.modules?.length]);

  const { data: assignments = [] }   = api.assignment.byCourse.useQuery(
    { courseId },
    { enabled: !!courseId }
  );
  const { data: quizzes = [] }       = api.quiz.byCourse.useQuery(
    { courseId },
    { enabled: !!courseId }
  );
  const { data: announcements = [] } = api.announcement.list.useQuery(
    { courseId },
    { enabled: !!courseId }
  );

  const markComplete = api.course.markMaterialComplete.useMutation({
    onSuccess: () => void utils.course.myEnrollments.invalidate(),
  });

  function toggleMod(id: string) {
    setExpandedMods(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  // Show spinner while loading
  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  // Not enrolled or course not found
  if (!c) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3">
        <BookOpen className="w-12 h-12 text-gray-200" />
        <p className="text-gray-400 text-sm">Course not found or you are not enrolled.</p>
      </div>
    );
  }

  const modules        = c.modules ?? [];
  const totalMaterials = modules.reduce((s: number, m: any) => s + (m.materials?.length ?? 0), 0);
  const completedMats  = enr?.completedMaterials ?? 0;

  return (
    <div className="flex-1 flex overflow-hidden">

      {/* ── Left sidebar: module/material tree ───────────────── */}
      <div className="w-72 shrink-0 bg-white border-r border-gray-100 flex flex-col overflow-hidden">

        {/* Course header + progress bar */}
        <div className="px-4 py-4 border-b border-gray-100">
          <p className="font-black text-gray-900 text-sm line-clamp-2">{c.title}</p>
          <div className="mt-2">
            <div className="flex justify-between text-xs text-gray-400 mb-1">
              <span>Progress</span>
              <span className="font-semibold">{completedMats}/{totalMaterials} completed</span>
            </div>
            <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-indigo-500 transition-all"
                style={{
                  width: totalMaterials > 0
                    ? `${Math.round((completedMats / totalMaterials) * 100)}%`
                    : "0%",
                }}
              />
            </div>
          </div>
        </div>

        {/* Scrollable tree */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1">

          {/* Modules */}
          {modules.length === 0 ? (
            <p className="px-3 py-4 text-xs text-gray-400 text-center">No modules yet.</p>
          ) : modules.map((mod: any, i: number) => (
            <div key={mod.id}>
              <button
                type="button"
                onClick={() => toggleMod(mod.id)}
                className="w-full flex items-center gap-2 rounded-xl px-3 py-2.5 text-left hover:bg-gray-50 transition"
              >
                {expandedMods.has(mod.id)
                  ? <ChevronDown  className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  : <ChevronRight className="w-3.5 h-3.5 text-gray-400 shrink-0" />}
                <span className="text-xs font-bold text-gray-700 flex-1">
                  Module {i + 1}: {mod.title}
                </span>
              </button>

              {expandedMods.has(mod.id) && (
                <div className="ml-5 space-y-0.5">
                  {(mod.materials ?? []).length === 0 ? (
                    <p className="px-3 py-1.5 text-[11px] text-gray-400">No materials yet.</p>
                  ) : (mod.materials ?? []).map((mat: any) => {
                    const Icon     = MAT_ICON[mat.type] ?? BookOpen;
                    const isActive = activeMaterial?.id === mat.id;
                    return (
                      <button
                        key={mat.id}
                        type="button"
                        onClick={() => setActiveMaterial(mat)}
                        className={`w-full flex items-center gap-2 rounded-xl px-3 py-2 text-left transition ${
                          isActive
                            ? "bg-indigo-50 text-indigo-700"
                            : "hover:bg-gray-50 text-gray-600"
                        }`}
                      >
                        <Icon
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isActive ? "text-indigo-600" : MAT_COLOR[mat.type] ?? "text-gray-400"
                          }`}
                        />
                        <span className="text-xs font-medium flex-1 truncate">{mat.title}</span>
                        {mat.isCompleted && (
                          <CheckCircle className="w-3.5 h-3.5 text-green-500 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}

          {/* Assignments section */}
          {assignments.filter(a => a.status === "published").length > 0 && (
            <div className="pt-2 border-t border-gray-100">
              <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1">
                Assignments
              </p>
              {assignments
                .filter(a => a.status === "published")
                .map(a => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setActiveMaterial({ type: "__assignment", ...a })}
                    className={`w-full flex items-center gap-2 rounded-xl px-3 py-2 text-left transition ${
                      activeMaterial?.id === a.id && activeMaterial?.type === "__assignment"
                        ? "bg-purple-50 text-purple-700"
                        : "hover:bg-gray-50 text-gray-600"
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5 shrink-0 text-purple-500" />
                    <span className="text-xs font-medium flex-1 truncate">{a.title}</span>
                    {a.mySubmission && (
                      <CheckCircle className="w-3.5 h-3.5 text-green-500 shrink-0" />
                    )}
                  </button>
                ))}
            </div>
          )}

          {/* Quizzes section */}
          {quizzes.filter(q => q.status === "published").length > 0 && (
            <div className="pt-2 border-t border-gray-100">
              <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1">
                Quizzes
              </p>
              {quizzes
                .filter(q => q.status === "published")
                .map(q => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setActiveMaterial({ type: "__quiz", ...q })}
                    className={`w-full flex items-center gap-2 rounded-xl px-3 py-2 text-left transition ${
                      activeMaterial?.id === q.id && activeMaterial?.type === "__quiz"
                        ? "bg-blue-50 text-blue-700"
                        : "hover:bg-gray-50 text-gray-600"
                    }`}
                  >
                    <ClipboardList className="w-3.5 h-3.5 shrink-0 text-blue-500" />
                    <span className="text-xs font-medium flex-1 truncate">{q.title}</span>
                    {q.myAttempt && (
                      <CheckCircle className="w-3.5 h-3.5 text-green-500 shrink-0" />
                    )}
                  </button>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Right: content viewer ─────────────────────────────── */}
      <div className="flex-1 overflow-y-auto">
        {!activeMaterial ? (
          <CourseOverview
            course={c}
            modules={modules}
            assignments={assignments}
            quizzes={quizzes}
            announcements={announcements}
          />
        ) : activeMaterial.type === "__assignment" ? (
          <AssignmentViewer assignment={activeMaterial} courseId={courseId} />
        ) : activeMaterial.type === "__quiz" ? (
          <QuizViewer quiz={activeMaterial} courseId={courseId} />
        ) : (
          <MaterialViewer
            material={activeMaterial}
            courseId={courseId}
            onMarkComplete={() =>
              markComplete.mutate({ materialId: activeMaterial.id, courseId })
            }
            isCompleted={!!activeMaterial.isCompleted}
          />
        )}
      </div>
    </div>
  );
}


// ─── Course Overview ──────────────────────────────────────────────────────────

function CourseOverview({
  course, modules, assignments, quizzes, announcements,
}: {
  course: any; modules: any[]; assignments: any[]; quizzes: any[]; announcements: any[];
}) {
  return (
    <div className="p-8 space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-black text-gray-900">{course.title}</h1>
        <p className="text-sm text-gray-500 mt-1 leading-relaxed">{course.description}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 text-center">
        {[
          { label: "Modules",     value: modules.length },
          { label: "Assignments", value: assignments.filter(a => a.status === "published").length },
          { label: "Quizzes",     value: quizzes.filter(q => q.status === "published").length },
        ].map(s => (
          <div key={s.label} className="bg-indigo-50 rounded-2xl p-4">
            <p className="text-2xl font-black text-indigo-700">{s.value}</p>
            <p className="text-xs text-indigo-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Announcements */}
      {announcements.length > 0 && (
        <div>
          <h2 className="text-lg font-black text-gray-900 mb-3">📢 Announcements</h2>
          <div className="space-y-3">
            {announcements.map((ann: any) => (
              <div key={ann.id} className="bg-amber-50 border border-amber-100 rounded-2xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bold text-gray-900 text-sm">{ann.title}</p>
                  {ann.isPinned && (
                    <span className="text-[10px] font-bold text-amber-600 bg-amber-100 px-2 py-0.5 rounded-full shrink-0">
                      📌 Pinned
                    </span>
                  )}
                </div>
                <div
                  className="prose prose-sm text-gray-600 mt-1 max-w-none text-xs leading-relaxed"
                  // biome-ignore lint/security/noDangerouslySetInnerHtml: <explanation>
                  dangerouslySetInnerHTML={{ __html: ann.content }}
                />
                <p className="text-[10px] text-gray-400 mt-2">
                  {ann.author?.name} ·{" "}
                  {new Date(ann.createdAt).toLocaleDateString("en-IN", {
                    day: "numeric", month: "short",
                  })}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="text-sm text-gray-400 text-center">
        👈 Select a module from the left sidebar to start learning.
      </p>
    </div>
  );
}


// ─── Material Viewer ──────────────────────────────────────────────────────────

function MaterialViewer({
  material, courseId, onMarkComplete, isCompleted,
}: {
  material: any; courseId: string;
  onMarkComplete: () => void; isCompleted: boolean;
}) {
  return (
    <div className="p-8 max-w-4xl space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-gray-900">{material.title}</h2>
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize mt-1 inline-block bg-gray-100 ${
            MAT_COLOR[material.type] ?? "text-gray-500"
          }`}>
            {material.type}
          </span>
        </div>
        {isCompleted ? (
          <span className="shrink-0 flex items-center gap-1.5 rounded-xl bg-green-50 text-green-700 font-bold text-sm px-4 py-2.5">
            <CheckCircle className="w-4 h-4" /> Completed
          </span>
        ) : (
          <button
            type="button"
            onClick={onMarkComplete}
            className="shrink-0 rounded-xl bg-green-600 hover:bg-green-500 text-white font-bold text-sm px-5 py-2.5 transition"
          >
            ✓ Mark Complete
          </button>
        )}
      </div>

      {/* Note */}
      {material.type === "note" && material.content && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div
            className="prose prose-sm max-w-none text-gray-700 leading-relaxed"
            // biome-ignore lint/security/noDangerouslySetInnerHtml: <explanation>
            dangerouslySetInnerHTML={{ __html: material.content }}
          />
        </div>
      )}

      {/* Video */}
      {material.type === "video" && material.fileUrl && (
        <div className="bg-black rounded-2xl overflow-hidden shadow-lg">
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          {/** biome-ignore lint/a11y/useMediaCaption: <explanation> */}
<video controls src={material.fileUrl} className="w-full max-h-[70vh]" />
        </div>
      )}

      {/* PDF */}
      {material.type === "pdf" && material.fileUrl && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <iframe src={material.fileUrl} title={material.title} className="w-full h-[70vh]" />
        </div>
      )}

      {/* Image */}
      {material.type === "image" && material.fileUrl && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex justify-center">
          <img
            src={material.fileUrl}
            alt={material.title}
            className="max-h-[60vh] object-contain rounded-xl"
          />
        </div>
      )}

      {/* Link */}
      {material.type === "link" && material.content && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 text-center">
          <LinkIcon className="w-8 h-8 text-purple-400 mx-auto mb-3" />
          <a
            href={material.content}
            target="_blank"
            rel="noopener noreferrer"
            className="text-indigo-600 font-bold hover:underline text-sm break-all"
          >
            {material.content}
          </a>
          <p className="text-xs text-gray-400 mt-2">Opens in new tab</p>
        </div>
      )}
    </div>
  );
}


// ─── Assignment Viewer ────────────────────────────────────────────────────────

function AssignmentViewer({
  assignment, courseId,
}: {
  assignment: any; courseId: string;
}) {
  const utils   = api.useUtils();
  const fileRef = useRef<HTMLInputElement>(null);
  const [content, setContent]   = useState<string>(assignment.mySubmission?.content ?? "");
  const [uploading, setUploading] = useState(false);

  const submit = api.assignment.submit.useMutation({
    onSuccess: () => {
      void utils.course.myEnrollments.invalidate();
      void utils.assignment.mySubmissions.invalidate();
    },
  });

  const isPast        = assignment.dueDate && new Date(assignment.dueDate) < new Date();
  const hasSubmission = !!assignment.mySubmission;
  const isGraded      = assignment.mySubmission?.status === "graded";

  return (
    <div className="p-8 max-w-4xl space-y-5">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-black text-gray-900">{assignment.title}</h2>
        <div className="flex items-center gap-3 mt-1 text-xs text-gray-400 flex-wrap">
          <span className="font-semibold text-purple-600">{assignment.maxMarks} marks</span>
          {assignment.dueDate && (
            <span className={`flex items-center gap-1 ${isPast ? "text-red-500 font-semibold" : ""}`}>
              <Clock className="w-3 h-3" />
              Due {new Date(assignment.dueDate).toLocaleDateString("en-IN", {
                day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
              })}
              {isPast && " (Overdue)"}
            </span>
          )}
        </div>
      </div>

      {/* Instructions */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <h3 className="font-bold text-gray-900 text-sm mb-2">Instructions</h3>
        <div
          className="prose prose-sm max-w-none text-gray-600"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: <explanation>
          dangerouslySetInnerHTML={{ __html: assignment.description }}
        />
      </div>

      {/* Grade display */}
      {isGraded && (
        <div className="bg-green-50 border border-green-200 rounded-2xl p-5">
          <p className="font-bold text-green-800 text-sm mb-1">✅ Graded</p>
          <p className="text-2xl font-black text-green-700">
            {assignment.mySubmission.marks}
            <span className="text-base font-normal text-gray-500"> / {assignment.maxMarks} marks</span>
          </p>
          {assignment.mySubmission.feedback && (
            <p className="text-sm text-green-700 mt-2 italic border-t border-green-200 pt-2">
              {assignment.mySubmission.feedback}
            </p>
          )}
        </div>
      )}

      {/* Submit form — show if not yet graded */}
      {!isGraded && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
          <h3 className="font-bold text-gray-900 text-sm">
            {hasSubmission ? "Update Your Submission" : "Your Submission"}
          </h3>
          <textarea
            rows={6}
            placeholder="Write your answer here..."
            value={content}
            onChange={e => setContent(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition resize-none"
          />
          <button
            type="button"
            onClick={() =>
              submit.mutate({
                assignmentId: assignment.id,
                content:      content || undefined,
              })
            }
            disabled={!content || submit.isPending}
            className="rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-6 py-3 text-sm transition disabled:opacity-50"
          >
            {submit.isPending
              ? "Submitting..."
              : hasSubmission
              ? "Update Submission"
              : "Submit Assignment"}
          </button>
          {submit.error && (
            <p className="text-sm text-red-500">{submit.error.message}</p>
          )}
        </div>
      )}
    </div>
  );
}


// ─── Quiz Viewer ──────────────────────────────────────────────────────────────

function QuizViewer({ quiz, courseId }: { quiz: any; courseId: string }) {
  const utils = api.useUtils();
  const { data: quizFull } = api.quiz.byId.useQuery(
    { id: quiz.id },
    { enabled: !!quiz.id }
  );
  const [answers,   setAnswers]   = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [result,    setResult]    = useState<any>(null);

  const submitAttempt = api.quiz.submitAttempt.useMutation({
    onSuccess: (data) => {
      setSubmitted(true);
      setResult(data);
      void utils.quiz.byCourse.invalidate();
      void utils.quiz.myAttempts.invalidate();
    },
  });

  // Already attempted
  if (quiz.myAttempt) {
    const pct = quiz.totalMarks > 0
      ? Math.round((quiz.myAttempt.score / quiz.totalMarks) * 100)
      : 0;
    return (
      <div className="p-8 max-w-4xl space-y-5">
        <h2 className="text-2xl font-black text-gray-900">{quiz.title}</h2>
        <div className={`rounded-2xl p-8 text-center ${
          quiz.myAttempt.isPassed
            ? "bg-green-50 border border-green-200"
            : "bg-red-50 border border-red-200"
        }`}>
          <p className="text-5xl mb-3">{quiz.myAttempt.isPassed ? "🏆" : "😔"}</p>
          <p className="text-3xl font-black text-gray-900">
            {quiz.myAttempt.score}
            <span className="text-lg font-normal text-gray-500"> / {quiz.totalMarks}</span>
          </p>
          <p className="text-sm text-gray-500 mt-1">{pct}%</p>
          <p className={`font-bold mt-2 text-lg ${
            quiz.myAttempt.isPassed ? "text-green-700" : "text-red-600"
          }`}>
            {quiz.myAttempt.isPassed ? "Passed!" : "Not Passed"}
          </p>
        </div>
      </div>
    );
  }

  // Just submitted — show result
  if (submitted && result) {
    return (
      <div className="p-8 max-w-4xl space-y-5">
        <h2 className="text-2xl font-black text-gray-900">{quiz.title}</h2>
        <div className={`rounded-2xl p-8 text-center ${
          result.isPassed
            ? "bg-green-50 border border-green-200"
            : "bg-amber-50 border border-amber-200"
        }`}>
          <p className="text-5xl mb-3">{result.isPassed ? "🏆" : "📚"}</p>
          <p className="text-3xl font-black text-gray-900">
            {result.score}
            <span className="text-lg font-normal text-gray-500"> / {result.totalMarks}</span>
          </p>
          <p className={`text-lg font-bold mt-2 ${
            result.isPassed ? "text-green-700" : "text-amber-700"
          }`}>
            {result.isPassed
              ? "Congratulations! You passed!"
              : "Keep studying and try again!"}
          </p>
        </div>
      </div>
    );
  }

  // Loading quiz data
  if (!quizFull) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  // Quiz form
  return (
    <div className="p-8 max-w-4xl space-y-6">
      <div>
        <h2 className="text-2xl font-black text-gray-900">{quiz.title}</h2>
        <div className="flex items-center gap-4 mt-1 text-xs text-gray-400">
          <span>{quizFull.questions?.length ?? 0} questions</span>
          <span>{quizFull.totalMarks} total marks</span>
          {quizFull.duration && (
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" /> {quizFull.duration} min
            </span>
          )}
        </div>
        {quiz.description && (
          <p className="text-sm text-gray-500 mt-2">{quiz.description}</p>
        )}
      </div>

      <div className="space-y-5">
        {(quizFull.questions ?? []).map((q: any, i: number) => (
          <div key={q.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-start gap-3 mb-4">
              <span className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                {i + 1}
              </span>
              <p className="font-semibold text-gray-900 text-sm leading-relaxed flex-1">
                {q.question}
              </p>
              <span className="shrink-0 text-xs text-gray-400">
                {q.marks} mark{q.marks !== 1 ? "s" : ""}
              </span>
            </div>

            {/* MCQ */}
            {q.type === "mcq" && (
              <div className="ml-10 grid grid-cols-2 gap-2">
                {(q.options ?? []).map((opt: string, oi: number) => (
                  <button
                    // biome-ignore lint/suspicious/noArrayIndexKey: <explanation>
                    key={oi}
                    type="button"
                    onClick={() => setAnswers(p => ({ ...p, [q.id]: opt }))}
                    className={`rounded-xl border-2 px-4 py-2.5 text-sm font-medium text-left transition ${
                      answers[q.id] === opt
                        ? "border-indigo-500 bg-indigo-50 text-indigo-700 font-bold"
                        : "border-gray-200 text-gray-600 hover:border-indigo-200"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}

            {/* True / False */}
            {q.type === "true_false" && (
              <div className="ml-10 flex gap-3">
                {["True", "False"].map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setAnswers(p => ({ ...p, [q.id]: v }))}
                    className={`flex-1 rounded-xl border-2 py-2.5 text-sm font-bold transition ${
                      answers[q.id] === v
                        ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                        : "border-gray-200 text-gray-500 hover:border-indigo-200"
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            )}

            {/* Short answer */}
            {q.type === "short_answer" && (
              <div className="ml-10">
                <input
                  placeholder="Your answer..."
                  value={answers[q.id] ?? ""}
                  onChange={e => setAnswers(p => ({ ...p, [q.id]: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition"
                />
              </div>
            )}
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => submitAttempt.mutate({ quizId: quiz.id, answers })}
        disabled={submitAttempt.isPending}
        className="w-full rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-4 text-sm transition disabled:opacity-50"
      >
        {submitAttempt.isPending ? "Submitting..." : "Submit Quiz"}
      </button>
    </div>
  );
}