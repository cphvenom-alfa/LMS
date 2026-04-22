"use client";
import { api } from "@/trpc/react";
import Link from "next/link";
import { Plus, BookOpen, Users, Edit, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function CoursesPage() {
  const utils = api.useUtils();
  const { data: courses = [] } = api.course.myCourses.useQuery();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const deleteCourse = api.course.delete.useMutation({
    onSuccess: () => { void utils.course.myCourses.invalidate(); setDeleteId(null); },
  });

  const submit = api.course.submitForReview.useMutation({
    onSuccess: () => void utils.course.myCourses.invalidate(),
  });

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b border-gray-100 bg-white px-8 py-5 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Courses</h1>
          <p className="text-sm text-gray-400 mt-0.5">Create and manage your course content</p>
        </div>
        <Link href="/courses/create">
          <Button className="rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-md">
            <Plus className="w-4 h-4 mr-2" /> New Course
          </Button>
        </Link>
      </div>

      <div className="px-8 py-6">
        {courses.length === 0 ? (
          <div className="flex flex-col items-center py-20 text-center">
            <BookOpen className="w-14 h-14 text-gray-200 mb-4" />
            <p className="text-gray-400 mb-4">No courses yet. Create your first one!</p>
            <Link href="/courses/create">
              <Button className="rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold">
                Create Course
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-5">
            {courses.map(c => (
              <div key={c.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition">
                {c.thumbnail ? (
                  <img src={c.thumbnail} alt={c.title} className="w-full h-40 object-cover" />
                ) : (
                  <div className="w-full h-40 bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center">
                    <BookOpen className="w-10 h-10 text-indigo-200" />
                  </div>
                )}
                <div className="p-5">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="font-bold text-gray-900 text-sm line-clamp-2 flex-1">{c.title}</h3>
                    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                      c.status === "published"         ? "bg-green-100 text-green-700"
                      : c.status === "pending_approval" ? "bg-amber-100 text-amber-700"
                      : c.status === "archived"         ? "bg-gray-100 text-gray-500"
                      : "bg-blue-100 text-blue-700"
                    }`}>{c.status.replace(/_/g, " ")}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-gray-400 mb-4">
                    <span className="flex items-center gap-1"><Users className="w-3 h-3" />{(c.enrollments as any[]).length} students</span>
                    <span className="capitalize">{c.difficulty}</span>
                    {(c.category as any)?.name && <span>{(c.category as any).name}</span>}
                  </div>
                  <div className="flex gap-2">
                    <Link href={`/courses/${c.id}`} className="flex-1">
                      <Button variant="outline" className="w-full rounded-xl border-gray-200 text-sm h-9">
                        <Edit className="w-3.5 h-3.5 mr-1.5" /> Manage
                      </Button>
                    </Link>
                    {c.status === "draft" && (
                      <Button onClick={() => submit.mutate({ id: c.id })} disabled={submit.isPending}
                        className="flex-1 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm h-9 font-semibold">
                        Submit
                      </Button>
                    )}
                    <Button variant="outline" onClick={() => setDeleteId(c.id)}
                      className="rounded-xl border-red-100 text-red-500 hover:bg-red-50 h-9 px-3">
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <AlertDialog open={!!deleteId} onOpenChange={v => { if (!v) setDeleteId(null); }}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Course?</AlertDialogTitle>
            <AlertDialogDescription>This will permanently delete the course, all modules, materials, assignments, and quizzes. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteId && deleteCourse.mutate({ id: deleteId })}
              className="rounded-xl bg-red-600 hover:bg-red-500 text-white">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
