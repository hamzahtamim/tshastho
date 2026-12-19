import { NextResponse } from "next/server";
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth/user';
import { isBookableDoctor, profileStrength } from '@/lib/doctor-seo';

export const dynamic = 'force-dynamic';

// 1. GET: Load the Doctor's Profile
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const doctor = await prisma.doctor.findUnique({
      where: { userId: user.id },
      include: {
        user: { select: { name: true, email: true, phone: true, avatarUrl: true } },
        _count: { select: { qualifications: true, experiences: true, specialties: true } },
        documents: {
          orderBy: { createdAt: 'desc' },
          select: { type: true, status: true, rejectionReason: true, notes: true },
        },
      }
    });

    if (!doctor) return NextResponse.json({ error: "Doctor not found" }, { status: 404 });

    const rejectedDoc = (doctor as any).documents?.find((d: any) => d.status === 'REJECTED');
    const strength = profileStrength(doctor, {
      qualifications: (doctor as any)._count?.qualifications || 0,
      experiences: (doctor as any)._count?.experiences || 0,
      specialties: (doctor as any)._count?.specialties || 0,
      documents: (doctor as any).documents || [],
    });
    return NextResponse.json({
      doctor: {
        ...doctor,
        isBookable: isBookableDoctor(doctor),
        // Admin note shown in the panel warning banner (rejection reason).
        adminNote: rejectedDoc?.rejectionReason || rejectedDoc?.notes || null,
        profileStrength: strength.percent,
        profileMissing: strength.missing,
      },
      kyc: {
        status: (doctor as any).verificationStatus || 'PENDING',
        bookable: isBookableDoctor(doctor),
        adminNote: rejectedDoc?.rejectionReason || rejectedDoc?.notes || null,
      },
    });
  } catch (error) {
    console.error("[GET_PROFILE]", error);
    return NextResponse.json({ error: "Failed to fetch profile" }, { status: 500 });
  }
}

// 2. POST: Save Profile & Avatar Updates
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const data = await req.json();
    const { avatarUrl, signatureUrl, ...doctorData } = data; // Separate avatar from doctor fields

    // Update User Table (Avatar & Phone)
    const userUpdateData: any = {};
    if (avatarUrl) userUpdateData.avatarUrl = avatarUrl;
    if (doctorData.bookingPhone) userUpdateData.phone = doctorData.bookingPhone;
    
    if (Object.keys(userUpdateData).length > 0) {
      await prisma.user.update({
        where: { id: user.id },
        data: userUpdateData
      });
    }

    // Fee single source (lib/doctor/fee.ts): offlineFee-i headline fee.
    // offlineFee dile consultationFee automatic shetai — list-e ৳500 ar
    // booking-e ৳700 emon alada man ar hobe na. Shudhu consultationFee
    // pathale (purono client) shetai offline+headline dutoi.
    // Faka string pathale online/offline fee clear hoy (age clear hotoi na).
    const feeVal = (v: any) => {
      if (v === undefined) return undefined;
      if (v === null || v === '') return null;
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 ? n : undefined;
    };
    let onlineFee = feeVal(doctorData.onlineFee);
    let offlineFee = feeVal(doctorData.offlineFee);
    const headline = feeVal(doctorData.consultationFee);
    if ((offlineFee === undefined || offlineFee === null) && headline) offlineFee = headline;
    const consultationFee = offlineFee && offlineFee > 0 ? offlineFee : (headline || undefined);
    const gender = ['MALE', 'FEMALE', 'OTHER'].includes(doctorData.gender) ? doctorData.gender : undefined;

    // KYC consistency: verificationStatus/claimStatus/ratings are NEVER
    // taken from the client (explicit field list below). Changing the
    // BMDC license number after approval invalidates that approval —
    // the doctor goes back UNDER_REVIEW (not bookable) until admin
    // re-checks. Same for a first license added after rejection.
    const current = await prisma.doctor.findUnique({
      where: { userId: user.id },
      select: { licenseNumber: true, verificationStatus: true },
    });
    const newLicense = doctorData.licenseNumber ? String(doctorData.licenseNumber).trim() : undefined;
    const licenseChanged = !!newLicense && !!current && newLicense !== current.licenseNumber;
    const kycDowngrade =
      licenseChanged && (current!.verificationStatus === 'VERIFIED' || current!.verificationStatus === 'REJECTED');

    // Update Doctor Table (Other fields)
    const updatedDoctor = await prisma.doctor.update({
      where: { userId: user.id },
      data: {
        specialty: doctorData.specialty || undefined,
        licenseNumber: newLicense || undefined,
        degrees: doctorData.degrees !== undefined ? (String(doctorData.degrees).trim() || null) : undefined,
        district: doctorData.district !== undefined ? (String(doctorData.district).trim() || null) : undefined,
        photoUrl: doctorData.photoUrl !== undefined ? (doctorData.photoUrl || null) : undefined,
        ...(kycDowngrade ? { verificationStatus: 'UNDER_REVIEW' as any } : {}),
        onlineFee,
        offlineFee,
        videoIntroUrl: doctorData.videoIntroUrl || undefined,
        emergencyAvailable: doctorData.emergencyAvailable ?? undefined,
        services: doctorData.services || undefined,
        insurances: doctorData.insurances || undefined,
        experience: Number.isFinite(Number(doctorData.experience)) && Number(doctorData.experience) >= 0 && doctorData.experience !== '' && doctorData.experience != null ? Math.round(Number(doctorData.experience)) : undefined,
        consultationFee,
        chamberAddress: doctorData.chamberAddress || undefined,
        bio: doctorData.bio || undefined,
        signatureUrl: signatureUrl || undefined,
        gender,
        languages: doctorData.languages || undefined,
        hospitalAffiliation: doctorData.hospitalAffiliation || undefined,
        subSpecialties: doctorData.subSpecialties || undefined,
        onlineAvailable: doctorData.onlineAvailable ?? undefined,
        inPersonAvailable: doctorData.inPersonAvailable ?? undefined,
      },
      include: { user: { select: { id: true, name: true, email: true, phone: true, avatarUrl: true } } }
    });

    return NextResponse.json({
      success: true,
      doctor: { ...updatedDoctor, isBookable: isBookableDoctor(updatedDoctor) },
      ...(kycDowngrade
        ? { kyc: { status: 'UNDER_REVIEW', bookable: false, message: 'License number bodleche — KYC abar review-e geche. Admin approve na kora porjonto online booking bondho thakbe.' } }
        : {}),
    });
  } catch (error) {
    console.error("[UPDATE_PROFILE]", error);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
