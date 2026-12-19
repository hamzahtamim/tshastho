"use client";
// Super Admin V3: Payment Methods blank-page fix.
// Age fetch fail/hang hole loading kokhono sesh hoto na, page blank thakto.
// Ekhon timeout + error + retry + empty state ache, field null-safe.
import { useCallback, useEffect, useState } from "react";
import { Save, ArrowLeft, Plus, X } from "lucide-react";
import Link from "next/link";

const EMPTY = { method: "", accountNumber: "", accountName: "", accountType: "PERSONAL", instructions: "Send Money only. Do not use Cash Out." };

export default function PaymentSettingsPage() {
  const [methods, setMethods] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newMethod, setNewMethod] = useState({ ...EMPTY });

  const fetchMethods = useCallback(async () => {
    setLoading(true); setError("");
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const res = await fetch("/api/admin/payment-methods", { cache: "no-store", signal: ctrl.signal });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || `Server ${res.status}`);
      setMethods(Array.isArray(data.methods) ? data.methods : []);
    } catch (e: any) {
      setError(e?.name === "AbortError" ? "Server theke response ashte deri hocche (15s timeout)." : (e?.message || "Load hoyni"));
    } finally { clearTimeout(timer); setLoading(false); }
  }, []);
  useEffect(() => { fetchMethods(); }, [fetchMethods]);

  const handleUpdate = (index: number, field: string, value: any) =>
    setMethods((m) => m.map((x, i) => (i === index ? { ...x, [field]: value } : x)));

  async function post(body: any) {
    const res = await fetch("/api/admin/payment-methods", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) throw new Error(data.error || `Server ${res.status}`);
    return data;
  }

  const handleSave = async (methodObj: any) => {
    setSaving(true);
    try { await post(methodObj); alert("✅ Saved successfully!"); fetchMethods(); }
    catch (e: any) { alert("❌ Save hoyni: " + e.message); }
    finally { setSaving(false); }
  };

  const handleAddNew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMethod.method || !newMethod.accountNumber) { alert("Method Name and Account Number are required!"); return; }
    setSaving(true);
    try {
      await post({ ...newMethod, method: newMethod.method.toUpperCase().replace(/\s+/g, "_"), isActive: true });
      alert("✅ New method added successfully!");
      setShowAddForm(false); setNewMethod({ ...EMPTY }); fetchMethods();
    } catch (e: any) { alert("❌ Failed: " + e.message); }
    finally { setSaving(false); }
  };

  const input = "w-full p-2.5 border rounded-lg mt-1 text-sm bg-slate-50";
  const label = "text-xs font-semibold text-slate-600";

  return (
    <div dir="ltr" className="p-6 max-w-4xl mx-auto bg-slate-50 min-h-screen">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link href="/admin" className="p-2 bg-white rounded-full shadow-sm hover:bg-slate-100"><ArrowLeft size={20} className="text-slate-600" /></Link>
          <h1 className="text-2xl font-bold text-slate-800">Payment Methods</h1>
        </div>
        <button onClick={() => setShowAddForm(!showAddForm)} className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700">
          {showAddForm ? <X size={16} /> : <Plus size={16} />} {showAddForm ? "Cancel" : "Add New Method"}
        </button>
      </div>

      {loading && <p className="p-6 text-center text-slate-500">Loading payment methods…</p>}

      {!loading && error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-5 text-center space-y-3">
          <p className="text-red-700 font-semibold">Payment methods load hoyni</p>
          <p className="text-sm text-red-600">{error}</p>
          <button onClick={fetchMethods} className="bg-red-600 text-white px-5 py-2 rounded-lg text-sm font-bold">Abar try korun</button>
        </div>
      )}

      {!loading && !error && methods.length === 0 && !showAddForm && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-center space-y-3">
          <p className="font-bold text-slate-800">Ekhono kono payment method add kora nai</p>
          <p className="text-sm text-slate-500">bKash / Nagad number add korle user top-up-e sei number dekhbe.</p>
          <div className="flex justify-center gap-2">
            {["BKASH", "NAGAD"].map((m) => (
              <button key={m} onClick={() => { setNewMethod({ ...EMPTY, method: m }); setShowAddForm(true); }}
                className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-bold">+ {m} add korun</button>
            ))}
          </div>
        </div>
      )}

      {showAddForm && (
        <form onSubmit={handleAddNew} className="bg-white p-5 rounded-xl border-2 border-green-500 shadow-md mb-6 space-y-4">
          <h2 className="text-lg font-bold text-green-700">Add New Payment Method</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className={label}>Method Name (e.g., BKASH, NAGAD)</label>
              <input required value={newMethod.method} onChange={(e) => setNewMethod({ ...newMethod, method: e.target.value })} className={input + " uppercase"} placeholder="BKASH" /></div>
            <div><label className={label}>Account Number</label>
              <input required value={newMethod.accountNumber} onChange={(e) => setNewMethod({ ...newMethod, accountNumber: e.target.value })} className={input} placeholder="017XXXXXXXX" /></div>
            <div><label className={label}>Account Name (Optional)</label>
              <input value={newMethod.accountName} onChange={(e) => setNewMethod({ ...newMethod, accountName: e.target.value })} className={input} placeholder="Tshastho" /></div>
            <div><label className={label}>Account Type</label>
              <select value={newMethod.accountType} onChange={(e) => setNewMethod({ ...newMethod, accountType: e.target.value })} className={input}>
                <option value="PERSONAL">PERSONAL (Send Money)</option><option value="MERCHANT">MERCHANT (Payment)</option>
                <option value="AGENT">AGENT (Cash Out)</option><option value="BANK">BANK TRANSFER</option>
              </select></div>
          </div>
          <div><label className={label}>Instructions</label>
            <input value={newMethod.instructions} onChange={(e) => setNewMethod({ ...newMethod, instructions: e.target.value })} className={input} /></div>
          <button type="submit" disabled={saving} className="flex items-center gap-2 bg-green-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50">
            <Save size={16} /> {saving ? "Saving…" : "Save New Method"}
          </button>
        </form>
      )}

      <div className="space-y-6">
        {methods.map((method, index) => (
          <div key={method.id || method.method} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h2 className="text-lg font-bold text-blue-600">{method.method}</h2>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input type="checkbox" checked={!!method.isActive} onChange={(e) => handleUpdate(index, "isActive", e.target.checked)} className="w-4 h-4" /> Active
              </label>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><label className={label}>Account Number</label>
                <input value={method.accountNumber || ""} onChange={(e) => handleUpdate(index, "accountNumber", e.target.value)} className={input} /></div>
              <div><label className={label}>Account Name</label>
                <input value={method.accountName || ""} onChange={(e) => handleUpdate(index, "accountName", e.target.value)} className={input} /></div>
              <div><label className={label}>Account Type</label>
                <select value={method.accountType || "PERSONAL"} onChange={(e) => handleUpdate(index, "accountType", e.target.value)} className={input}>
                  <option value="PERSONAL">PERSONAL (Send Money)</option><option value="MERCHANT">MERCHANT (Payment)</option>
                  <option value="AGENT">AGENT (Cash Out)</option><option value="BANK">BANK TRANSFER</option>
                </select></div>
            </div>
            <div><label className={label}>Instructions (Shown to user)</label>
              <input value={method.instructions || ""} onChange={(e) => handleUpdate(index, "instructions", e.target.value)} className={input} /></div>
            <button onClick={() => handleSave(method)} disabled={saving} className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50">
              <Save size={16} /> Save Changes
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
