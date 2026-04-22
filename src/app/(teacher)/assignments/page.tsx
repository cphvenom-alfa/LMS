"use client";
import { api } from "@/trpc/react";
import Link from "next/link";
import { FileText, Clock } from "lucide-react";

export default function AllAssignmentsPage() {
  const { data: courses = [] } = api.course.myCourses.useQuery();
  const courseIds = courses.map(c => c.id);

  // Fetch assignments per course
  const assignments0 = api.assignment.byCourse.useQuery({ courseId: courseIds[0] ?? "" }, { enabled: !!courseIds[0] });
  const assignments1 = api.assignment.byCourse.useQuery({ courseId: courseIds[1] ?? "" }, { enabled: !!courseIds[1] });

  const allCourseAssignments = [assignments0.data, assignments1.data].filter(Boolean).flat();

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b border-gray-100 bg-white px-8 py-5">
        <h1 className="text-2xl font-bold text-gray-900">Assignments</h1>
        <p className="text-sm text-gray-400 mt-0.5">All assignments across your courses</p>
      </div>
      <div className="px-8 py-6">
        {courses.length === 0 ? (
          <div className="flex flex-col items-center py-20">
            <FileText className="w-10 h-10 text-gray-200 mb-3" />
            <p className="text-gray-400">No courses yet.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {courses.map(course => (
              <div key={course.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="flex items-center justify-between px-6 py-4 bg-gray-50 border-b border-gray-100">
                  <p className="font-bold text-gray-900">{course.title}</p>
                  <Link href={`/courses/${course.id}/assignments/create`}
                    className="text-xs text-indigo-600 font-semibold hover:underline">
                    + New Assignment
                  </Link>
                </div>
                <CourseAssignmentList courseId={course.id} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function CourseAssignmentList({ courseId }: { courseId: string }) {
  const { data: assignments = [] } = api.assignment.byCourse.useQuery({ courseId });
  if (assignments.length === 0) {
    return <p className="px-6 py-4 text-sm text-gray-400">No assignments in this course yet.</p>;
  }
  return (
    <div className="divide-y divide-gray-50">
      {assignments.map(a => (
        <Link key={a.id} href={`/courses/${courseId}/assignments/${a.id}`}
          className="flex items-center gap-4 px-6 py-4 hover:bg-gray-50 transition">
          <div className="w-9 h-9 rounded-xl bg-purple-50 flex items-center justify-center shrink-0">
            <FileText className="w-4.5 h-4.5 text-purple-600" style={{ width: 18, height: 18 }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-gray-800 text-sm truncate">{a.title}</p>
            <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-2">
              <span>{(a.submissions as any[]).length} submissions</span>
              {a.dueDate && (
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Due {new Date(a.dueDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                </span>
              )}
            </p>
          </div>
          <div className="text-right shrink-0">
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              a.status === "published" ? "bg-green-100 text-green-700"
              : a.status === "closed"  ? "bg-gray-100 text-gray-500"
              : "bg-blue-100 text-blue-700"
            }`}>{a.status}</span>
            <p className="text-xs text-gray-400 mt-1">{a.maxMarks} marks</p>
          </div>
        </Link>
      ))}
    </div>
  );
}

