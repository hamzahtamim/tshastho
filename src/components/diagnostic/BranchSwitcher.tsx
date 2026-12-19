"use client";
import { useEffect, useState } from "react";
import { Building2, Globe } from "lucide-react";

// Pharmacy-r BranchContext/switcher-er diagnostic version (halka):
// selection localStorage-e thake + "diag:branch" event-e onno page shone.
// Value "" = Shob branch (global). Drop into DiagnosticNav header.
export const BRANCH_KEY = "diag-branch-id";
export function useDiagBranch() {
  const [branchId, setBranchId] = useState("");
  useEffect(() => {
    setBranchId(localStorage.getItem(BRANCH_KEY) || "");
    const on = (e: any) => setBranchId(e.detail || "");
    window.addEventListener("diag:branch", on);
    return () => window.removeEventListener("diag:branch", on);
  }, []);
  return branchId;
}
export default function BranchSwitcher() {
  const [branches, setBranches] = useState<any[]>([]);
  const branchId = useDiagBranch();
  useEffect(() => {
    fetch("/api/diagnostic/branches", { credentials: "include" })
      .then((r) => r.json()).then((j) => Array.isArray(j.branches) && setBranches(j.branches)).catch(() => {});
  }, []);
  if (branches.length === 0) return null; // load na hole khali; 1 branch holeo naam dekhabe
  const pick = (v: string) => {
    if (v) localStorage.setItem(BRANCH_KEY, v); else localStorage.removeItem(BRANCH_KEY);
    window.dispatchEvent(new CustomEvent("diag:branch", { detail: v }));
  };
  return (
    <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5">
      {branchId ? <Building2 size={16} className="text-blue-600" /> : <Globe size={16} className="text-blue-600" />}
      <select value={branchId} onChange={(e) => pick(e.target.value)} className="max-w-[170px] bg-transparent text-sm font-semibold text-slate-700 outline-none" aria-label="Branch">
        <option value="">{branches.length > 1 ? "Shob branch" : (branches[0]?.name || "Main branch") + (branches[0]?.isMain ? " (Main)" : "")}</option>
        {branches.filter((b) => b.isActive).map((b) => (
          <option key={b.id} value={b.id}>{b.name}{b.isMain ? " (Main)" : ""}</option>
        ))}
      </select>
    </label>
  );
}
