"use client";
import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/trpc/react";
import { Button } from "@/components/ui/button";
import dynamic from "next/dynamic";

const TiptapEditor = dynamic(() => import("@/components/ui/tiptap-editor"), { ssr: false });

export default function CreateAssignmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: courseId } = use(params);
  const router = useRouter();
  const [form, setForm] = useState({ title: "", maxMarks: "100", dueDate: "", allowLate: false });
  const [description, setDescription] = useState("");

  const create = api.assignment.create.useMutation({
    onSuccess: () => router.push(`/courses/${courseId}`),
  });

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b border-gray-100 bg-white px-8 py-5">
        <h1 className="text-2xl font-bold text-gray-900">Create Assignment</h1>
        <p className="text-sm text-gray-400 mt-0.5">Create a new assignment for your students</p>
      </div>
      <div className="px-8 py-6 max-w-3xl">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
          <div>
            {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">Title *</label>
            <input placeholder="Assignment title" value={form.title}
              onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition" />
          </div>

          <div>
            {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">Description / Instructions *</label>
            <div className="rounded-xl border border-gray-200 overflow-hidden">
              <TiptapEditor content={description} onChange={setDescription} placeholder="Describe the assignment requirements..." minHeight="200px" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">Max Marks</label>
              <input type="number" min="1" value={form.maxMarks}
                onChange={e => setForm(p => ({ ...p, maxMarks: e.target.value }))}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition" />
            </div>
            <div className="col-span-2">
              {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">Due Date</label>
              <input type="datetime-local" value={form.dueDate}
                onChange={e => setForm(p => ({ ...p, dueDate: e.target.value }))}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition" />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 cursor-pointer">
            <input type="checkbox" checked={form.allowLate} onChange={e => setForm(p => ({ ...p, allowLate: e.target.checked }))}
              className="w-4 h-4 rounded accent-indigo-600" />
            Allow late submissions
          </label>

          {create.error && <p className="text-sm text-red-500">{create.error.message}</p>}

          <div className="flex gap-3 pt-1">
            <Button variant="outline" onClick={() => router.back()} className="flex-1 rounded-xl h-12 border-gray-200">Cancel</Button>
            <Button onClick={() => create.mutate({ courseId, title: form.title, description, maxMarks: parseInt(form.maxMarks), dueDate: form.dueDate || undefined, allowLate: form.allowLate })}
              disabled={!form.title || !description || create.isPending}
              className="flex-1 rounded-xl h-12 bg-indigo-600 hover:bg-indigo-500 text-white font-bold">
              {create.isPending ? "Creating..." : "Create Assignment"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
