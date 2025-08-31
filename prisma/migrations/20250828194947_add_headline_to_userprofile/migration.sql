/*
  Warnings:

  - You are about to drop the column `healine` on the `UserProfile` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."UserProfile" DROP COLUMN "healine",
ADD COLUMN     "headline" TEXT;
