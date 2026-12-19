"use client";
import Link from "next/link";
import { ArrowLeft, Bell, CheckCheck } from "lucide-react";
import { useNotifications } from "@/hooks/useNotifications";

export default function DoctorNotificationsPage() {
  const { notifications, unread, loading, markRead, markAllRead } = useNotifications({ sound: false });
  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6">
      <div className="mx-auto max-w-3xl">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/doctor" aria-label="Back" className="rounded-full bg-white p-2 shadow-sm"><ArrowLeft size={18} /></Link>
            <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-800"><Bell size={22} /> Notifications{unread > 0 ? ` (${unread > 9 ? "9+" : unread})` : ""}</h1>
          </div>
          {unread > 0 && (
            <button onClick={markAllRead} className="flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-2 text-sm font-semibold text-white"><CheckCheck size={16} /> Mark all read</button>
          )}
        </div>
        {loading ? (
          <div aria-busy="true" className="space-y-3">
            {[1,2,3,4,5].map((i) => (<div key={i} className="h-20 animate-pulse rounded-2xl bg-slate-200" />))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-slate-500">No notifications yet.</div>
        ) : (
          <div className="space-y-3">
            {notifications.map((n: any) => (
              <button key={n.id} onClick={() => !n.isRead && markRead(n.id)}
                className={`w-full rounded-2xl border p-4 text-left shadow-sm ${n.isRead ? "border-slate-100 bg-white" : "border-blue-200 bg-blue-50"}`}>
                <p className="font-semibold text-slate-800">{n.title || n.type || "Notification"}</p>
                {n.message && <p className="mt-1 text-sm text-slate-600">{n.message}</p>}
                {n.createdAt && <p className="mt-2 text-xs text-slate-400">{new Date(n.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })}</p>}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
