import type { Metadata } from "next";
import { DoctorSeoHub } from "@/components/doctors/DoctorSeoLanding";
import { SITE_BASE } from "@/lib/doctor-seo";

export const revalidate = 3600;

const title = "বিশেষজ্ঞতা অনুযায়ী ডাক্তার | Doctors by Specialty in Bangladesh | Tshastho";
const description = "Tshastho-তে বিশেষজ্ঞতা অনুযায়ী ডাক্তার খুঁজুন — প্রোফাইল, ফি ও চেম্বার দেখে অনলাইনে অ্যাপয়েন্টমেন্ট বুক করুন। Find doctors across Bangladesh and book video or in-person appointments on Tshastho.";
const url = `${SITE_BASE}/doctors/specialty`;

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: url },
  robots: { index: true, follow: true },
  openGraph: { title, description, url, type: "website", siteName: "Tshastho", locale: "bn_BD", images: ["/og-image.png"] },
  twitter: { card: "summary_large_image", title, description, images: ["/og-image.png"] },
};

export default function Page() {
  return <DoctorSeoHub kind="specialty" />;
}
