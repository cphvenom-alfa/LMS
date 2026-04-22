"use client";
import { useState, useEffect, useRef } from "react";
import { api } from "@/trpc/react";
import { useUploadThing } from "@/utils/uploadthing";
import { Button } from "@/components/ui/button";

export default function SettingsPage() {
  const { data: profile, refetch } = api.profile.me.useQuery();
  const [form, setForm] = useState({ name: "", bio: "", phone: "" });
  const [avatarUrl, setAvatarUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saved, setSaved] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (profile) {
      setForm({ name: profile.name ?? "", bio: profile.bio ?? "", phone: profile.phone ?? "" });
      setAvatarUrl(profile.image ?? "");
    }
  }, [profile]);

  const { startUpload } = useUploadThing("userAvatar", {
    onClientUploadComplete: (res: { url: any; }[]) => { setAvatarUrl(res[0]?.url ?? ""); setUploading(false); },
    onUploadError: () => setUploading(false),
  });

  const update = api.profile.update.useMutation({
    onSuccess: () => { void refetch(); setSaved(true); setTimeout(() => setSaved(false), 2000); },
  });

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b border-gray-100 bg-white px-8 py-5">
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-400 mt-0.5">Manage your profile and preferences</p>
      </div>
      <div className="px-8 py-6 max-w-2xl space-y-6">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
          <h2 className="font-bold text-gray-900">Profile</h2>

          {/* Avatar */}
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-indigo-100 flex items-center justify-center text-xl font-bold text-indigo-700 overflow-hidden shrink-0">
              {avatarUrl ? <img src={avatarUrl} alt="" className="w-full h-full object-cover" /> : profile?.name?.charAt(0).toUpperCase()}
            </div>
            <Button onClick={() => fileRef.current?.click()} disabled={uploading} variant="outline"
              className="rounded-xl border-gray-200 font-semibold h-9 text-sm px-4">
              {uploading ? "Uploading..." : "Change Photo"}
            </Button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (!f) return; setUploading(true); void startUpload([f]); e.target.value = ""; }} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">Full Name</label>
              <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition" />
            </div>
            <div>
              {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">Phone</label>
              <input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
                placeholder="+91 ..."
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition" />
            </div>
          </div>

          <div>
            {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-sm font-semibold text-gray-700 mb-1.5">Bio</label>
            <textarea rows={3} value={form.bio} onChange={e => setForm(p => ({ ...p, bio: e.target.value }))}
              placeholder="Tell students about yourself..."
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition resize-none" />
          </div>

          <Button onClick={() => update.mutate({ name: form.name, bio: form.bio, phone: form.phone, image: avatarUrl || undefined })}
            disabled={update.isPending || uploading}
            className="rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold h-11 px-8">
            {saved ? "Saved ✓" : update.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>
    </div>
  );
}
