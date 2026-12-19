"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAuth } from "@/hooks/useAuth";
import DoctorProfileDesktop from "@/components/doctors/DoctorProfileDesktop";
import DoctorProfileMobile from "@/components/doctors/DoctorProfileMobile";
import { Star, X } from "lucide-react";

export default function DoctorDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { t: tr, locale } = useLanguage();
  const bn = locale === "bn";
  const { user } = useAuth();
  const doctorId = params.id as string;

  useEffect(() => {
    if (doctorId) fetch(`/api/doctors/${doctorId}/view`, { method: 'POST' }).catch(() => {});
  }, [doctorId]);

  const [doctor, setDoctor] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [slots, setSlots] = useState<any[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<any>(null);
  const [booking, setBooking] = useState(false);
  const [bookingType, setBookingType] = useState<"ONLINE" | "OFFLINE">("OFFLINE");
  const [message, setMessage] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"WALLET" | "CASH">("WALLET");
  const [slotFilter, setSlotFilter] = useState<"ALL" | "ONLINE" | "IN_PERSON">("ALL");
  const [consultMode, setConsultMode] = useState<"ONLINE" | "IN_PERSON">("IN_PERSON");
  const [reviews, setReviews] = useState<any[]>([]);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [messaging, setMessaging] = useState(false);

  // Generate next 7 days
  const next7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return {
      date: d.toISOString().slice(0, 10),
      day: d.toLocaleDateString("en", { weekday: "short" }),
      dayNum: d.getDate(),
      isToday: i === 0,
    };
  });

  const fetchReviews = async () => {
    try {
      const res = await fetch(`/api/doctors/${doctorId}/reviews`);
      const data = await res.json();
      if (data.success) setReviews(data.reviews);
    } catch (err) { console.error(err); }
  };

  const loadDoctor = async () => {
    setLoading(true);
    const res = await fetch(`/api/doctors/${doctorId}`);
    const data = await res.json().catch(() => ({}));
    if (data.doctor) setDoctor(data.doctor);
    setLoading(false);
  };

  const slotsReq = useRef(0);
  const preSlot = useRef<{ time: string; sid: string } | null>(null);
  const loadSlots = async (date: string) => {
    const reqId = ++slotsReq.current;
    setSlotsLoading(true);
    setSelectedSlot(null);
    try {
      const res = await fetch(`/api/doctors/${doctorId}/slots?date=${date}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load slots");
      const data = await res.json();
      if (reqId !== slotsReq.current) return;
      const list = data.slots || [];
      setSlots(list);
      // arriving from a hospital page with a chosen time: select that slot
      const want = preSlot.current; preSlot.current = null;
      if (want) { const hit = list.find((x: any) => x.isAvailable && x.startTime === want.time && (!want.sid || String(x.scheduleId) === want.sid)); if (hit) setSelectedSlot(hit); }
    } catch (err) {
      console.error(err);
      setSlots([]);
    } finally {
      setSlotsLoading(false);
    }
  };

  useEffect(() => {
    if (doctorId) {
      loadDoctor();
      const today = new Date().toISOString().slice(0, 10);
      const qs = new URLSearchParams(window.location.search);
      const qd = qs.get("date") || "", qt = qs.get("time") || "";
      const okDate = /^\d{4}-\d{2}-\d{2}$/.test(qd) && qd >= today;
      if (okDate && /^\d{2}:\d{2}/.test(qt)) preSlot.current = { time: qt, sid: qs.get("sid") || "" };
      setSelectedDate(okDate ? qd : today);
      
      fetchReviews();
    }
  }, [doctorId]);

  // a doctor who only sees patients by video starts on Video, everyone else on In-Person
  useEffect(() => {
    if (doctor && doctor.inPersonAvailable === false && doctor.onlineAvailable !== false) { setConsultMode("ONLINE"); setSlotFilter("ONLINE"); setBookingType("ONLINE"); }
  }, [doctor?.id]); // eslint-disable-line

  useEffect(() => {
    if (selectedDate) loadSlots(selectedDate);
  }, [selectedDate]);

  
  
  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctor?.isBookable) return; // reviews only for KYC-verified bookable doctors
    if (!user) { router.push('/login'); return; }
    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/doctors/${doctorId}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ rating: reviewRating, comment: reviewComment })
      });
      const data = await res.json();
      if (res.ok) {
        setShowReviewModal(false);
        setReviewComment("");
        fetchReviews();
        loadDoctor();
      } else {
        alert(data.error || tr("dp.reviewFail", "Failed to submit review"));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleMessage = async () => {
    if (!user) {
      router.push(`/login?redirect=/doctors/${doctorId}`);
      return;
    }
    setMessaging(true);
    setMessage("");
    try {
      const res = await fetch('/api/chat/threads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include', // <--- CRUCIAL FIX
        body: JSON.stringify({ doctorId })
      });
      const data = await res.json();
      if (data.success && data.thread) {
        router.push(`/chat/${data.thread.id}`);
      } else {
        setMessage(tr("dp.chatFail", "Failed to start chat. Please try again."));
      }
    } catch (err) {
      setMessage(tr("dp.netErr", "Network error occurred."));
    } finally {
      setMessaging(false);
    }
  };

  const handleBook = async () => {
    if (!doctor?.isBookable) {
      setMessage(doctor?.isClaimedReal
        ? (bn
          ? "এই ডাক্তার প্রোফাইলটি দাবি (claim) করেছেন, কিন্তু KYC যাচাই এখনো অ্যাডমিন-অনুমোদিত হয়নি — তাই অনলাইন বুকিং বন্ধ আছে। KYC অনুমোদিত হলেই বুকিং চালু হবে।"
          : "This doctor has claimed the profile, but KYC verification has not been admin-approved yet — so online booking is closed. Booking will open once KYC is approved.")
        : (bn
          ? "এই প্রোফাইলটি এখনো ডাক্তার নিজে দাবি (claim) করেননি এবং KYC-যাচাইকৃত নয় — তাই অনলাইন বুকিং বন্ধ আছে। ডাক্তার প্রোফাইল দাবি করে KYC অনুমোদন পেলেই বুকিং চালু হবে।"
          : "This profile has not been claimed by the doctor yet and is not KYC-verified — so online booking is closed. Booking will open once the doctor claims the profile and gets KYC approval."));
      return;
    }
    if (!user) {
      router.push(`/login?redirect=/doctors/${doctorId}`);
      return;
    }
    if (!selectedSlot) {
      setMessage(tr("dp.selectSlot", "Please select a time slot"));
      return;
    }
    setBooking(true);
    setMessage("");

    try {
      const res = await fetch("/api/appointments/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          doctorId,
          date: selectedDate,
          time: selectedSlot.startTime,
          scheduleId: selectedSlot.scheduleId,
          slotType: selectedSlot.slotType === 'BOTH' ? bookingType : selectedSlot.slotType,
        paymentMethod: (selectedSlot.slotType === 'ONLINE' || (selectedSlot.slotType === 'BOTH' && bookingType === 'ONLINE')) ? 'WALLET' : paymentMethod,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setMessage("✅ " + (data.appointment?.serialNo ? (bn ? "সিরিয়াল #" : "Serial #") + data.appointment.serialNo + " (~" + data.appointment.time + ")" : tr("dp.booked", "Appointment requested! Check your dashboard.")));
        try {
          const q = new URLSearchParams(window.location.search);
          const hId = q.get("hospital");
          const bId = q.get("branch");
          if (hId && bId && data.appointment?.id) {
            const lr = await fetch(`/api/hospitals/${hId}/appointments/link`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              credentials: "include",
              body: JSON.stringify({ appointmentId: data.appointment.id, branchId: bId }),
            });
            const ld = await lr.json().catch(() => ({}));
            if (lr.ok && ld.tokenNo) setMessage((prev) => prev + (bn ? " 🏥 হাসপাতাল টোকেন #" : " 🏥 Hospital token #") + ld.tokenNo);
          }
        } catch {}
        setTimeout(() => router.push("/dashboard/appointments"), 2500);
      } else {
        setMessage(data.message || data.error || tr("dp.bookFail", "Booking failed"));
      }
    } catch (err) {
      console.error(err);
      setMessage(tr("dp.netErr2", "Network error. Please try again."));
    } finally {
      setBooking(false);
    }
  };

  const canReview = doctor?.isBookable === true;
  // Profile component-gulo ekhon doctor.isClaimedReal diye claimed-kintu-
  // KYC-unapproved vs unclaimed copy nijei BN/EN-e dekhay; age page theke
  // DOM-e BN copy bosano hoto, jeta EN mode-eo BN duplicate dekhaito.
  // Write Review button component-eo disabled (!onWriteReview); ekhane
  // belt-and-braces hishebe DOM-eo disable rakha holo.
  useEffect(() => {
    if (!doctor || canReview) return;
    const fix = () => {
      document.querySelectorAll("button, a").forEach((el) => {
        if (/write (a )?review|রিভিউ (লিখুন|দিন)/i.test(el.textContent || "")) {
          (el as HTMLButtonElement).disabled = true;
          el.setAttribute("aria-disabled", "true");
          el.setAttribute("title", bn ? "শুধু KYC-যাচাইকৃত ডাক্তারের ক্ষেত্রেই রিভিউ দেওয়া যাবে" : "Reviews are open only for KYC-verified doctors");
          (el as HTMLElement).style.opacity = "0.5";
          (el as HTMLElement).style.pointerEvents = "none";
        }
      });
    };
    fix();
    const obs = new MutationObserver(fix);
    obs.observe(document.body, { childList: true, subtree: true });
    const stop = setTimeout(() => obs.disconnect(), 8000);
    return () => { obs.disconnect(); clearTimeout(stop); };
  }, [canReview, doctor?.isClaimedReal, bn]);


  if (loading) return <div className="p-6 text-center text-slate-500">{tr("dp.loading", "Loading...")}</div>;
  if (!doctor) return <div className="p-6 text-center text-slate-500">{tr("dp.notfound", "Doctor not found")}</div>;

  // Honest rating: no real reviews -> no numeric rating to show.
  const avgRating = Number(doctor.totalReviews || 0) > 0 ? Number(doctor.averageRating || 0).toFixed(1) : "";
  // Only claimed + KYC-approved (bookable) doctors take new reviews;
  // unclaimed listings and claimed-but-KYC-unapproved profiles do not
  // (server also rejects).
  const openReview = canReview ? () => setShowReviewModal(true) : undefined;

  return (
    <>
    {!doctor.isBookable && (
      <div role="status" className="mx-auto mt-4 w-full max-w-6xl px-4">
        <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
          {doctor.isClaimedReal
            ? (bn
              ? "এই প্রোফাইলটি ডাক্তার নিজে দাবি (claim) করেছেন, কিন্তু KYC যাচাই এখনো অ্যাডমিন-অনুমোদিত হয়নি — তাই অনলাইন অ্যাপয়েন্টমেন্ট বুকিং, ভিজিট ফি ও নতুন রিভিউ বন্ধ আছে। KYC অনুমোদিত হলেই বুকিং চালু হবে; প্রোফাইলটি এখন শুধু তথ্যের জন্য দেখানো হচ্ছে।"
              : "This profile has been claimed by the doctor, but KYC verification has not been admin-approved yet — so online appointment booking, visit fees and new reviews are closed. Booking will open once KYC is approved; this profile is currently shown for information only.")
            : (bn
              ? "এই প্রোফাইলটি এখনো ডাক্তার নিজে দাবি (claim) করেননি এবং KYC-যাচাইকৃত নয় — তাই অনলাইন অ্যাপয়েন্টমেন্ট বুকিং, ভিজিট ফি ও নতুন রিভিউ বন্ধ আছে। ডাক্তার প্রোফাইল দাবি করে KYC অনুমোদন পেলেই বুকিং চালু হবে; প্রোফাইলটি এখন শুধু তথ্যের জন্য দেখানো হচ্ছে।"
              : "This profile has not been claimed by the doctor yet and is not KYC-verified — so online appointment booking, visit fees and new reviews are closed. Booking will open once the doctor claims the profile and gets KYC approval; this profile is currently shown for information only.")}
          {" "}{bn ? <>জরুরি অবস্থায় <a href="tel:999" className="font-bold text-red-600">999</a>-এ কল করুন।</> : <>In an emergency, call <a href="tel:999" className="font-bold text-red-600">999</a>.</>}
        </p>
      </div>
    )}
    <div className="hidden min-[960px]:block">
      <DoctorProfileDesktop doctor={doctor} avgRating={avgRating} reviews={reviews} next7Days={next7Days} selectedDate={selectedDate} setSelectedDate={setSelectedDate}
        slots={slots} slotsLoading={slotsLoading} selectedSlot={selectedSlot} setSelectedSlot={setSelectedSlot} setSlotFilter={setSlotFilter}
        consultMode={consultMode} setConsultMode={setConsultMode} bookingType={bookingType} setBookingType={setBookingType}
        paymentMethod={paymentMethod} setPaymentMethod={setPaymentMethod} booking={booking} handleBook={handleBook} message={message}
        onWriteReview={openReview as any} handleMessage={handleMessage} messaging={messaging} />
    </div>
    <div className="min-[960px]:hidden">
      <ScrollToHash />
      <DoctorProfileMobile doctor={doctor} avgRating={avgRating} reviews={reviews} next7Days={next7Days} selectedDate={selectedDate} setSelectedDate={setSelectedDate}
        slots={slots} slotsLoading={slotsLoading} selectedSlot={selectedSlot} setSelectedSlot={setSelectedSlot} setSlotFilter={setSlotFilter}
        consultMode={consultMode} setConsultMode={setConsultMode} bookingType={bookingType} setBookingType={setBookingType}
        paymentMethod={paymentMethod} setPaymentMethod={setPaymentMethod} booking={booking} handleBook={handleBook} message={message}
        onWriteReview={openReview as any} handleMessage={handleMessage} messaging={messaging} />
    </div>
      {/* Review Modal */}
      {showReviewModal && canReview && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl relative">
            <button onClick={() => setShowReviewModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600">
              <X size={20} />
            </button>
            <h3 className="text-xl font-bold text-slate-800 mb-4">{bn ? `${doctor.displayName || doctor.user?.name}-কে রেটিং দিন` : `Rate ${doctor.displayName || doctor.user?.name}`}</h3>
            
            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">{tr("dp.yourRating", "Your Rating")}</label>
                <div className="flex gap-2">
                  {[1,2,3,4,5].map(star => (
                    <button type="button" key={star} onClick={() => setReviewRating(star)} className="focus:outline-none">
                      <Star size={32} className={star <= reviewRating ? "fill-amber-400 text-amber-400" : "text-slate-300"} />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{tr("dp.commentOpt", "Comment (Optional)")}</label>
                <textarea rows={3} value={reviewComment} onChange={(e) => setReviewComment(e.target.value)}
                  className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm" 
                  placeholder={tr("dp.shareExp", "Share your experience...")} />
              </div>
              <button type="submit" disabled={submittingReview} className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50">
                {submittingReview ? (bn ? "জমা হচ্ছে..." : "Submitting...") : (bn ? "রিভিউ জমা দিন" : "Submit Review")}
              </button>
            </form>
          </div>
        </div>
      )}

    </>
  );
}

function ScrollToHash() {
  useEffect(() => {
    const h = window.location.hash;
    if (!h) return;
    // the page has a phone layout and a desktop layout with the same ids: scroll to the one that is showing
    const el = Array.from(document.querySelectorAll(h)).find((x) => (x as HTMLElement).offsetParent !== null) || document.querySelector(h);
    if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
  }, []);
  return null;
}
