/*
  Warnings:

  - A unique constraint covering the columns `[userId,jobUrl]` on the table `TrackedJob` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "TrackedJob_userId_jobUrl_key" ON "public"."TrackedJob"("userId", "jobUrl");
