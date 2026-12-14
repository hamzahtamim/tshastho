-- CreateTable
CREATE TABLE "RxTestRequest" (
    "id" TEXT NOT NULL,
    "doctorId" TEXT NOT NULL,
    "localPrescriptionId" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "diagnosticName" TEXT NOT NULL,
    "bookingId" TEXT,
    "patientName" TEXT NOT NULL,
    "patientPhone" TEXT NOT NULL,
    "tests" JSONB NOT NULL,
    "unmatched" JSONB,
    "consentAt" TIMESTAMP(3) NOT NULL,
    "consentNote" TEXT,
    "status" TEXT NOT NULL DEFAULT 'REQUESTED',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RxTestRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RxTestRequest_bookingId_key" ON "RxTestRequest"("bookingId");

-- CreateIndex
CREATE INDEX "RxTestRequest_localPrescriptionId_idx" ON "RxTestRequest"("localPrescriptionId");

-- CreateIndex
CREATE INDEX "RxTestRequest_doctorId_createdAt_idx" ON "RxTestRequest"("doctorId", "createdAt");

-- AddForeignKey
ALTER TABLE "RxTestRequest" ADD CONSTRAINT "RxTestRequest_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RxTestRequest" ADD CONSTRAINT "RxTestRequest_localPrescriptionId_fkey" FOREIGN KEY ("localPrescriptionId") REFERENCES "LocalPrescription"("id") ON DELETE CASCADE ON UPDATE CASCADE;

