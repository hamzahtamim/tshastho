import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';

export async function GET(req: Request) {
  const auth = await requireRole(['PHARMACY_OWNER', 'PHARMACY_STAFF', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;

  try {
    const user = await prisma.user.findUnique({ where: { id: auth.user.id } });
    if (!user) return NextResponse.json({ message: "User not found" }, { status: 404 });

    let pharmacy = null;
    if (user.parentPharmacyId) pharmacy = await prisma.pharmacy.findFirst({ where: { id: user.parentPharmacyId } });
    if (!pharmacy) pharmacy = await prisma.pharmacy.findFirst({ where: { userId: user.id } });
    if (!pharmacy) return NextResponse.json({ message: "Pharmacy not found" }, { status: 404 });

    const requests = await prisma.expiryWriteOffBatch.findMany({
      where: { pharmacyId: pharmacy.id },
      include: {
        medicine: { select: { name: true } },
        batch: { select: { batchNumber: true, expiryDate: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const requestedBatchIds = new Set(requests.map((x: any) => x.batchId).filter(Boolean));
    const expiredBatches = await prisma.batch.findMany({
      where: { pharmacyId: pharmacy.id, isActive: true, quantity: { gt: 0 }, expiryDate: { lt: new Date() } },
      include: { medicine: { select: { id: true, name: true } } }, orderBy: { expiryDate: 'asc' }, take: 100,
    }).catch(() => []);
    const candidates = (expiredBatches as any[]).filter((b) => !requestedBatchIds.has(b.id)).map((b) => ({
      batchId: b.id, medicineId: b.medicineId, medicine: b.medicine, batchNumber: b.batchNumber,
      expiryDate: b.expiryDate, quantity: b.quantity }));
    const summary = { pending: requests.filter((x: any) => x.status === 'PENDING').length,
      approved: requests.filter((x: any) => x.status === 'APPROVED').length,
      completed: requests.filter((x: any) => x.status === 'COMPLETED').length, expiredCandidates: candidates.length };
    return NextResponse.json({ success: true, requests, candidates, summary });
  } catch (error) {
    console.error("Write-off fetch error:", error);
    return NextResponse.json({ message: "Failed to fetch requests" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireRole(['PHARMACY_OWNER', 'PHARMACY_STAFF', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;

  try {
    const { id, action, batchId, reason } = await req.json();
    if (action === 'CREATE') {
      if (!batchId) return NextResponse.json({ message: 'batchId required' }, { status: 400 });
      const batch = await prisma.batch.findUnique({ where: { id: batchId } });
      if (!batch) return NextResponse.json({ message: 'Batch not found' }, { status: 404 });
      const existing = await prisma.expiryWriteOffBatch.findFirst({ where: { batchId, status: { in: ['PENDING', 'APPROVED'] as any } } }).catch(() => null);
      if (existing) return NextResponse.json({ success: true, request: existing, message: 'Already requested' });
      const request = await prisma.expiryWriteOffBatch.create({ data: {
        pharmacyId: batch.pharmacyId, medicineId: batch.medicineId, batchId: batch.id,
        quantity: batch.quantity, reason: reason || 'Expired batch', status: 'PENDING' as any,
        requestedById: auth.user.id } as any });
      return NextResponse.json({ success: true, request }, { status: 201 });
    }
    if (!id || !action) {
      return NextResponse.json({ message: "Missing parameters" }, { status: 400 });
    }

    const writeOff = await prisma.expiryWriteOffBatch.findUnique({
      where: { id },
      include: { batch: true }
    });

    if (!writeOff) return NextResponse.json({ message: "Request not found" }, { status: 404 });

    if (action === 'APPROVE') {
      await prisma.expiryWriteOffBatch.update({
        where: { id },
        data: { status: 'APPROVED', reviewedById: auth.user.id, reviewedAt: new Date() }
      });
      return NextResponse.json({ success: true, message: "Approved" });
    }

    if (action === 'REJECT') {
      await prisma.expiryWriteOffBatch.update({
        where: { id },
        data: { status: 'REJECTED', reviewedById: auth.user.id, reviewedAt: new Date() }
      });
      return NextResponse.json({ success: true, message: "Rejected" });
    }

    if (action === 'COMPLETE') {
      if (writeOff.status !== 'APPROVED') {
        return NextResponse.json({ message: "Must be approved first" }, { status: 400 });
      }

      // ডাটাবেস ট্রানজেকশন শুরু (স্টক কমানো এবং স্ট্যাটাস আপডেট)
      await prisma.$transaction(async (tx) => {
        // ১. ব্যাচ থেকে স্টক কমানো
        if (writeOff.batch) {
          await tx.batch.update({
            where: { id: writeOff.batchId },
            data: { 
              quantity: Math.max(0, writeOff.batch.quantity - writeOff.quantity),
              isActive: false // ব্যাচটি ডিজেবল করে দেওয়া
            }
          });
        }

        // ২. মেডিসিন টেবিলের বর্তমান স্টক বের করা
        const med = await tx.medicine.findUnique({ where: { id: writeOff.medicineId } });
        if (!med) throw new Error("Medicine not found");
        
        const prevStock = med.stock;
        const newStock = Math.max(0, prevStock - writeOff.quantity);

        // ৩. মেডিসিন টেবিলের মোট স্টক আপডেট করা
        await tx.medicine.update({
          where: { id: writeOff.medicineId },
          data: { stock: newStock }
        });

        // ৪. স্টক মুভমেন্ট হিস্ট্রি তৈরি (previousStock এবং newStock সহ)
        await tx.stockMovement.create({
          data: {
            pharmacyId: writeOff.pharmacyId,
            medicineId: writeOff.medicineId,
            type: 'EXPIRED',
            quantity: -writeOff.quantity,
            previousStock: prevStock,
            newStock: newStock,
            reason: `Expiry Write-off: ${writeOff.reason}`,
            userId: auth.user.id,
          }
        });

        // ৪. Write-off রিকোয়েস্ট স্ট্যাটাস আপডেট
        await tx.expiryWriteOffBatch.update({
          where: { id },
          data: { status: 'COMPLETED', reviewedById: auth.user.id, reviewedAt: new Date() }
        });
      });

      return NextResponse.json({ success: true, message: "Write-off completed and stock updated" });
    }

    return NextResponse.json({ message: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Write-off action error:", error);
    return NextResponse.json({ message: "Failed to process action" }, { status: 500 });
  }
}
