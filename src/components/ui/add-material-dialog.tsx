"use client";
import { useState, useRef } from "react";
import { api } from "@/trpc/react";
import { useUploadThing } from "@/utils/uploadthing";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Upload, X } from "lucide-react";
import dynamic from "next/dynamic";

const TiptapEditor = dynamic(() => import("@/components/ui/tiptap-editor"), { ssr: false });

type MaterialType = "pdf" | "video" | "image" | "link" | "note";

export function AddMaterialDialog({ open, moduleId, courseId, onClose, onSuccess }: {
  open: boolean; moduleId: string; courseId: string; onClose: () => void; onSuccess: () => void;
}) {
  const [title,     setTitle]     = useState("");
  const [type,      setType]      = useState<MaterialType>("note");
  const [content,   setContent]   = useState("");
  const [fileUrl,   setFileUrl]   = useState("");
  const [fileName,  setFileName]  = useState("");
  const [linkUrl,   setLinkUrl]   = useState("");
  const [isPreview, setIsPreview] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { startUpload } = useUploadThing("courseMaterial", {
    onClientUploadComplete: (res: { name: any; }[]) => {
      setFileUrl(res[0]?.url ?? "");
      setFileName(res[0]?.name ?? "");
      setUploading(false);
    },
    onUploadError: () => setUploading(false),
  });

  const add = api.course.addMaterial.useMutation({
    onSuccess: () => {
      onSuccess();
      setTitle(""); setType("note"); setContent(""); setFileUrl(""); setFileName(""); setLinkUrl(""); setIsPreview(false);
    },
  });

  function handleSubmit() {
    add.mutate({
      moduleId,
      courseId,
      title,
      type,
      content:   type === "note" ? content : type === "link" ? linkUrl : undefined,
      fileUrl:   ["pdf","video","image"].includes(type) ? fileUrl : undefined,
      fileName:  fileName || undefined,
      isPreview,
    });
  }

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose(); }}>
      <DialogContent className="sm:max-w-2xl rounded-3xl border-0 shadow-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-black text-gray-900">Add Material</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 mt-2">
          <div className="grid grid-cols-2 gap-3">
            <div>
              {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">Title *</label>
              <input placeholder="Material title" value={title} onChange={e => setTitle(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition" />
            </div>
            <div>
              {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">Type</label>
              <Select value={type} onValueChange={val => setType(val as MaterialType)}>
                <SelectTrigger className="rounded-xl border-gray-200 bg-gray-50 h-10 text-sm capitalize">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  {["note","pdf","video","image","link"].map(t => (
                    <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Content by type */}
          {type === "note" && (
            <div>
              {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">Content</label>
              <div className="rounded-xl border border-gray-200 overflow-hidden">
                <TiptapEditor content={content} onChange={setContent} />
              </div>
            </div>
          )}

          {type === "link" && (
            <div>
              {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">URL</label>
              <input placeholder="https://..." value={linkUrl} onChange={e => setLinkUrl(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition" />
            </div>
          )}

          {["pdf","video","image"].includes(type) && (
            <div>
              {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Upload {type.toUpperCase()}
              </label>
              {fileUrl ? (
                <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
                  <p className="text-sm text-gray-700 flex-1 truncate">{fileName}</p>
                  <button type="button" onClick={() => { setFileUrl(""); setFileName(""); }}>
                    <X className="w-4 h-4 text-gray-400" />
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
                  className="w-full rounded-xl border-2 border-dashed border-gray-200 py-8 flex flex-col items-center gap-2 text-gray-400 hover:border-indigo-400 hover:text-indigo-500 transition disabled:opacity-50">
                  <Upload className="w-6 h-6" />
                  <span className="text-sm">{uploading ? "Uploading..." : `Upload ${type}`}</span>
                </button>
              )}
              <input ref={fileRef} type="file"
                accept={type === "pdf" ? ".pdf" : type === "video" ? "video/*" : "image/*"}
                className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (!f) return; setUploading(true); void startUpload([f]); e.target.value = ""; }} />
            </div>
          )}

          <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 cursor-pointer">
            <input type="checkbox" checked={isPreview} onChange={e => setIsPreview(e.target.checked)}
              className="w-4 h-4 rounded accent-indigo-600" />
            Mark as free preview
          </label>

          {add.error && <p className="text-sm text-red-500">{add.error.message}</p>}

          <div className="flex gap-3 pt-1">
            <Button variant="outline" onClick={onClose} className="flex-1 rounded-xl">Cancel</Button>
            <Button onClick={handleSubmit}
              disabled={!title || (type === "link" && !linkUrl) || (["pdf","video","image"].includes(type) && !fileUrl) || add.isPending || uploading}
              className="flex-1 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold disabled:opacity-50">
              {add.isPending ? "Adding..." : "Add Material"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
