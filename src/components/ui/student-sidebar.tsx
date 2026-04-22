"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  GraduationCap, LayoutDashboard, BookOpen, FileText,
  ClipboardList, TrendingUp, Bell, Settings, LogOut, MessageSquare,
} from "lucide-react";
import { signOut } from "@/server/better-auth/client";
import { api } from "@/trpc/react";

const NAV = [
  { href: "/student/dashboard",      label: "Dashboard",     icon: LayoutDashboard },
  { href: "/student/courses",        label: "Browse Courses", icon: BookOpen        },
  { href: "/student/my-courses",     label: "My Learning",    icon: TrendingUp      },
  { href: "/student/assignments",    label: "Assignments",    icon: FileText        },
  { href: "/student/quizzes",        label: "Quizzes",        icon: ClipboardList   },
  { href: "/student/notifications",  label: "Notifications",  icon: Bell            },
  { href: "/student/settings",       label: "Settings",       icon: Settings        },
];

export function StudentSidebar() {
  const pathname = usePathname();
  const router   = useRouter();
  const { data: profile    } = api.profile.me.useQuery();
  const { data: notifCount } = api.notification.unreadCount.useQuery();

  return (
    <aside className="w-60 h-full bg-slate-900 flex flex-col shrink-0">
      <div className="px-5 py-5 border-b border-slate-700/50">
        <Link href="/student/dashboard" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-sm">
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-black text-white leading-tight" style={{ fontFamily: "'Syne', sans-serif" }}>EduFlow</p>
            <p className="text-[10px] text-slate-400 leading-tight">Student Portal</p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 p-3 space-y-0.5">
        {NAV.map(item => {
          const Icon     = item.icon;
          const isActive = item.href === "/student/dashboard"
            ? pathname === "/student/dashboard"
            : pathname.startsWith(item.href);
          const isNotif  = item.href === "/student/notifications";
          return (
            <Link key={item.href} href={item.href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive ? "bg-indigo-600/30 text-indigo-300" : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              }`}>
              <Icon style={{ width: 17, height: 17 }} />
              <span className="flex-1">{item.label}</span>
              {isNotif && notifCount && notifCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                  {notifCount > 9 ? "9+" : notifCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-700/50 p-3">
        {profile && (
          <div className="flex items-center gap-2.5 px-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-indigo-600/30 flex items-center justify-center text-sm font-bold text-indigo-300 overflow-hidden shrink-0">
              {profile.image
                ? <img src={profile.image} alt={profile.name} className="w-full h-full object-cover" />
                : profile.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-300 truncate">{profile.name}</p>
              <p className="text-[10px] text-slate-500">Student</p>
            </div>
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
