import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { getPharmacyId } from '@/lib/pharmacy/branch';
import { generateDGDAReport, getRegulatoryLogs } from '@/lib/pharmacy/dgda';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { z } from 'zod';

const schema = z.object({
  periodStart: z.string(),
  periodEnd: z.string(),
  reportType: z.string().default('MONTHLY'),
});

export async function GET() {
  const auth = await requireRole(['PHARMACY_OWNER', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;
  const user = auth.user!;

  const pharmacyId = await getPharmacyId(user);
  if (!pharmacyId) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Pharmacy not found', 404);

  const reports = await prisma.dGDAReport.findMany({
    where: { pharmacyId },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  let rows:any[]=reports as any[];
  if(!rows.length){ const logs=await getRegulatoryLogs({pharmacyId,limit:1000}).catch(()=>[]);
    if(logs.length){ const dates=logs.map((l:any)=>new Date(l.entryDate||l.createdAt).getTime()).filter((t:number)=>Number.isFinite(t)); const periodStart=dates.length?new Date(Math.min(...dates)):new Date(); const periodEnd=dates.length?new Date(Math.max(...dates)):new Date(); rows=[{id:'derived-dgda-report',reportNumber:'AUTO-DERIVED',reportType:'MONTHLY',periodStart,periodEnd,totalEntries:logs.length,narcoticCount:logs.filter((l:any)=>l.drugSchedule==='NARCOTIC').length,controlledCount:logs.filter((l:any)=>l.drugSchedule==='CONTROLLED').length,prescriptionCount:logs.filter((l:any)=>l.drugSchedule==='PRESCRIPTION').length,antibioticCount:logs.filter((l:any)=>l.drugSchedule==='ANTIBIOTIC').length,otcCount:logs.filter((l:any)=>l.drugSchedule==='OTC').length,totalQuantity:logs.reduce((a:number,l:any)=>a+Math.abs(Number(l.quantity||0)),0),derived:true,createdAt:new Date()}]; } }
  return NextResponse.json({ success: true, reports: rows });
}

export async function POST(req: Request) {
  const auth = await requireRole(['PHARMACY_OWNER', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;
  const user = auth.user!;

  try {
    const body = await req.json();
    const data = schema.parse(body);

    const pharmacyId = await getPharmacyId(user);
    if (!pharmacyId) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Pharmacy not found', 404);

    const report = await generateDGDAReport({
      pharmacyId,
      periodStart: new Date(data.periodStart),
      periodEnd: new Date(data.periodEnd),
      reportType: data.reportType,
      userId: user.id,
    });

    return NextResponse.json({ success: true, report }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    }
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Failed', 500);
  }
}
