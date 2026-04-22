"use client";
import { useState } from "react";
import { api } from "@/trpc/react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export function AddModuleDialog({ open, courseId, onClose, onSuccess }: {
  open: boolean; courseId: string; onClose: () => void; onSuccess: () => void;
}) {
  const [title, setTitle]       = useState("");
  const [description, setDesc]  = useState("");
  const [order, setOrder]       = useState("0");

  const add = api.course.addModule.useMutation({
    onSuccess: () => { onSuccess(); setTitle(""); setDesc(""); setOrder("0"); },
  });

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose(); }}>
      <DialogContent className="sm:max-w-md rounded-3xl border-0 shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-black text-gray-900">Add Module</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 mt-2">
          <div>
            {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">Module Title *</label>
            <input placeholder="e.g. Introduction to JavaScript" value={title} onChange={e => setTitle(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition" />
          </div>
          <div>
            {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">Description</label>
            <textarea rows={2} placeholder="Optional description" value={description} onChange={e => setDesc(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition resize-none" />
          </div>
          <div>
            {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">Order</label>
            <input type="number" min="0" value={order} onChange={e => setOrder(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition" />
          </div>
          {add.error && <p className="text-sm text-red-500">{add.error.message}</p>}
          <div className="flex gap-3 pt-1">
            <Button variant="outline" onClick={onClose} className="flex-1 rounded-xl">Cancel</Button>
            <Button onClick={() => add.mutate({ courseId, title, description: description || undefined, order: parseInt(order) || 0 })}
              disabled={!title || add.isPending}
              className="flex-1 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold">
              {add.isPending ? "Adding..." : "Add Module"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
