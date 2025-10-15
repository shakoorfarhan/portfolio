/*
  Warnings:

  - You are about to drop the column `Summary` on the `UserProfile` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."UserProfile" DROP COLUMN "Summary",
ADD COLUMN     "summary" TEXT;
