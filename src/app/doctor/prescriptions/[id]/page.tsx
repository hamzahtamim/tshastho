"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Printer, Calendar, MapPin, Phone, User, Pill, FileText } from "lucide-react";
import Image from "next/image";
import { useLanguage } from "@/i18n/LanguageProvider";
import { QRCodeSVG } from "qrcode.react";

const MEAL_BN: Record<string,string> = { "30m Before": "খাওয়ার ৩০ মিনিট আগে", "1h Before": "খাওয়ার ১ ঘণ্টা আগে", "After meal": "খাওয়ার পরে", "Empty stomach": "খালি পেটে", "Bedtime": "রাতে ঘুমানোর আগে", "Not applicable": "" };
const freqBn = (f?: string) => { const m = (f || "").match(/^([\d.]+)\+([\d.]+)\+([\d.]+)$/); if (!m) return ""; const parts = [["সকালে", m[1]], ["দুপুরে", m[2]], ["রাতে", m[3]]].filter(([, n]) => Number(n) > 0).map(([t, n]) => `${t} ${n}টি`); return parts.length ? parts.join(", ") : ""; };

export default function DoctorPrescriptionViewPage() {
  const { t: tr } = useLanguage();
  const params = useParams();
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params?.id) return;

    const fetchPrescription = async () => {
      try {
        const res = await fetch(`/api/prescriptions/${params.id}`, { credentials: "include" });
        const d = await res.json();
        setData(d);
      } catch (error) {
        console.error("Failed to fetch prescription", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPrescription();
  }, [params.id]);

  const items: any[] = useMemo(() => data?.prescription?.items || [], [data]);

  useEffect(() => {
    if (data?.prescription && typeof window !== "undefined" && new URLSearchParams(window.location.search).get("print") === "true") {
      const t = setTimeout(() => window.print(), 600);
      return () => clearTimeout(t);
    }
  }, [data]);

  if (loading) return (
    <div className="min-h-screen bg-slate-100 p-4">
      <div className="max-w-[210mm] mx-auto space-y-4 pt-4">
        <div className="h-14 rounded-3xl bg-gradient-to-r from-blue-200 to-teal-100 animate-pulse" />
        <div className="bg-white rounded-3xl shadow-lg p-8 space-y-4 animate-pulse">
          <div className="h-6 bg-slate-200 rounded-full w-1/3" />
          <div className="h-4 bg-slate-100 rounded-full w-1/2" />
          <div className="h-24 bg-slate-100 rounded-2xl w-full" />
          {[1, 2, 3].map((i) => (<div key={i} className="h-10 bg-slate-100 rounded-xl w-full" />))}
        </div>
      </div>
    </div>
  );
  if (!data?.prescription) return (
    <div className="min-h-screen bg-slate-100 p-4">
      <div className="max-w-md mx-auto bg-white rounded-3xl border border-slate-100 shadow-sm p-10 text-center mt-10">
        <FileText size={44} className="mx-auto text-slate-300 mb-3" />
        <p className="font-bold text-slate-700">{tr("px.475c8486", "Not found")}</p>
        <button onClick={() => router.back()} className="mt-4 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-teal-500 text-white text-sm font-bold shadow flex items-center gap-2 mx-auto"><ArrowLeft size={15} /> Back</button>
      </div>
    </div>
  );

  const p = data.prescription;
  const doc = p.doctor;

  let ageDisplay = "";
  if (p.patient?.patientProfile?.dateOfBirth) {
    const age = Math.floor((new Date().getTime() - new Date(p.patient.patientProfile.dateOfBirth).getTime()) / 31536000000);
    ageDisplay = `${age} yrs`;
  } else if (p.patient?.age) {
    ageDisplay = `${p.patient.age} yrs`; // Fallback if age is stored directly
  }
  
  const genderDisplay = p.patient?.patientProfile?.gender || "N/A";
  const finalAgeGender = ageDisplay ? `${ageDisplay} / ${genderDisplay}` : genderDisplay;

  return (
    <div className="min-h-screen bg-slate-100 pb-24 print:bg-white print:pb-0">
      
      <style jsx global>{`
        @media print {
          @page { 
            size: A4; 
            margin: 15mm; 
          }
          body {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
            background-color: white;
          }
          nav, header, [data-app-navbar], .app-navbar { 
            display: none !important; 
          }
          thead { 
            display: table-header-group; 
          }
          tr { 
            break-inside: avoid;
            page-break-inside: avoid;
          }
        }
      `}</style>

      {/* App Navbar (Hidden on Print) */}
      <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-teal-500 text-white sticky top-0 z-20 px-4 py-3 shadow-lg print:hidden">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => router.back()} className="p-2 bg-white/15 hover:bg-white/25 rounded-xl shrink-0">
              <ArrowLeft size={20} />
            </button>
            <div className="min-w-0">
              <h1 className="font-extrabold leading-tight">{tr("px.c0b3a992", "Prescription")}</h1>
              <p className="text-[11px] text-blue-100 truncate">{p.patient?.name || ""}{p.prescriptionNo ? " · " + p.prescriptionNo : ""}</p>
            </div>
          </div>
          <button onClick={() => window.print()} className="flex items-center gap-2 bg-white text-blue-700 px-4 py-2 rounded-xl text-sm font-extrabold shadow shrink-0">
            <Printer size={16} />{" "}{tr("px.42fc8dc5", "Print / PDF")}
          </button>
        </div>
      </div>

      {/* Prescription Paper Wrapper */}
      <div className="max-w-[210mm] mx-auto p-4 mt-6 print:p-0 print:mt-0">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4 print:hidden">
          {[
            [tr("px.30d7ecd3", "Medicine & Strength"), items.length],
            [tr("px.eb9a4bc1", "Date"), new Date(p.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })],
            [tr("px.71c88cfc", "Follow-up Date"), p.followUpDate ? new Date(p.followUpDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : "—"],
            [tr("px.fc4db15b", "Prescription No:"), p.prescriptionNo || "—"],
          ].map(([l, v]: any) => (
            <div key={l} className="bg-white rounded-3xl border border-slate-100 shadow-sm px-4 py-3 min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate flex items-center gap-1"><Pill size={11} className="text-blue-500 shrink-0" /> {l}</div>
              <div className="text-sm font-extrabold text-slate-800 truncate mt-0.5">{v}</div>
            </div>
          ))}
        </div>
        
        <table className="w-full border-collapse">
          
          {/* PRINT ONLY HEADER (Repeats automatically) */}
          <thead className="hidden print:table-header-group">
            <tr>
              <td>
                <div className="pb-4 mb-4 border-b-2 border-blue-600 flex justify-between items-start">
                  <div className="w-1/2">
                    <Image src="/logo.png" alt={tr("px.83fce832", "Logo")} width={140} height={40} className="mb-1 object-contain" />
                    <div className="text-[10px] text-slate-500">{tr("px.2b5795b0", "Connected Healthcare. Trusted Care.")}</div>
                  </div>
                  <div className="text-right w-1/2">
                    <div className="font-bold text-slate-800 text-lg">{doc.name}</div>
                    {doc.qualifications && (
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {Array.isArray(doc.qualifications) ? doc.qualifications.map((q: any) => q.degree).join(", ") : doc.qualifications}
                      </div>
                    )}
                    {doc.specialty && <div className="text-xs text-blue-600 font-semibold">{doc.specialty}</div>}
                    {doc.licenseNumber && <div className="text-[10px] text-slate-600 mt-0.5 font-medium">{tr("px.47445c93", "BMDC Reg:")}{" "}{doc.licenseNumber}</div>}
                    <div className="mt-1 text-[10px] text-slate-600 flex flex-col items-end">
                      {doc.chamberAddress && <div className="flex items-center gap-1"><MapPin size={10} /> {doc.chamberAddress}</div>}
                      {doc.bookingPhone && <div className="flex items-center gap-1"><Phone size={10} /> {doc.bookingPhone}</div>}
                    </div>
                  </div>
                </div>
              </td>
            </tr>
          </thead>

          {/* MAIN CONTENT */}
          <tbody>
            <tr>
              <td>
                <div className="bg-white rounded-xl shadow-lg p-8 md:p-12 print:p-0 print:shadow-none print:rounded-none relative" id="prescription-print">
                  
                  {/* Watermark */}
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-[0.03] print:opacity-[0.05] z-0">
                    <Image src="/logo.png" alt={tr("px.d67f8b55", "Watermark")} width={600} height={200} className="-rotate-45 select-none object-contain grayscale" />
                  </div>

                  <div className="relative z-10">
                    
                    {/* SCREEN ONLY HEADER (Hidden on Print) */}
                    <div className="print:hidden border-b-2 border-blue-600 pb-6 mb-6 flex justify-between items-start">
                      <div className="w-1/2">
                        <Image src="/logo.png" alt={tr("px.83fce832", "Logo")} width={180} height={50} className="mb-2 object-contain" priority />
                        <div className="text-xs text-slate-500 font-medium">{tr("px.2b5795b0", "Connected Healthcare. Trusted Care.")}</div>
                      </div>
                      <div className="text-right w-1/2">
                        <div className="font-bold text-slate-800 text-xl">{doc.name}</div>
                        {doc.qualifications && (
                          <div className="text-xs text-slate-500 mt-0.5">
                            {Array.isArray(doc.qualifications) ? doc.qualifications.map((q: any) => q.degree).join(", ") : doc.qualifications}
                          </div>
                        )}
                        {doc.specialty && <div className="text-sm text-blue-600 font-semibold">{doc.specialty}</div>}
                        {doc.licenseNumber && <div className="text-xs text-slate-600 mt-1 font-medium">{tr("px.47445c93", "BMDC Reg:")}{" "}{doc.licenseNumber}</div>}
                        <div className="mt-2 text-xs text-slate-600 flex flex-col items-end gap-1">
                          {doc.chamberAddress && <div className="flex items-center gap-1"><MapPin size={12} /> {doc.chamberAddress}</div>}
                          {doc.bookingPhone && <div className="flex items-center gap-1"><Phone size={12} /> {doc.bookingPhone}</div>}
                        </div>
                      </div>
                    </div>

                    {/* Patient Info Bar */}
                    <div className="bg-gradient-to-r from-blue-50 to-teal-50 border border-blue-100 rounded-2xl p-4 mb-8 flex flex-wrap gap-x-10 gap-y-4 items-center avoid-break">
                      <div>
                        <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">{tr("px.ce790932", "Patient Name")}</div>
                        <div className="font-bold text-slate-800">{p.patient?.name || "N/A"}</div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">{tr("px.80c14864", "Patient ID / Phone")}</div>
                        <div className="font-medium text-slate-700 text-xs mt-0.5">{p.patient?.phone || p.patient?.id?.slice(0, 8)}</div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">{tr("px.ce5ab38c", "Age / Gender")}</div>
                        <div className="font-medium text-slate-700 uppercase">{finalAgeGender}</div>
                      </div>
                      {p.patient?.patientProfile?.bloodGroup && (
                        <div>
                          <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">{tr("px.aef94a22", "Blood Group")}</div>
                          <div className="font-medium text-red-600">{p.patient.patientProfile.bloodGroup}</div>
                        </div>
                      )}
                      <div className="ml-auto text-right">
                        <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">{tr("px.eb9a4bc1", "Date")}</div>
                        <div className="font-medium text-slate-700">{new Date(p.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
                      </div>
                    </div>

                    {/* Clinical Notes */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10 avoid-break">
                      <div className="space-y-4">
                        {p.chiefComplaint && (
                          <div>
                            <div className="text-xs font-bold text-blue-800 uppercase tracking-widest mb-1">{tr("px.a0bc2969", "Chief Complaint")}</div>
                            <p className="text-sm text-slate-700 whitespace-pre-wrap">{p.chiefComplaint}</p>
                          </div>
                        )}
                        {p.examination && (
                          <div>
                            <div className="text-xs font-bold text-blue-800 uppercase tracking-widest mb-1">{tr("px.c26c7288", "Examination")}</div>
                            <p className="text-sm text-slate-700 whitespace-pre-wrap">{p.examination}</p>
                          </div>
                        )}
                      </div>
                      <div className="space-y-4">
                        {p.diagnosis && (
                          <div>
                            <div className="text-xs font-bold text-blue-800 uppercase tracking-widest mb-1">{tr("px.3be0c08a", "Diagnosis")}</div>
                            <p className="text-sm font-semibold text-slate-800 whitespace-pre-wrap">{p.diagnosis}</p>
                          </div>
                        )}
                        {p.investigations && (
                          <div>
                            <div className="text-xs font-bold text-blue-800 uppercase tracking-widest mb-1">{tr("px.dc715e36", "Investigations")}</div>
                            <p className="text-sm text-slate-700 whitespace-pre-wrap">{p.investigations}</p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Rx Symbol */}
                    <div className="text-4xl font-serif text-blue-700 font-bold mb-4">R</div>

                    {/* Medication Table */}
                    <div className="mb-10 border border-slate-200 rounded-lg overflow-hidden">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-blue-700 text-white text-xs uppercase font-bold">
                          <tr>
                            <th className="px-4 py-3 w-10 text-center">#</th>
                            <th className="px-4 py-3">{tr("px.30d7ecd3", "Medicine & Strength")}</th>
                            <th className="px-4 py-3">{tr("px.fbd71ca4", "Dosage")}</th>
                            <th className="px-4 py-3">{tr("px.89836a87", "Frequency")}</th>
                            <th className="px-4 py-3">{tr("px.07065388", "Duration / Qty")}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {items.length === 0 && (
                            <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400 text-sm">No medicines</td></tr>
                          )}
                          {items.map((item: any, idx: number) => (
                            <tr key={item.id} className="break-inside-avoid hover:bg-slate-50/50 transition-colors">
                              <td className="px-4 py-3 text-center font-bold text-slate-400">{idx + 1}</td>
                              <td className="px-4 py-3">
                                <div className="font-bold text-slate-800">{item.medicineName}</div>
                                {item.strength && <div className="text-xs text-slate-500">{item.strength}</div>}
                                {(() => { const meta = (p.metadata?.itemsMeta || [])[idx]; return meta && (meta.generic || meta.company) ? <div className="text-[11px] text-slate-400">{[meta.generic, meta.company].filter(Boolean).join(" · ")}</div> : null; })()}
                                <div className="flex gap-2 mt-1">
                                  {item.beforeAfterMeal && <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">{MEAL_BN[item.beforeAfterMeal] || item.beforeAfterMeal}</span>}
                                  {item.route && <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">{item.route}</span>}
                                </div>
                              </td>
                              <td className="px-4 py-3 text-slate-700">{item.dosage || "-"}</td>
                              <td className="px-4 py-3 text-slate-700"><div className="font-semibold">{item.frequency || "-"}</div>{freqBn(item.frequency) && <div className="text-xs text-slate-500">{freqBn(item.frequency)}</div>}{item.instructions && <div className="text-xs text-slate-500 mt-1">{item.instructions}</div>}</td>
                              <td className="px-4 py-3 text-slate-700">
                                <div>{item.duration || "-"}</div>
                                {item.quantity && <div className="text-xs text-slate-500 font-medium">{tr("px.324ae9ca", "Qty:")}{" "}{item.quantity}</div>}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Advice & Follow-up */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12 avoid-break">
                      {p.advice && (
                        <div className="bg-blue-50/50 border border-blue-100 rounded-2xl p-4">
                          <div className="text-xs font-bold text-blue-800 uppercase tracking-widest mb-1">{tr("px.8295b736", "Advice")}</div>
                          <p className="text-sm text-slate-700 whitespace-pre-wrap">{p.advice}</p>
                        </div>
                      )}
                      {p.followUpDate && (
                        <div className="bg-amber-50/50 border border-amber-100 rounded-2xl p-4">
                          <div className="text-xs font-bold text-amber-800 uppercase tracking-widest mb-1 flex items-center gap-1">
                            <Calendar size={12} />{" "}{tr("px.71c88cfc", "Follow-up Date")}
                          </div>
                          <p className="text-sm font-semibold text-slate-800">{new Date(p.followUpDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}</p>
                          {p.followUpNotes && <p className="text-xs text-slate-600 mt-1 whitespace-pre-wrap">{p.followUpNotes}</p>}
                        </div>
                      )}
                    </div>

                    {/* Footer: Signature & QR Code */}
                    <div className="flex justify-between items-end border-t border-slate-200 pt-8 mt-12 avoid-break">
                      <div className="flex items-end gap-6">
                        <div className="text-center">
                          <QRCodeSVG value={`https://tshastho.com/verify/rx/${p.prescriptionNo}`} size={72} />
                          <div className="text-[9px] text-slate-400 mt-1 uppercase tracking-wider">{tr("px.71ea7d28", "Scan to Verify")}</div>
                        </div>
                        <div className="text-xs text-slate-400 space-y-1 mb-2">
                          <p>{tr("px.fc4db15b", "Prescription No:")}{" "}<span className="font-mono text-slate-600 font-semibold">{p.prescriptionNo}</span></p>
                          <p>{tr("px.c181d1ed", "Generated on:")}{" "}{new Date(p.createdAt).toLocaleString('en-GB')}</p>
                          <p className="text-[10px] mt-2 text-slate-400">{tr("px.6661158c", "This is a digitally generated prescription.")}</p>
                        </div>
                      </div>
                      <div className="text-center w-48">
                        {doc.signatureUrl ? (
                          <div className="h-16 flex items-end justify-center mb-1">
                            <img src={doc.signatureUrl} alt={tr("px.2f32be1d", "Signature")} className="max-h-full object-contain" />
                          </div>
                        ) : (
                          <div className="h-16 w-full mb-1"></div>
                        )}
                        <div className="border-t border-slate-400 w-full mb-1"></div>
                        <div className="text-xs font-bold text-slate-800 tracking-wider">{doc.name}</div>
                        <div className="text-[10px] text-slate-500">{tr("px.f9cdcbbf", "Doctor's Signature")}</div>
                      </div>
                    </div>

                  </div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

      </div>
    </div>
  );
}
