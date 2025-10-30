-- CreateTable
CREATE TABLE "public"."CachedJob" (
    "id" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "company" TEXT,
    "description" TEXT,
    "requirements" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "location" TEXT,
    "type" TEXT,
    "salary" TEXT,
    "url" TEXT,
    "source" TEXT,
    "logo" TEXT,
    "postedAt" TIMESTAMP(3),
    "metadata" JSONB,
    "firstSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CachedJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."CachedJobContext" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "skillKey" TEXT NOT NULL,
    "skillLabel" TEXT NOT NULL,
    "regionKey" TEXT NOT NULL,
    "regionLabel" TEXT NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "totalMatches" INTEGER,

    CONSTRAINT "CachedJobContext_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CachedJob_externalId_key" ON "public"."CachedJob"("externalId");

-- CreateIndex
CREATE INDEX "CachedJob_lastSeenAt_idx" ON "public"."CachedJob"("lastSeenAt");

-- CreateIndex
CREATE INDEX "CachedJobContext_skillKey_regionKey_idx" ON "public"."CachedJobContext"("skillKey", "regionKey");

-- CreateIndex
CREATE INDEX "CachedJobContext_skillKey_idx" ON "public"."CachedJobContext"("skillKey");

-- CreateIndex
CREATE INDEX "CachedJobContext_regionKey_idx" ON "public"."CachedJobContext"("regionKey");

-- CreateIndex
CREATE INDEX "CachedJobContext_fetchedAt_idx" ON "public"."CachedJobContext"("fetchedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CachedJobContext_jobId_skillKey_regionKey_key" ON "public"."CachedJobContext"("jobId", "skillKey", "regionKey");

-- AddForeignKey
ALTER TABLE "public"."CachedJobContext" ADD CONSTRAINT "CachedJobContext_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "public"."CachedJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;
