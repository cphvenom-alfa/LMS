"use client";
import { useState } from "react";
import { api } from "@/trpc/react";
import { Button } from "@/components/ui/button";
import { Plus, Tag } from "lucide-react";

export default function AdminCategoriesPage() {
  const utils = api.useUtils();
  const [form, setForm] = useState({ name: "", slug: "", icon: "" });

  const { data: categories = [] } = api.course.categories.useQuery();
  const create = api.admin.createCategory.useMutation({
    onSuccess: () => { void utils.course.categories.invalidate(); setForm({ name: "", slug: "", icon: "" }); },
  });

  function handleCreate() {
    if (!form.name || !form.slug) return;
    create.mutate({ name: form.name, slug: form.slug, icon: form.icon || undefined });
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b border-gray-100 bg-white px-8 py-5">
        <h1 className="text-2xl font-bold text-gray-900">Course Categories</h1>
        <p className="text-sm text-gray-400 mt-0.5">Manage categories for courses</p>
      </div>
      <div className="px-8 py-6 grid grid-cols-2 gap-6">
        {/* Create */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
          <h2 className="font-bold text-gray-900 text-sm">Add Category</h2>
          <div>
            {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-xs font-semibold text-gray-700 mb-1">Name</label>
            <input placeholder="e.g. Web Development" value={form.name}
              onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition" />
          </div>
          <div>
            {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-xs font-semibold text-gray-700 mb-1">Slug</label>
            <input placeholder="e.g. web-development" value={form.slug}
              onChange={e => setForm(p => ({ ...p, slug: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition" />
          </div>
          <div>
            {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-xs font-semibold text-gray-700 mb-1">Icon (emoji or text)</label>
            <input placeholder="e.g. 💻" value={form.icon}
              onChange={e => setForm(p => ({ ...p, icon: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition" />
          </div>
          {create.error && <p className="text-sm text-red-500">{create.error.message}</p>}
          <Button onClick={handleCreate} disabled={!form.name || !form.slug || create.isPending}
            className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold">
            <Plus className="w-4 h-4 mr-1.5" /> {create.isPending ? "Adding..." : "Add Category"}
          </Button>
        </div>

        {/* List */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h2 className="font-bold text-gray-900 text-sm mb-4">Existing Categories ({categories.length})</h2>
          {categories.length === 0 ? (
            <div className="flex flex-col items-center py-10">
              <Tag className="w-8 h-8 text-gray-200 mb-2" />
              <p className="text-sm text-gray-400">No categories yet.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {categories.map(cat => (
                <div key={cat.id} className="flex items-center gap-3 rounded-xl bg-gray-50 px-4 py-3">
                  {cat.icon && <span className="text-xl">{cat.icon}</span>}
                  <div className="flex-1">
                    <p className="font-semibold text-gray-800 text-sm">{cat.name}</p>
                    <p className="text-xs text-gray-400 font-mono">{cat.slug}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
