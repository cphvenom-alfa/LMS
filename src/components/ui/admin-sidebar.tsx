"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  GraduationCap, LayoutDashboard, BookOpen, Users,
  ShieldCheck, Bell, LogOut, Tag,
} from "lucide-react";
import { signOut } from "@/server/better-auth/client";
import { api } from "@/trpc/react";

const NAV = [
  { href: "/admin/dashboard", label: "Dashboard",       icon: LayoutDashboard },
  { href: "/admin/courses",   label: "Course Approvals", icon: BookOpen        },
  { href: "/admin/users",     label: "Users",            icon: Users           },
  { href: "/admin/categories", label: "Categories",     icon: Tag             },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const router   = useRouter();
  const { data: profile } = api.profile.me.useQuery();
  const { data: pending } = api.admin.pendingCourses.useQuery();

  return (
    <aside className="w-60 h-full bg-slate-900 flex flex-col shrink-0">
      <div className="px-5 py-5 border-b border-slate-700/50">
        <Link href="/admin/dashboard" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-black text-white" style={{ fontFamily: "'Syne', sans-serif" }}>EduFlow</p>
            <p className="text-[10px] text-slate-400">Admin Panel</p>
          </div>
        </Link>
      </div>
      <nav className="flex-1 p-3 space-y-0.5">
        {NAV.map(item => {
          const Icon     = item.icon;
          const isActive = pathname.startsWith(item.href);
          const isCourses = item.href === "/admin/courses";
          return (
            <Link key={item.href} href={item.href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive ? "bg-indigo-600/30 text-indigo-300" : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              }`}>
              <Icon style={{ width: 17, height: 17 }} />
              <span className="flex-1">{item.label}</span>
              {isCourses && pending && pending.length > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white">
                  {pending.length}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-slate-700/50 p-3">
        {profile && (
          <div className="flex items-center gap-2.5 px-2 mb-2">
            <div className="w-7 h-7 rounded-full bg-indigo-600/30 flex items-center justify-center text-xs font-bold text-indigo-300">
              {profile.name.charAt(0).toUpperCase()}
            </div>
            <p className="text-xs text-slate-300 truncate">{profile.name}</p>
          </div>
        )}
        <button type="button" onClick={() => signOut().then(() => router.push("/sign-in"))}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-slate-500 hover:bg-slate-800 hover:text-slate-300 transition">
          <LogOut style={{ width: 14, height: 14 }} /> Sign out
        </button>
      </div>
    </aside>
  );
}
