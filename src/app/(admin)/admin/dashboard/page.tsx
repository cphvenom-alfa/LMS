import { api } from "@/trpc/server";
export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const stats = await api.admin.stats();

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b border-gray-100 bg-white px-8 py-5">
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-sm text-gray-400 mt-0.5">Platform overview and management</p>
      </div>
      <div className="px-8 py-6 space-y-6">
        <div className="grid grid-cols-4 gap-4">
          {[
            { label: "Total Users",       value: stats.totalUsers,       color: "text-blue-600",   bg: "bg-blue-50"   },
            { label: "Students",          value: stats.students,         color: "text-indigo-600", bg: "bg-indigo-50" },
            { label: "Teachers",          value: stats.teachers,         color: "text-purple-600", bg: "bg-purple-50" },
            { label: "Total Enrollments", value: stats.totalEnrollments, color: "text-teal-600",   bg: "bg-teal-50"   },
            { label: "Total Courses",     value: stats.totalCourses,     color: "text-gray-700",   bg: "bg-gray-50"   },
            { label: "Published",         value: stats.published,        color: "text-green-700",  bg: "bg-green-50"  },
            { label: "Pending Approval",  value: stats.pending,          color: "text-amber-700",  bg: "bg-amber-50"  },
          ].map(s => (
            <div key={s.label} className={`rounded-2xl border border-gray-100 ${s.bg} p-5`}>
              <p className="text-xs font-medium text-gray-500">{s.label}</p>
              <p className={`text-2xl font-bold mt-1 ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
