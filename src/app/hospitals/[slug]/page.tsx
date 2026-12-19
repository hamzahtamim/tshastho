import { notFound } from 'next/navigation';
import { getPublicHospital, getHospitalDoctors } from '@/lib/hospital-public';
import { getHospitalExtras } from '@/lib/hospital-view';
import HospitalDetail, { type HospitalDetailData } from '@/components/hospitals/HospitalDetail';

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params) {
  const { slug } = await params;
  const h = await getPublicHospital(slug);
  if (!h) return { title: 'Hospital | Tshastho' };
  return { title: `${h.name} | Tshastho`, description: (h.about || `${h.name} — departments, doctors and appointments on Tshastho.`).slice(0, 160) };
}

export default async function HospitalDetailPage({ params }: Params) {
  const { slug } = await params;
  const h = await getPublicHospital(slug);
  if (!h) notFound();
  const [rows, x] = await Promise.all([getHospitalDoctors(h.id), getHospitalExtras(h.id)]);

  const data: HospitalDetailData = {
    id: h.id,
    slug: h.slug,
    name: h.name,
    nameBn: h.nameBn,
    logo: h.logo,
    cover: h.coverImage,
    about: h.about,
    type: h.type,
    website: h.website,
    phone: h.phone,
    email: null,
    verified: !!h.verifiedAt,
    isListing: h.isListing,
    branches: h.branches.map((b) => ({
      id: b.id,
      name: b.name,
      address: b.address,
      area: b.area,
      city: b.city,
      district: b.district,
      latitude: b.latitude == null ? null : Number(b.latitude),
      longitude: b.longitude == null ? null : Number(b.longitude),
      phone: b.phone,
      emergencyPhone: b.emergencyPhone,
      is24x7: b.is24x7,
      hasEmergency: b.hasEmergency,
      bedCount: b.bedCount,
      openTime: b.openTime,
      closeTime: b.closeTime,
      departments: b.departments.map((d) => ({ id: d.id, name: d.name })),
      services: b.services.map((s) => ({ id: s.id, category: String(s.category), name: s.name })),
    })),
    doctors: rows.map((r) => ({
      id: r.id,
      doctorId: r.doctor.id,
      name: r.doctor.user?.name ?? 'Doctor',
      avatar: r.doctor.user?.avatarUrl ?? null,
      designation: r.designation,
      department: r.department,
      specialty: r.doctor.specialty,
      experience: r.doctor.experience || 0,
      fee: Number(r.doctor.consultationFee) || 0,
      rating: Number(r.doctor.averageRating) || 0,
      reviews: r.doctor.totalReviews || 0,
      branchName: r.branch.name,
    })),
    gallery: x.gallery,
    rating: x.rating,
    reviews: x.reviews,
    views: x.views,
    established: x.established,
    tourVideoUrl: x.tourVideoUrl,
    faqs: x.faqs,
    dist: x.dist,
    latest: x.latest,
  };

  return <HospitalDetail data={data} />;
}
