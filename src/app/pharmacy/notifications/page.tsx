"use client";
import PharmacyNav from "@/components/pharmacy/PharmacyNav";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bell, ClipboardList, FileText } from "lucide-react";

// Derived notifications with correct payment labels: a fully paid delivered
// order must never read "Partial/Due". Pending Rx alerts included.
export default function PharmacyNotificationsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    (async () => {
      try {
        const [ordersRes, rxRes] = await Promise.all([
          fetch("/api/pharmacy/orders/list", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: "{}" }).then((r) => r.json()).catch(() => ({})),
          fetch("/api/pharmacy/prescriptions?status=PENDING", { credentials: "include" }).then((r) => r.json()).catch(() => ({})),
        ]);
        const orderItems = (ordersRes.orders || []).slice(0, 50).map((o: any) => {
          const due = Number(o.dueAmount || 0); const paid = Number(o.paidAmount || 0);
          const payLabel = due <= 0 ? "Paid" : paid > 0 ? "Partially paid" : "Unpaid";
          return { id: `order-${o.id}`, kind: "order", href: `/pharmacy/orders/${o.id}`, createdAt: o.createdAt,
            title: `Order ${o.orderNumber || ""} — ${o.status}`, body: `৳${Number(o.finalAmount || 0).toFixed(2)} · ${payLabel}${due > 0 ? ` · Due ৳${due.toFixed(2)}` : ""}` };
        });
        const rxItems = (rxRes.prescriptions || []).map((rx: any) => {
          const days = Math.floor((Date.now() - new Date(rx.createdAt).getTime()) / 86400000);
          return { id: `rx-${rx.id}`, kind: "rx", href: "/pharmacy/prescriptions", createdAt: rx.createdAt,
            title: `Prescription pending — ${rx.patient?.name || "Patient"}`, body: `${days} din pending, verify korun` };
        });
        setItems([...rxItems, ...orderItems].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
      } finally { setLoading(false); }
    })();
  }, []);
  return (
    <div className="min-h-screen bg-slate-50 pb-24"><PharmacyNav pendingOrders={0} />
      <header className="bg-white border-b border-slate-200 sticky top-0 z-[9000] px-4 py-3 flex items-center gap-3">
        <Link href="/pharmacy" className="p-2 hover:bg-slate-100 rounded-full"><ArrowLeft size={20} /></Link>
        <Bell className="text-indigo-600" size={20} /><h1 className="font-bold text-slate-800">Notifications</h1>
      </header>
      <div className="max-w-3xl mx-auto p-4 space-y-3">
        {loading ? <p className="text-center text-slate-500 py-10">Loading…</p>
        : items.length === 0 ? <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center text-slate-500">All caught up</div>
        : items.map((n) => (
          <Link key={n.id} href={n.href} className="flex gap-3 bg-white border border-slate-100 rounded-2xl p-4 hover:shadow-sm">
            {n.kind === "rx" ? <FileText className="text-red-500 shrink-0" size={20} /> : <ClipboardList className="text-indigo-600 shrink-0" size={20} />}
            <span className="min-w-0"><span className="block font-semibold text-slate-800 text-sm">{n.title}</span>
            <span className="block text-xs text-slate-500 mt-0.5">{n.body} · {new Date(n.createdAt).toLocaleDateString("en-GB")}</span></span>
          </Link>))}
      </div>
    </div>
  );
}
