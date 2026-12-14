import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";

const BASE = "https://tshastho.com";
const HOTLINE = process.env.NEXT_PUBLIC_HOTLINE || "01737326555";

const clean = (n: string) => n.replace(/^(prof\.?|dr\.?|professor)\s+/i, "").replace(/\s+/g, " ").trim();

async function getDoc(id: string) {
  try {
    return await prisma.doctor.findUnique({
      where: { id },
      select: {
        id: true, fullName: true, specialty: true, degrees: true, district: true,
        chamberAddress: true, photoUrl: true, hospitalAffiliation: true,
        user: { select: { name: true, avatarUrl: true, isActive: true } },
      },
    });
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const d = await getDoc(id);
  if (!d) return { title: "Doctor | Tshastho", robots: { index: false } };
  const name = "Dr. " + clean(d.user?.name || d.fullName || "Doctor");
  const where = d.district ? ` in ${d.district}` : "";
  const title = `${name} - ${d.specialty}${where} | Tshastho`;
  const description = `${name}${d.degrees ? " (" + d.degrees + ")" : ""}, ${d.specialty}${where}. View profile on Tshastho. Hotline: ${HOTLINE}`.slice(0, 300);
  const img = d.photoUrl || d.user?.avatarUrl || undefined;
  return {
    title,
    description,
    alternates: { canonical: `${BASE}/doctors/${d.id}` },
    robots: d.user && d.user.isActive === false ? { index: false } : { index: true, follow: true },
    openGraph: { title, description, url: `${BASE}/doctors/${d.id}`, type: "profile", siteName: "Tshastho", images: img ? [img] : undefined },
  };
}

export default async function DoctorLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await getDoc(id);
  const ld = d ? {
    "@context": "https://schema.org",
    "@type": "Physician",
    name: "Dr. " + clean(d.user?.name || d.fullName || "Doctor"),
    medicalSpecialty: d.specialty,
    url: `${BASE}/doctors/${d.id}`,
    image: d.photoUrl || d.user?.avatarUrl || undefined,
    telephone: HOTLINE,
    description: d.degrees || undefined,
    address: { "@type": "PostalAddress", streetAddress: d.chamberAddress || undefined, addressRegion: d.district || undefined, addressCountry: "BD" },
    isPartOf: { "@type": "Organization", name: "Tshastho", url: BASE, telephone: HOTLINE },
  } : null;
  return (
    <>
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />}
      {children}
    </>
  );
}
