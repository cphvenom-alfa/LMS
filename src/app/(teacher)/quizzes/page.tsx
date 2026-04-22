"use client";
import { api } from "@/trpc/react";
import Link from "next/link";
import { ClipboardList, Plus, Users } from "lucide-react";

export default function TeacherQuizzesPage() {
  const { data: courses = [] } = api.course.myCourses.useQuery();

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b border-gray-100 bg-white px-8 py-5">
        <h1 className="text-2xl font-bold text-gray-900">Quizzes</h1>
        <p className="text-sm text-gray-400 mt-0.5">All quizzes across your courses</p>
      </div>

      <div className="px-8 py-6 space-y-6">
        {courses.length === 0 ? (
          <div className="flex flex-col items-center py-20">
            <ClipboardList className="w-10 h-10 text-gray-200 mb-3" />
            <p className="text-gray-400">No courses yet. Create a course first.</p>
          </div>
        ) : (
          courses.map(course => (
            <div key={course.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 bg-gray-50 border-b border-gray-100">
                <div>
                  <p className="font-bold text-gray-900">{course.title}</p>
                  <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
                    <Users className="w-3 h-3" /> {(course.enrollments as any[]).length} students
                  </p>
                </div>
                <Link href={`/courses/${course.id}/quizzes/create`}
                  className="flex items-center gap-1.5 text-xs text-indigo-600 font-semibold hover:underline">
                  <Plus className="w-3.5 h-3.5" /> New Quiz
                </Link>
              </div>
              <CourseQuizList courseId={course.id} />
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function CourseQuizList({ courseId }: { courseId: string }) {
  const { data: quizzes = [] } = api.quiz.byCourse.useQuery({ courseId });

  if (quizzes.length === 0) {
    return <p className="px-6 py-4 text-sm text-gray-400">No quizzes in this course yet.</p>;
  }

  return (
    <div className="divide-y divide-gray-50">
      {quizzes.map(q => (
        <div key={q.id} className="flex items-center gap-4 px-6 py-4">
          <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
            <ClipboardList className="w-4.5 h-4.5 text-blue-600" style={{ width: 18, height: 18 }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-gray-800 text-sm truncate">{q.title}</p>
            <p className="text-xs text-gray-400 mt-0.5">
              {(q as any).questionCount ?? 0} questions · {q.totalMarks} marks
              {q.duration && ` · ${q.duration} min`}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              q.status === "published" ? "bg-green-100 text-green-700"
              : q.status === "closed"  ? "bg-gray-100 text-gray-500"
              : "bg-blue-100 text-blue-700"
            }`}>{q.status}</span>
            {q.myAttempt !== undefined && (
              <span className="text-xs text-gray-400">{(q as any).attempts?.length ?? 0} attempts</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
