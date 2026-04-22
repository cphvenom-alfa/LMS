"use client";
import { useState } from "react";
import { api } from "@/trpc/react";
import { useRouter } from "next/navigation";
import { Search, BookOpen, Users, Star } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function StudentBrowsePage() {
  const router = useRouter();
  const [search,     setSearch]     = useState("");
  const [difficulty, setDifficulty] = useState("all");
  const [categoryId, setCategoryId] = useState("all");

  const utils = api.useUtils();
  const { data: courses = [], isLoading } = api.course.list.useQuery({
    search:     search     || undefined,
    difficulty: difficulty !== "all" ? difficulty : undefined,
    categoryId: categoryId !== "all" ? categoryId : undefined,
  });
  const { data: categories = [] } = api.course.categories.useQuery();

  const enroll = api.course.enroll.useMutation({
    onSuccess: (_, vars) => {
      void utils.course.list.invalidate();
      void utils.course.myEnrollments.invalidate();
      router.push(`/student/learn/${vars.courseId}`);
    },
  });

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b border-gray-100 bg-white px-8 py-5">
        <h1 className="text-2xl font-bold text-gray-900">Browse Courses</h1>
        <p className="text-sm text-gray-400 mt-0.5">Discover and enroll in courses taught by expert teachers</p>
      </div>

      <div className="px-8 py-6 space-y-5">
        {/* Search + Filter */}
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input placeholder="Search courses..."
              value={search} onChange={e => setSearch(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-indigo-400 focus:outline-none" />
          </div>
          <Select value={difficulty} onValueChange={setDifficulty}>
            <SelectTrigger className="w-40 rounded-xl border-gray-200 h-10 text-sm bg-white">
              <SelectValue placeholder="Difficulty" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              {["all","beginner","intermediate","advanced"].map(d => (
                <SelectItem key={d} value={d} className="capitalize">{d === "all" ? "All Levels" : d}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger className="w-44 rounded-xl border-gray-200 h-10 text-sm bg-white">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
          </div>
        ) : courses.length === 0 ? (
          <div className="flex flex-col items-center py-20 text-center">
            <BookOpen className="w-12 h-12 text-gray-200 mb-3" />
            <p className="text-gray-400">No courses found. Try adjusting your filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-5">
            {courses.map(c => (
              <div key={c.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition group">
                {c.thumbnail ? (
                  <img src={c.thumbnail} alt={c.title} className="w-full h-40 object-cover group-hover:scale-105 transition-transform duration-300" />
                ) : (
                  <div className="w-full h-40 bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center">
                    <BookOpen className="w-10 h-10 text-indigo-200" />
                  </div>
                )}
                <div className="p-5">
                  <div className="flex items-center gap-2 mb-2">
                    {c.category && (
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600">
                        {(c.category as any).name}
                      </span>
                    )}
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                      c.difficulty === "beginner"     ? "bg-green-50 text-green-600"
                      : c.difficulty === "intermediate" ? "bg-amber-50 text-amber-600"
                      : "bg-red-50 text-red-600"
                    }`}>{c.difficulty}</span>
                  </div>
                  <h3 className="font-bold text-gray-900 text-sm line-clamp-2 mb-1 group-hover:text-indigo-700 transition">{c.title}</h3>
                  <p className="text-xs text-gray-400 mb-3">by {(c.teacher as any)?.name}</p>
                  <div className="flex items-center justify-between text-xs text-gray-400 mb-4">
                    <span className="flex items-center gap-1"><Users className="w-3 h-3" />{c.enrollmentCount ?? 0} enrolled</span>
                    <span>{c.language}</span>
                  </div>
                  {c.isEnrolled ? (
                    <a href={`/student/learn/${c.id}`}
                      className="block w-full text-center rounded-xl bg-green-600 hover:bg-green-500 text-white font-bold py-2.5 text-sm transition">
                      Continue Learning →
                    </a>
                  ) : (
                    <button type="button" onClick={() => enroll.mutate({ courseId: c.id })}
                      disabled={enroll.isPending}
                      className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 text-sm transition disabled:opacity-50">
                      {enroll.isPending ? "Enrolling..." : "Enroll Now — Free"}
                    </button>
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
