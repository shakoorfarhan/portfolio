-- CreateEnum
CREATE TYPE "public"."DocumentType" AS ENUM ('resume', 'cover_letter', 'upload');

-- CreateTable
CREATE TABLE "public"."DocumentAsset" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "jobId" TEXT,
    "jobTitle" TEXT,
    "jobCompany" TEXT,
    "jobUrl" TEXT,
    "type" "public"."DocumentType" NOT NULL,
    "fileName" TEXT NOT NULL,
    "s3Key" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "contentLength" INTEGER NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'ai',
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DocumentAsset_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DocumentAsset_s3Key_key" ON "public"."DocumentAsset"("s3Key");

-- CreateIndex
CREATE INDEX "DocumentAsset_userId_type_createdAt_idx" ON "public"."DocumentAsset"("userId", "type", "createdAt");

-- CreateIndex
CREATE INDEX "DocumentAsset_userId_jobId_createdAt_idx" ON "public"."DocumentAsset"("userId", "jobId", "createdAt");

-- AddForeignKey
ALTER TABLE "public"."DocumentAsset" ADD CONSTRAINT "DocumentAsset_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
