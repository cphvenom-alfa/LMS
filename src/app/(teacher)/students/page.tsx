import { api } from "@/trpc/server";
export const dynamic = "force-dynamic";

export default async function StudentsPage() {
  const courses = await api.course.myCourses();

  const allEnrollments = (courses as any[]).flatMap(c =>
    ((c.enrollments ?? []) as any[]).map((e: any) => ({ ...e, courseName: c.title, courseId: c.id }))
  );

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b border-gray-100 bg-white px-8 py-5">
        <h1 className="text-2xl font-bold text-gray-900">Students</h1>
        <p className="text-sm text-gray-400 mt-0.5">{allEnrollments.length} total enrollments across {courses.length} courses</p>
      </div>

      <div className="px-8 py-6">
        {courses.length === 0 ? (
          <div className="flex flex-col items-center py-20 text-center">
            <p className="text-gray-400">No courses yet. Students will appear here once you create and publish a course.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {(courses as any[]).map(course => (
              <div key={course.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50 bg-gray-50">
                  <div>
                    <h3 className="font-bold text-gray-900">{course.title}</h3>
                    <p className="text-xs text-gray-400 mt-0.5">{(course.enrollments ?? []).length} students enrolled</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                    course.status === "published" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                  }`}>{course.status}</span>
                </div>
                {(course.enrollments ?? []).length === 0 ? (
                  <p className="px-6 py-4 text-sm text-gray-400">No students enrolled yet.</p>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-50">
                        {["Student","Progress","Status","Enrolled","Completed"].map(h => (
                          <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-gray-400">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {(course.enrollments as any[]).map((enr: any) => (
                        <tr key={enr.id} className="hover:bg-gray-50">
                          <td className="px-5 py-3 font-semibold text-gray-800">Student</td>
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden max-w-24">
                                <div className="h-full rounded-full bg-indigo-500" style={{ width: `${enr.progressPercent ?? 0}%` }} />
                              </div>
                              <span className="text-xs text-gray-500">{enr.progressPercent ?? 0}%</span>
                            </div>
                          </td>
                          <td className="px-5 py-3">
                            <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold capitalize ${
                              enr.status === "completed" ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"
                            }`}>{enr.status}</span>
                          </td>
                          <td className="px-5 py-3 text-xs text-gray-400">
                            {new Date(enr.enrolledAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                          </td>
                          <td className="px-5 py-3 text-xs text-gray-400">
                            {enr.completedAt ? new Date(enr.completedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}