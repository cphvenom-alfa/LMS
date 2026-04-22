"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signUp } from "@/server/better-auth/client";
import { GraduationCap } from "lucide-react";

export default function SignUpPage() {
  const router = useRouter();
  const [form, setForm]       = useState({ name: "", email: "", password: "", confirmPassword: "", role: "student" });
  const [error, setError]     = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirmPassword) { setError("Passwords do not match"); return; }
    if (form.password.length < 6) { setError("Password must be at least 6 characters"); return; }
    setLoading(true);
    const { error } = await signUp.email({ name: form.name, email: form.email, password: form.password });
    if (error) { setError(error.message ?? "Registration failed"); setLoading(false); return; }
    await fetch("/api/auth/set-role", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: form.role }),
    });
    router.push("/dashboard");
    setLoading(false);
  }

  return (
    <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-8">
      <div className="flex flex-col items-center mb-6">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center mb-4 shadow-lg">
          <GraduationCap className="w-7 h-7 text-white" />
        </div>
        <h1 className="text-2xl font-black text-gray-900" style={{ fontFamily: "'Syne', sans-serif" }}>Create Account</h1>
        <p className="text-sm text-gray-400 mt-1">Join EduFlow today</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-xs font-semibold text-gray-700 mb-1">Full Name</label>
          <input type="text" required placeholder="Your name" value={form.name}
            onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none transition" />
        </div>
        <div>
          {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-xs font-semibold text-gray-700 mb-1">Email</label>
          <input type="email" required placeholder="you@example.com" value={form.email}
            onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none transition" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-xs font-semibold text-gray-700 mb-1">Password</label>
            <input type="password" required minLength={6} placeholder="Min 6 chars" value={form.password}
              onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none transition" />
          </div>
          <div>
            {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-xs font-semibold text-gray-700 mb-1">Confirm</label>
            <input type="password" required placeholder="Repeat" value={form.confirmPassword}
              onChange={e => setForm(p => ({ ...p, confirmPassword: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none transition" />
          </div>
        </div>
        {/* Role */}
        <div>
          {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-xs font-semibold text-gray-700 mb-2">I am a</label>
          <div className="grid grid-cols-2 gap-3">
            {[{ value: "student", label: "Student", emoji: "🎓" }, { value: "teacher", label: "Teacher", emoji: "👩‍🏫" }].map(r => (
              <button key={r.value} type="button" onClick={() => setForm(p => ({ ...p, role: r.value }))}
                className={`flex items-center justify-center gap-2 rounded-xl border-2 py-3 text-sm font-semibold transition ${
                  form.role === r.value ? "border-indigo-500 bg-indigo-50 text-indigo-700" : "border-gray-200 text-gray-500"
                }`}>
                <span>{r.emoji}</span>{r.label}
              </button>
            ))}
          </div>
        </div>
        {error && <p className="text-sm text-red-500 bg-red-50 rounded-xl px-3 py-2">{error}</p>}
        <button type="submit" disabled={loading}
          className="w-full rounded-xl py-3.5 text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 disabled:opacity-50 transition shadow-md">
          {loading ? "Creating..." : "Create Account"}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-gray-400">
        Already have an account?{" "}
        <Link href="/sign-in" className="text-indigo-600 font-semibold hover:underline">Sign in</Link>
      </p>
    </div>
  );
}

