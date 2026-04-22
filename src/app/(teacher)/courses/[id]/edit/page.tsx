"use client";
import { use, useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/trpc/react";
import { useUploadThing } from "@/utils/uploadthing";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Upload, X } from "lucide-react";

export default function EditCoursePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: courses = [] } = api.course.myCourses.useQuery();
  const existing = courses.find(c => c.id === id);
  const { data: categories = [] } = api.course.categories.useQuery();

  const [form, setForm] = useState({ title: "", description: "", difficulty: "beginner" as any, language: "English", categoryId: "", tags: "" });
  const [thumbnail, setThumbnail] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (existing) {
      setForm({
        title:       existing.title,
        description: existing.description,
        difficulty:  existing.difficulty as any,
        language:    existing.language,
        categoryId:  existing.categoryId ?? "",
        tags:        (existing.tags ?? []).join(", "),
      });
      setThumbnail(existing.thumbnail ?? "");
    }
  }, [existing]);

  const { startUpload } = useUploadThing("courseThumbnail", {
    onClientUploadComplete: (res) => { setThumbnail(res[0]?.url ?? ""); setUploading(false); },
    onUploadError: () => setUploading(false),
  });

  const update = api.course.update.useMutation({
    onSuccess: () => router.push(`/courses/${id}`),
  });

  if (!existing) return <div className="flex-1 flex items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div>;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b border-gray-100 bg-white px-8 py-5">
        <h1 className="text-2xl font-bold text-gray-900">Edit Course</h1>
      </div>
      <div className="px-8 py-6 max-w-3xl">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
          {/* Thumbnail */}
          <div>
            {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-2">Thumbnail</label>
            {thumbnail ? (
              <div className="relative w-full h-40 rounded-xl overflow-hidden">
                <img src={thumbnail} alt="thumbnail" className="w-full h-full object-cover" />
                <button type="button" onClick={() => setThumbnail("")}
                  className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/50 flex items-center justify-center text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
                className="w-full h-40 rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center text-gray-400 hover:border-indigo-400 hover:text-indigo-500 transition disabled:opacity-50">
                <Upload className="w-6 h-6 mb-1" />
                <span className="text-sm">{uploading ? "Uploading..." : "Upload thumbnail"}</span>
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/*" className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (!f) return; setUploading(true); void startUpload([f]); e.target.value = ""; }} />
          </div>

          <div>
            {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">Title *</label>
            <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition" />
          </div>
          <div>
            {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">Description *</label>
            <textarea rows={4} value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition resize-none" />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">Difficulty</label>
              <Select value={form.difficulty} onValueChange={val => setForm(p => ({ ...p, difficulty: val as any }))}>
                <SelectTrigger className="rounded-xl border-gray-200 bg-gray-50 h-11 text-sm capitalize"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-xl">
                  {["beginner","intermediate","advanced"].map(d => <SelectItem key={d} value={d} className="capitalize">{d}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">Language</label>
              <Select value={form.language} onValueChange={val => setForm(p => ({ ...p, language: val }))}>
                <SelectTrigger className="rounded-xl border-gray-200 bg-gray-50 h-11 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-xl">
                  {["English","Hindi","Tamil","Telugu","Kannada","Other"].map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">Category</label>
              <Select value={form.categoryId} onValueChange={val => setForm(p => ({ ...p, categoryId: val }))}>
                <SelectTrigger className="rounded-xl border-gray-200 bg-gray-50 h-11 text-sm"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent className="rounded-xl">
                  {categories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">Tags</label>
            <input placeholder="e.g. javascript, web, beginner" value={form.tags}
              onChange={e => setForm(p => ({ ...p, tags: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition" />
          </div>
          {update.error && <p className="text-sm text-red-500">{update.error.message}</p>}
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => router.back()} className="flex-1 rounded-xl h-12 border-gray-200">Cancel</Button>
            <Button onClick={() => update.mutate({ id, title: form.title, description: form.description, difficulty: form.difficulty, language: form.language, categoryId: form.categoryId || undefined, thumbnail: thumbnail || undefined, tags: form.tags.split(",").map(t => t.trim()).filter(Boolean) })}
              disabled={!form.title || !form.description || update.isPending || uploading}
              className="flex-1 rounded-xl h-12 bg-indigo-600 hover:bg-indigo-500 text-white font-bold">
              {update.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
