import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { z } from 'zod';
import { getDoctorContext } from '@/lib/auth/doctor-context';

async function getDoctor(user: any) {
  return await getDoctorContext(user);
}

const schema = z.object({
  type: z.enum(['LICENSE', 'DEGREE', 'CERTIFICATE', 'NID', 'PHOTO', 'OTHER']),
  title: z.string().optional(),
  fileUrl: z.string().url(),
});

export async function GET() {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN', 'DOCTOR_STAFF']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const doctor = await getDoctor(user);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);

  const documents = await prisma.doctorDocument.findMany({
    where: { doctorId: doctor.id },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({
    success: true,
    documents,
    kyc: {
      status: (doctor as any).verificationStatus || 'PENDING',
      // Admin's note/reason on the latest rejected document, shown in panel.
      adminNote:
        documents.find((d: any) => d.status === 'REJECTED')?.rejectionReason ||
        documents.find((d: any) => d.status === 'REJECTED')?.notes ||
        null,
    },
  });
}

export async function POST(req: Request) {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN', 'DOCTOR_STAFF']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const doctor = await getDoctor(user);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);

  try {
    const body = await req.json();
    const data = schema.parse(body);

    const prevStatus = String((doctor as any).verificationStatus || 'PENDING');
    const doc = await prisma.doctorDocument.create({
      data: {
        doctorId: doctor.id,
        type: data.type,
        title: data.title || null,
        fileUrl: data.fileUrl,
        status: "PENDING",
        // Note for admin: why this document appeared.
        notes:
          prevStatus === 'REJECTED'
            ? 'Re-submitted after KYC rejection — please re-review.'
            : prevStatus === 'VERIFIED'
              ? 'Additional document uploaded after KYC approval.'
              : 'KYC document submitted for review.',
      },
    });

    // KYC consistency: a fresh document after REJECTED/PENDING puts the
    // doctor back UNDER_REVIEW (still not bookable until admin approves).
    // Uploading an extra document never downgrades a VERIFIED doctor.
    let kycStatus = prevStatus;
    if (prevStatus === 'REJECTED' || prevStatus === 'PENDING') {
      await prisma.doctor.update({
        where: { id: doctor.id },
        data: { verificationStatus: 'UNDER_REVIEW' as any },
      });
      kycStatus = 'UNDER_REVIEW';
    }

    return NextResponse.json(
      { success: true, document: doc, kyc: { status: kycStatus, bookable: kycStatus === 'VERIFIED' } },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    }
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Failed to upload', 500);
  }
}

export async function DELETE(req: Request) {
  const auth = await requireRole(['DOCTOR', 'SUPER_ADMIN', 'DOCTOR_STAFF']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const doctor = await getDoctor(user);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);

  const url = new URL(req.url);
  const id = url.searchParams.get('id');
  if (!id) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Missing id', 400);

  const doc = await prisma.doctorDocument.findUnique({ where: { id } });
  if (!doc || doc.doctorId !== doctor.id) {
    return errorResponse(ErrorCodes.FORBIDDEN, 'Not your document', 403);
  }

  await prisma.doctorDocument.delete({ where: { id } });

  // Deleting the verified LICENSE/NID that KYC approval rested on cannot
  // leave the doctor VERIFIED/bookable with no identity document left.
  let kycStatus = String((doctor as any).verificationStatus || 'PENDING');
  if (kycStatus === 'VERIFIED' && ['LICENSE', 'NID'].includes(doc.type)) {
    const remaining = await prisma.doctorDocument.count({
      where: {
        doctorId: doctor.id,
        type: { in: ['LICENSE', 'NID'] as any },
        status: 'VERIFIED' as any,
      },
    });
    if (remaining === 0) {
      await prisma.doctor.update({
        where: { id: doctor.id },
        data: { verificationStatus: 'UNDER_REVIEW' as any },
      });
      kycStatus = 'UNDER_REVIEW';
    }
  }
  return NextResponse.json({ success: true, kyc: { status: kycStatus, bookable: kycStatus === 'VERIFIED' } });
}
