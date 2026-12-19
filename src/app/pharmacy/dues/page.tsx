"use client";
import PharmacyNav from "@/components/pharmacy/PharmacyNav";
import PermissionGuard from "@/components/staff/PermissionGuard";
import { useEffect, useState, Fragment } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, DollarSign, Phone, User, CheckCircle, Clock, AlertCircle, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/i18n/LanguageProvider";

function PharmacyDuesPageInner() {
  const { t: tr } = useLanguage();
  const router = useRouter();
  const { user } = useAuth();
  const [dues, setDues] = useState<any[]>([]);
  const [totalUnpaid, setTotalUnpaid] = useState(0);
  const [customerDue, setCustomerDue] = useState(0);
  const [purchaseDue, setPurchaseDue] = useState(0);
  const [draftDues, setDraftDues] = useState<any[]>([]);
  const [draftAmount, setDraftAmount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("UNPAID");
  const [showPayModal, setShowPayModal] = useState<any>(null);
  const [payAmount, setPayAmount] = useState("");

  const loadDues = () => {
    const email = user?.email;
    if (!email) { setLoading(false); return; }

    fetch("/api/pharmacy/dues", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    })
    .then(res => res.json())
    .then(data => {
      if (data.dues) setDues(data.dues);
      if (data.totalUnpaid !== undefined) setTotalUnpaid(data.totalUnpaid);
      if (data.customerDue !== undefined) setCustomerDue(data.customerDue);
      if (data.purchaseDue !== undefined) setPurchaseDue(data.purchaseDue);
      setDraftDues(data.draftDues || []); setDraftAmount(data.draftAmount || 0);
      setLoading(false);
    })
    .catch(() => setLoading(false));
  };

  useEffect(() => { if (user?.email) loadDues(); }, [user?.email]);

  const handlePay = async () => {
    if (!payAmount || parseFloat(payAmount) <= 0) return;

    await fetch("/api/pharmacy/dues/pay", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dueId: showPayModal.id, amount: payAmount }),
    });

    setShowPayModal(null);
    setPayAmount("");
    loadDues();
  };

  // Payment state derives from remaining money, not the stored status:
  // PO status PARTIAL means partially RECEIVED, and a paid order's stored
  // status can lag its payment. Either one used to render a Partial/Due
  // warning on orders that were already paid.
  const remainingOf = (d: any) => d.remaining != null
    ? Math.max(0, Number(d.remaining))
    : Math.max(0, Number(d.amount || 0) - Number(d.paidAmount || 0));
  const payStatusOf = (d: any) => remainingOf(d) <= 0.005 ? "PAID" : Number(d.paidAmount || 0) > 0 ? "PARTIAL" : "DUE";
  const poStatusLabel = (st: string) => st === "PARTIAL" ? "Partially received" : st === "RECEIVED" ? "Received" : st === "ORDERED" ? "Ordered" : st;

  const filtered = dues.filter(d => {
    if (filter === "UNPAID") return remainingOf(d) > 0.005;
    if (filter === "PAID") return remainingOf(d) <= 0.005;
    return true;
  });

  const formatDate = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

  if (loading) return <div className="p-6 text-center text-slate-500">{tr("px.b04ba49f", "Loading...")}</div>;

  return (
    <div className="min-h-screen bg-slate-50 pb-10"><PharmacyNav pendingOrders={0} />
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 sticky top-0 z-50">
        <button onClick={() => router.back()} className="flex items-center gap-2 text-slate-600">
          <ArrowLeft size={20} />{" "}{tr("px.b52b36b7", "Back")}
        </button>
        <h1 className="font-bold text-slate-800">{tr("px.66e500d4", "Customer Dues")}</h1>
        <div className="w-6"></div>
      </header>

      <div className="max-w-4xl mx-auto p-6">
        {/* Summary Card */}
        <div className="bg-gradient-to-br from-red-500 to-pink-500 text-white rounded-2xl p-5 mb-6">
          <p className="text-sm text-red-100 mb-1">Customer Due</p>
          <p className="text-3xl font-bold">৳{customerDue.toFixed(2)}</p><p className="text-sm text-red-100 mt-2">Supplier Purchase Due (payable): ৳{purchaseDue.toFixed(2)}</p>{draftAmount > 0 && <p className="text-xs text-red-100 mt-1">Draft PO (not ordered, not payable): ৳{draftAmount.toFixed(2)}</p>}
          <p className="text-xs text-red-100 mt-2">{dues.filter(d => d.type !== "PURCHASE" && remainingOf(d) > 0.005).length} customers owe you</p>
        </div>

        {draftDues.length > 0 && (<div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-4">
          <h2 className="font-bold text-amber-800 text-sm mb-2">Draft Purchase Orders — not ordered yet, not payable</h2>
          {draftDues.map((d) => (<div key={d.id} className="flex justify-between text-sm text-amber-900 py-1">
            <span>Supplier: {d.supplierName} — {d.reference} ({d.status})</span><strong>৳{Number(d.dueAmount).toFixed(2)}</strong></div>))}
        </div>)}
        {/* Filter Tabs */}
        <div className="flex gap-2 mb-4">
          {[
            { key: "UNPAID", label: "Unpaid" },
            { key: "PAID", label: "Paid" },
            { key: "ALL", label: "All" },
          ].map(f => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-4 py-2 rounded-lg text-xs font-medium ${filter === f.key ? "bg-slate-800 text-white" : "bg-white text-slate-600 border border-slate-200"}`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white p-12 rounded-2xl text-center border border-slate-100">
            <DollarSign size={64} className="mx-auto text-slate-300 mb-4" />
            <h2 className="text-lg font-bold text-slate-800 mb-2">{tr("px.3e739adc", "No dues found")}</h2>
            <p className="text-sm text-slate-500">{tr("px.04b4c710", "When customers buy on credit, they will appear here")}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {[...filtered].sort((a,b)=>(a.type==="PURCHASE"?1:0)-(b.type==="PURCHASE"?1:0)).map((due, idx, arr) => { const showHead = idx===0 || (arr[idx-1].type==="PURCHASE") !== (due.type==="PURCHASE");
              const remaining = remainingOf(due);
              const payStatus = payStatusOf(due);
              const isPaid = payStatus === "PAID";
              return (<Fragment key={due.id}>
                {showHead && <h2 className="font-bold text-slate-800 pt-2">{due.type === "PURCHASE" ? "Supplier Purchase Due" : "Customer Due"}</h2>}
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${isPaid ? "bg-green-100 text-green-600" : payStatus === "PARTIAL" ? "bg-yellow-100 text-yellow-600" : "bg-red-100 text-red-600"}`}>
                        {isPaid ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800 text-sm truncate">{due.type === "PURCHASE" ? `Supplier: ${due.supplierName}` : due.patientName}</p>
                        {due.patientPhone ? (
                          <a href={`tel:${due.patientPhone}`} className="text-xs text-slate-500 flex items-center gap-1">
                            <Phone size={10} /> {due.patientPhone}
                          </a>
                        ) : (
                          <span className="text-xs text-slate-500">Purchase due{due.reference ? ` - ${due.reference}` : ""}</span>
                        )}
                        <p className="text-[10px] text-slate-400 mt-0.5">{formatDate(due.createdAt)}{due.type === "PURCHASE" && due.poStatus ? ` · PO: ${poStatusLabel(due.poStatus)}` : ""}</p>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className={`font-bold text-sm ${isPaid ? "text-green-600 line-through" : "text-red-600"}`}>
                        ৳{Number(due.amount || 0).toFixed(2)}
                      </p>
                      {!isPaid && (
                        <p className="text-xs text-slate-500">{tr("px.1e04df53", "Due: ৳")}{remaining.toFixed(2)}</p>
                      )}
                      <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-medium ${
                        isPaid ? "bg-green-100 text-green-600" :
                        payStatus === "PARTIAL" ? "bg-yellow-100 text-yellow-600" :
                        "bg-red-100 text-red-600"
                      }`}>{payStatus}</span>
                    </div>
                  </div>

                  {due.note && (
                    <p className="text-xs text-slate-500 bg-slate-50 p-2 rounded-lg mb-3">{due.note}</p>
                  )}

                  {due.type !== "PURCHASE" && !isPaid && (
                    <Button onClick={() => { setShowPayModal(due); setPayAmount(remaining.toString()); }} className="w-full" size="sm">
                      <Plus size={14} className="mr-1" />{" "}{tr("px.6577ced3", "Record Payment")}
                    </Button>
                  )}
                </div>
              </Fragment>);
            })}
          </div>
        )}
      </div>

      {/* Pay Modal */}
      {showPayModal && (
        <div className="fixed inset-0 bg-black/50 z-[10050] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-5">
            <h2 className="font-bold text-slate-800 mb-3">{tr("px.6577ced3", "Record Payment")}</h2>
            <p className="text-sm text-slate-600 mb-1">{tr("px.5e0d7363", "Customer:")}{" "}<strong>{showPayModal.patientName}</strong></p>
            <p className="text-sm text-slate-600 mb-4">
              {tr("px.30ad4167", "Remaining:")}{" "}<strong className="text-red-600">৳{remainingOf(showPayModal).toFixed(2)}</strong>
            </p>

            <label className="block text-xs font-medium text-slate-700 mb-1">{tr("px.34f0fb62", "Payment Amount (৳)")}</label>
            <Input
              type="number"
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              placeholder="0.00"
            />

            <div className="flex gap-2 mt-4">
              <Button variant="outline" onClick={() => setShowPayModal(null)} className="flex-1">{tr("px.77dfd213", "Cancel")}</Button>
              <Button onClick={handlePay} className="flex-1">{tr("px.6577ced3", "Record Payment")}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// WRAPPED WITH PERMISSION GUARD
export default function PharmacyDuesPage() {
  return (
    <PermissionGuard permission={"view_dues"}>
      <PharmacyDuesPageInner />
    </PermissionGuard>
  );
}
