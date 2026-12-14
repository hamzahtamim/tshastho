"use client";
import { QRCodeSVG } from "qrcode.react";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { ArrowLeft, Printer } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import RxReportsCard from "@/components/doctor/RxReportsCard";
import RxTestSendCard from "@/components/doctor/RxTestSendCard";

export default function LocalRxViewPage() {
  const { t: tr } = useLanguage();
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [rx, setRx] = useState<any>(null);
  const [doctor, setDoctor] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !params.id) return;
    Promise.all([
      fetch(`/api/doctor/local-prescriptions`, { credentials: "include" }).then(r => r.json()),
      fetch("/api/doctor/update-profile", { credentials: "include" }).then(r => r.json()).catch(() => ({})),
    ]).then(([rxRes, docRes]) => {
      const found = (rxRes.prescriptions || []).find((x: any) => x.id === params.id);
      setRx(found);
      if (docRes.doctor) setDoctor(docRes.doctor);
    }).finally(() => setLoading(false));
  }, [user, params.id]);

  if (loading) return <div className="p-6 text-center text-slate-500">{tr("px.b04ba49f", "Loading...")}</div>;
  if (!rx) return <div className="p-6 text-center text-slate-500">{tr("px.d71c5fb7", "Prescription not found")}</div>;

  const items = (rx.items as any[]) || [];
  const patient = rx.localPatient;

  return (
    <div className="min-h-screen bg-slate-100 pb-24">
      <div className="bg-white border-b border-slate-200 sticky top-0 z-20 px-4 py-3 print:hidden">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => router.back()} className="p-2 hover:bg-slate-100 rounded-lg">
              <ArrowLeft size={20} />
            </button>
            <h1 className="font-bold text-slate-800">{tr("px.c0b3a992", "Prescription")}</h1>
          </div>
          <button onClick={() => window.print()}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-medium">
            <Printer size={14} />{" "}{tr("px.5b221e9c", "Print")}
          </button>
        </div>
      </div>

      <div className="max-w-3xl mx-auto p-4">
        <div className="bg-white rounded-2xl shadow-sm p-6 print:shadow-none print:rounded-none">
          {/* Header */}
          <div className="border-b-2 border-blue-600 pb-4 mb-5">
            <div className="flex justify-between items-start">
              <div>
                <div className="text-2xl font-bold text-blue-600 mb-1">{tr("px.0050a65c", "Tshastho")}</div>
                <div className="text-xs text-slate-500">{tr("px.2b5795b0", "Connected Healthcare. Trusted Care.")}</div>
              </div>
              <div className="text-right">
                <div className="font-mono text-xs text-slate-500">{rx.prescriptionNo}</div>
                <div className="text-xs text-slate-500">{new Date(rx.visitDate).toLocaleDateString()}</div>
              </div>
            </div>
          </div>

          {/* Doctor Info */}
          <div className="mb-5 pb-4 border-b border-dashed border-slate-200">
            <div className="font-bold text-lg text-slate-800">{tr("px.ff9676a8", "Dr.")}{" "}{doctor?.userId ? "" : ""}{user?.name || tr("px.e2a84ab0", "Doctor")}</div>
            {doctor?.specialty && <div className="text-sm text-blue-600">{doctor.specialty}</div>}
            {doctor?.licenseNumber && (
              <div className="text-xs text-slate-500">{tr("px.47445c93", "BMDC Reg:")}{" "}{doctor.licenseNumber}</div>
            )}
            {doctor?.chamberAddress && (
              <div className="text-xs text-slate-500 mt-1">{doctor.chamberAddress}</div>
            )}
            {rx.chamber && (
              <div className="text-xs text-slate-500 mt-1">
                {tr("px.57b0a7d3", "Chamber:")}{" "}{rx.chamber.name}
              </div>
            )}
          </div>


          {/* Patient Info */}
          <div className="grid grid-cols-2 gap-3 mb-5 pb-4 border-b border-dashed border-slate-200 text-sm">
            <div>
              <div className="text-xs text-slate-500">{tr("px.ce790932", "Patient Name")}</div>
              <div className="font-medium">{patient?.name || "—"}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">{tr("px.ce5ab38c", "Age / Gender")}</div>
              <div className="font-medium">
                {patient?.age ? `${patient.age} yr` : "—"}
                {patient?.gender ? ` / ${patient.gender}` : ""}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">{tr("px.77064d52", "Phone")}</div>
              <div className="font-medium">{patient?.phone || "—"}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">{tr("px.aef94a22", "Blood Group")}</div>
              <div className="font-medium">{patient?.bloodGroup || "—"}</div>
            </div>
          </div>

          {rx.chiefComplaint && (
            <div className="mb-3">
              <div className="text-xs font-bold text-slate-600 uppercase mb-1">{tr("px.a0bc2969", "Chief Complaint")}</div>
              <p className="text-sm text-slate-700 whitespace-pre-wrap">{rx.chiefComplaint}</p>
            </div>
          )}

          {rx.examination && (
            <div className="mb-3">
              <div className="text-xs font-bold text-slate-600 uppercase mb-1">{tr("px.c26c7288", "Examination")}</div>
              <p className="text-sm text-slate-700 whitespace-pre-wrap">{rx.examination}</p>
            </div>
          )}

          {rx.diagnosis && (
            <div className="mb-3">
              <div className="text-xs font-bold text-slate-600 uppercase mb-1">{tr("px.3be0c08a", "Diagnosis")}</div>
              <p className="text-sm font-medium text-slate-800 whitespace-pre-wrap">{rx.diagnosis}</p>
            </div>
          )}

          {rx.investigations && (
            <div className="mb-4">
              <div className="text-xs font-bold text-slate-600 uppercase mb-1">{tr("px.dc715e36", "Investigations")}</div>
              <p className="text-sm text-slate-700 whitespace-pre-wrap">{rx.investigations}</p>
            </div>
          )}

          {/* Rx */}
          <div className="my-4">
            <div className="text-3xl font-serif text-blue-600 mb-2">℞</div>
            <div className="space-y-3">
              {items.map((item: any, idx: number) => (
                <div key={idx} className="pb-3 border-b border-dashed border-slate-200 last:border-0">
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex-1">
                      <div className="font-medium text-slate-800">
                        {idx + 1}. {item.medicineName} {item.strength && <span className="text-slate-600">— {item.strength}</span>}
                      </div>
                      <div className="text-sm text-slate-600 mt-0.5">
                        {[item.dosage, item.frequency, item.duration, item.beforeAfterMeal].filter(Boolean).join(" • ")}
                      </div>
                      {item.instructions && (
                        <div className="text-xs text-slate-500 italic mt-0.5">{item.instructions}</div>
                      )}
                    </div>
                    {item.quantity && (
                      <div className="text-xs text-slate-500 whitespace-nowrap">{tr("px.324ae9ca", "Qty:")}{" "}{item.quantity}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {rx.advice && (
            <div className="mb-4 bg-blue-50 p-3 rounded-lg">
              <div className="text-xs font-bold text-blue-700 uppercase mb-1">{tr("px.8295b736", "Advice")}</div>
              <p className="text-sm text-blue-800 whitespace-pre-wrap">{rx.advice}</p>
            </div>
          )}

          {rx.followUpDate && (
            <div className="mb-4 bg-amber-50 p-3 rounded-lg">
              <div className="text-xs font-bold text-amber-700 uppercase mb-1">{tr("px.a931af11", "Follow-up")}</div>
              <p className="text-sm text-amber-800">
                {new Date(rx.followUpDate).toLocaleDateString()}
                {rx.followUpNotes && ` — ${rx.followUpNotes}`}
              </p>
            </div>
          )}

          <div className="mt-8 pt-4 border-t border-slate-200 text-center">
            <div className="text-xs text-slate-500">
              {tr("px.2c8944cf", "Consultation Fee: ৳")}{" "}{Number(rx.fee).toFixed(2)}
            </div>
            <div className="flex justify-center my-3">
              <QRCodeSVG
                value={`https://tshastho.com/verify/rx/${rx.prescriptionNo}`}
                size={80}
                level="M"
              />
            </div>
            <div className="text-xs text-slate-400 mt-1">{tr("px.cc9b5b49", "Generated by Tshastho · tshastho.com")}</div>
          </div>
        </div>
      </div>

      <div className="print:hidden space-y-3">
<RxReportsCard rxId={rx.id} investigations={rx.investigations || ""} />
<RxTestSendCard rxId={rx.id} rxNo={(rx as any).prescriptionNo} patientName={(rx as any).localPatient?.name} patientPhone={(rx as any).localPatient?.phone} investigations={rx.investigations || ""} />
</div>

      <style jsx global>{`
        @media print {
          body { background: white; }
          .print\\:hidden { display: none !important; }
        }
      `}</style>
    </div>
  );
}
