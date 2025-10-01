/*
  Warnings:

  - You are about to drop the column `customCoverLetterKey` on the `Application` table. All the data in the column will be lost.
  - You are about to drop the column `customResumeKey` on the `Application` table. All the data in the column will be lost.
  - You are about to drop the column `resumeKey` on the `UserProfile` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[defaultResumeId]` on the table `UserProfile` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "public"."Application" DROP COLUMN "customCoverLetterKey",
DROP COLUMN "customResumeKey",
ADD COLUMN     "coverLetterKey" TEXT,
ADD COLUMN     "resumeId" TEXT;

-- AlterTable
ALTER TABLE "public"."UserProfile" DROP COLUMN "resumeKey",
ADD COLUMN     "defaultResumeId" TEXT;

-- CreateTable
CREATE TABLE "public"."Resume" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "s3Key" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Resume_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserProfile_defaultResumeId_key" ON "public"."UserProfile"("defaultResumeId");

-- AddForeignKey
ALTER TABLE "public"."UserProfile" ADD CONSTRAINT "UserProfile_defaultResumeId_fkey" FOREIGN KEY ("defaultResumeId") REFERENCES "public"."Resume"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Resume" ADD CONSTRAINT "Resume_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Application" ADD CONSTRAINT "Application_resumeId_fkey" FOREIGN KEY ("resumeId") REFERENCES "public"."Resume"("id") ON DELETE SET NULL ON UPDATE CASCADE;
