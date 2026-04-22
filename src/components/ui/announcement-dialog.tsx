"use client";
import { useState } from "react";
import { api } from "@/trpc/react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import dynamic from "next/dynamic";

const TiptapEditor = dynamic(() => import("@/components/ui/tiptap-editor"), { ssr: false });

export function AnnouncementDialog({ open, courseId, onClose, onSuccess }: {
  open: boolean; courseId?: string; onClose: () => void; onSuccess: () => void;
}) {
  const [title,    setTitle]    = useState("");
  const [content,  setContent]  = useState("");
  const [isPinned, setIsPinned] = useState(false);

  const create = api.announcement.create.useMutation({
    onSuccess: () => { onSuccess(); setTitle(""); setContent(""); setIsPinned(false); },
  });

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose(); }}>
      <DialogContent className="sm:max-w-2xl rounded-3xl border-0 shadow-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-black text-gray-900">📢 New Announcement</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 mt-2">
          <div>
            {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">Title *</label>
            <input placeholder="Announcement title" value={title} onChange={e => setTitle(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition" />
          </div>
          <div>
            {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">Content *</label>
            <div className="rounded-xl border border-gray-200 overflow-hidden">
              <TiptapEditor content={content} onChange={setContent} />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 cursor-pointer">
            <input type="checkbox" checked={isPinned} onChange={e => setIsPinned(e.target.checked)}
              className="w-4 h-4 rounded accent-indigo-600" />
            Pin this announcement
          </label>
          {create.error && <p className="text-sm text-red-500">{create.error.message}</p>}
          <div className="flex gap-3 pt-1">
            <Button variant="outline" onClick={onClose} className="flex-1 rounded-xl">Cancel</Button>
            <Button onClick={() => create.mutate({ courseId, title, content, isPinned })}
              disabled={!title || !content || create.isPending}
              className="flex-1 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold">
              {create.isPending ? "Posting..." : "Post Announcement"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
