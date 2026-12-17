"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useBranch } from "@/context/BranchContext";
import { useNotifications } from "@/hooks/useNotifications";
import {
  LayoutDashboard, Pill, History, Truck, ShoppingCart,
  Users, UserCog, ClipboardList, DollarSign, Bell, Wallet,
  FileText, RotateCcw, Building2, ArrowLeftRight, Shield,
  Repeat, FileSpreadsheet, ShieldAlert, Trash2, BookOpen,
  Barcode, Lightbulb, ScanLine, MessageSquare, BarChart3, Receipt,
  Menu, X, ChevronRight, Package, AlertTriangle, LogOut, User, ChevronDown, Globe
} from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";

const NAV = [
  { href: "/pharmacy", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/pharmacy/medicines", icon: Pill, label: "Medicines" },
  { href: "/pharmacy/medicines/bulk", icon: FileSpreadsheet, label: "Bulk" },
  { href: "/pharmacy/barcodes", icon: Barcode, label: "Barcodes" },
  { href: "/pharmacy/sms", icon: MessageSquare, label: "SMS" },
  { href: "/pharmacy/rx-requests", icon: FileText, label: "Rx Requests" },
  { href: "/pharmacy/tax-config", icon: Receipt, label: "Tax/VAT" },
  { href: "/pharmacy/analytics", icon: BarChart3, label: "Analytics" },
  { href: "/pharmacy/audit", icon: Shield, label: "Audit" },
  { href: "/pharmacy/batches", icon: Package, label: "Batches" },
  { href: "/pharmacy/stock-alerts", icon: AlertTriangle, label: "Low Stock" },
  { href: "/pharmacy/refill-reminders", icon: Repeat, label: "Refills" },
  { href: "/pharmacy/narcotic-register", icon: ShieldAlert, label: "Narcotic" },
  { href: "/pharmacy/expiry-write-off", icon: Trash2, label: "Write-off" },
  { href: "/pharmacy/credit-ledger", icon: BookOpen, label: "Credit" },
  { href: "/pharmacy/payroll", icon: Wallet, label: "Payroll" },
  { href: "/pharmacy/attendance", icon: ClipboardList, label: "Attendance" },
  { href: "/pharmacy/hr", icon: UserCog, label: "HR" },
  { href: "/pharmacy/stock-movements", icon: History, label: "Stock" },
  { href: "/pharmacy/suppliers", icon: Truck, label: "Suppliers" },
  { href: "/pharmacy/purchases", icon: ShoppingCart, label: "Purchases" },
  { href: "/pharmacy/pos", icon: ShoppingCart, label: "POS" },
  { href: "/pharmacy/orders", icon: ClipboardList, label: "Orders" },
  { href: "/pharmacy/customers", icon: Users, label: "Customers" },
  { href: "/pharmacy/staff", icon: UserCog, label: "Staff" },
  { href: "/pharmacy/dues", icon: DollarSign, label: "Dues" },
  { href: "/pharmacy/finance", icon: Wallet, label: "Finance" },
  { href: "/pharmacy/delivery-payouts", icon: Truck, label: "Delivery payouts" },
  { href: "/pharmacy/prescriptions", icon: FileText, label: "Rx Verify" },
  { href: "/pharmacy/returns", icon: RotateCcw, label: "Returns" },
  { href: "/pharmacy/branches", icon: Building2, label: "Branches" },
  { href: "/pharmacy/transfers", icon: ArrowLeftRight, label: "Transfers" },
  { href: "/pharmacy/dgda", icon: Shield, label: "DGDA" },
  { href: "/pharmacy/notifications", icon: Bell, label: "Notifications" },
];

export default function PharmacyNav({ pendingOrders = 0 }: { pendingOrders?: number }) {
  const { t: tr } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuth();
  const { unread } = useNotifications();
  const { branches, activeBranch, setActiveBranch, loading, error } = useBranch();
  const [isOpen, setIsOpen] = useState(false);
  const [isBranchOpen, setIsBranchOpen] = useState(false);
  const [showLogout, setShowLogout] = useState(false);

  const handleLogout = () => {
    
    ["userRole","token","auth-token","session"].forEach((c)=>{document.cookie=`${c}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;}); try{localStorage.removeItem("email");}catch{}
    router.push("/login");
  };

  return (
    <>
      <div className="bg-white border-b border-slate-200 sticky top-0 z-[9000] px-4 py-3 flex items-center justify-between shadow-sm">
        <Link href="/pharmacy" className="flex items-center gap-2">
          <Image src="/logo.png" alt={tr("px.0050a65c", "Tshastho")} width={120} height={30} className="object-contain" priority />
          <span className="hidden sm:inline-block text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full font-bold uppercase tracking-widest border border-indigo-100">{tr("px.2f6c536b", "Pharmacy")}</span>
        </Link>

        <div className="flex items-center gap-2">
          
          {/* Branch Switcher */}
          <div className="relative mr-2">
            {branches.length > 1 ? (
              <button 
                onClick={() => setIsBranchOpen(!isBranchOpen)}
                className="flex items-center gap-2 bg-slate-50 border border-slate-200 hover:border-indigo-300 px-3 py-1.5 rounded-lg transition-colors"
              >
                {activeBranch?.isGlobal ? <Globe size={16} className="text-indigo-600" /> : <Building2 size={16} className="text-indigo-600" />}
                <span className="text-sm font-semibold text-slate-700 truncate max-w-[100px] sm:max-w-[150px]">
                  {(activeBranch?.isGlobal ? tr("pd.allBr", "All Branches (Global)") : activeBranch?.name) || tr("px.890d7b34", "Select Branch")}
                </span>
                <ChevronDown size={14} className="text-slate-400" />
              </button>
            ) : (
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg">
                <Building2 size={16} className="text-indigo-600" />
                <span className="text-sm font-semibold text-slate-700 truncate max-w-[120px]">
                  {(activeBranch?.isGlobal ? tr("pd.allBr", "All Branches (Global)") : activeBranch?.name) || tr("pd.allBr", "All Branches (Global)")}
                </span>
              </div>
            )}

            {isBranchOpen && branches.length > 1 && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setIsBranchOpen(false)} />
                <div className="absolute top-full mt-2 right-0 w-64 bg-white border border-slate-100 shadow-xl rounded-xl z-50 py-1.5 max-h-64 overflow-y-auto">
                  {loading && <div className="px-4 py-2 text-sm text-slate-500">{tr("px.70656484", "Loading branches...")}</div>}
                  {!loading && branches.map((b) => (
                    <button
                      key={b.id}
                      onClick={() => { setActiveBranch(b); setIsBranchOpen(false); }}
                      className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between hover:bg-slate-50 transition-colors ${
                        activeBranch?.id === b.id ? "text-indigo-600 font-bold bg-indigo-50/50" : "text-slate-600 font-medium"
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                         {b.isGlobal ? <Globe size={14} className="text-indigo-500" /> : <Building2 size={14} className="text-slate-400" />}
                         <span className="truncate">{b.isGlobal ? tr("pd.allBr", "All Branches (Global)") : b.name}</span>
                      </div>
                      {b.isMain && <span className="text-[10px] uppercase tracking-wider bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded">{tr("px.62bce942", "Main")}</span>}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <Link href="/pharmacy/notifications" className="w-8 h-8 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200 flex items-center justify-center relative transition-colors">
            <Bell size={16} className="text-slate-600" />
            {unread > 0 && <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-red-500 text-white text-[9px] font-bold border-2 border-white rounded-full flex items-center justify-center">{unread > 9 ? "9+" : unread}</span>}
          </Link>
          
          <Link href="/pharmacy/profile" className="hidden sm:flex w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full items-center justify-center text-white font-bold text-xs shadow-sm">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt={tr("px.9f8a2389", "User")} className="w-full h-full object-cover rounded-full" />
            ) : (
              user?.name?.charAt(0)?.toUpperCase() || "P"
            )}
          </Link>
          
          <button onClick={() => setShowLogout(true)} title="Logout" aria-label="Logout" className="hidden sm:flex w-8 h-8 items-center justify-center text-slate-400 hover:text-red-500 bg-slate-50 hover:bg-red-50 border border-slate-200 rounded-full transition-colors">
            <LogOut size={14} />
          </button>
          
          <button onClick={() => setIsOpen(true)} className="p-2 ml-1 bg-slate-800 text-white rounded-lg hover:bg-slate-700 transition-colors shadow-md">
            <Menu size={18} />
          </button>
        </div>
      </div>

      {showLogout && (<div className="fixed inset-0 bg-black/50 z-[21000] flex items-center justify-center p-4"><div className="bg-white rounded-2xl w-full max-w-sm p-6 text-center shadow-2xl"><h2 className="font-bold text-lg text-slate-800 mb-2">Logout korben?</h2><p className="text-sm text-slate-500 mb-5">Apni ki sotti logout korte chan?</p><div className="flex gap-3"><button onClick={() => setShowLogout(false)} className="flex-1 py-2.5 rounded-xl border border-slate-200 font-semibold text-slate-700">Cancel</button><button onClick={() => { setShowLogout(false); handleLogout(); }} className="flex-1 py-2.5 rounded-xl bg-red-600 text-white font-semibold">Logout</button></div></div></div>)}
      {/* Slide-out Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-[20000] flex justify-end">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity" onClick={() => setIsOpen(false)}></div>
          
          <div className="relative w-72 max-w-[80vw] h-full bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
            <div className="flex items-center justify-between p-4 border-b border-slate-100">
              <Image src="/logo.png" alt={tr("px.0050a65c", "Tshastho")} width={100} height={24} className="object-contain" />
              <button onClick={() => setIsOpen(false)} className="p-2 bg-slate-50 text-slate-500 rounded-full hover:bg-slate-200 transition-colors">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {NAV.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || (item.href !== "/pharmacy" && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      active
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                        : "text-slate-600 hover:bg-slate-50 hover:text-indigo-600"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon size={18} className={active ? "text-white" : "text-slate-400"} />
                      {item.label}
                      {item.href === "/pharmacy/orders" && pendingOrders > 0 && (
                        <span className="ml-2 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">{pendingOrders}</span>
                      )}
                    </div>
                    {active && <ChevronRight size={16} className="text-white/70" />}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
