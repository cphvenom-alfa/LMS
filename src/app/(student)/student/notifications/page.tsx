"use client";
import { api } from "@/trpc/react";
import { Bell, BookOpen, FileText, ClipboardList, CheckCircle, Info, Star } from "lucide-react";

const NOTIF_CONFIG: Record<string, { bg: string; border: string; color: string; icon: any }> = {
  new_assignment:    { bg: "bg-purple-50", border: "border-purple-100", color: "text-purple-600", icon: FileText     },
  new_quiz:          { bg: "bg-blue-50",   border: "border-blue-100",   color: "text-blue-600",   icon: ClipboardList },
  announcement:      { bg: "bg-amber-50",  border: "border-amber-100",  color: "text-amber-600",  icon: Bell          },
  grade_posted:      { bg: "bg-green-50",  border: "border-green-100",  color: "text-green-600",  icon: CheckCircle   },
  enrollment:        { bg: "bg-teal-50",   border: "border-teal-100",   color: "text-teal-600",   icon: BookOpen      },
  course_approved:   { bg: "bg-green-50",  border: "border-green-100",  color: "text-green-600",  icon: Star          },
  forum_reply:       { bg: "bg-indigo-50", border: "border-indigo-100", color: "text-indigo-600", icon: Info          },
  deadline_reminder: { bg: "bg-red-50",    border: "border-red-100",    color: "text-red-600",    icon: Bell          },
};

function timeAgo(date: Date | string) {
  const diff = Date.now() - new Date(date).getTime();
  const h = Math.floor(diff / 3600000);
  const d = Math.floor(diff / 86400000);
  if (d >= 1) return `${d}d ago`;
  if (h >= 1) return `${h}h ago`;
  return "Just now";
}

export default function StudentNotificationsPage() {
  const utils = api.useUtils();
  const { data: notifications = [] } = api.notification.list.useQuery();
  const markAllRead = api.notification.markAllRead.useMutation({
    onSuccess: () => void utils.notification.list.invalidate(),
  });
  const unread = notifications.filter(n => !n.isRead).length;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b border-gray-100 bg-white px-8 py-5 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
          <p className="text-sm text-gray-400 mt-0.5">{unread > 0 ? `${unread} unread` : "All caught up"}</p>
        </div>
        {unread > 0 && (
          <button type="button" onClick={() => markAllRead.mutate()}
            className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50">
            Mark all read
          </button>
        )}
      </div>
      <div className="px-8 py-6 space-y-3">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center py-20">
            <Bell className="w-12 h-12 text-gray-200 mb-3" />
            <p className="text-gray-400">No notifications yet.</p>
          </div>
        ) : notifications.map(n => {
          const config = NOTIF_CONFIG[n.type] ?? { bg: "bg-gray-50", border: "border-gray-100", color: "text-gray-500", icon: Info };
          const Icon   = config.icon;
          return (
            <div key={n.id}
              className={`rounded-2xl border p-4 flex items-start gap-4 ${config.bg} ${config.border} ${!n.isRead ? "shadow-sm" : "opacity-75"}`}>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${config.bg} border ${config.border}`}>
                <Icon className={`w-5 h-5 ${config.color}`} />
              </div>
              <div className="flex-1">
                <p className={`font-bold text-sm ${!n.isRead ? "text-gray-900" : "text-gray-600"}`}>{n.title}</p>
                <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{n.body}</p>
                <p className="text-[11px] text-gray-400 mt-1">{timeAgo(n.createdAt)}</p>
              </div>
              {!n.isRead && <div className="w-2 h-2 rounded-full bg-indigo-500 mt-1 shrink-0" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

