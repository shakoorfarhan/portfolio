import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { uploadStringToS3, getSignedObjectUrl } from "@/lib/storage";
import { enforceRateLimit } from "@/lib/rateLimiter";

const createDocumentSchema = z.object({
  type: z.enum(["resume", "cover_letter", "upload"]),
  content: z.string().min(1, "Document content is required"),
  jobId: z.string().trim().optional(),
  jobTitle: z.string().trim().optional(),
  jobCompany: z.string().trim().optional(),
  jobUrl: z.string().trim().optional(),
  fileName: z.string().trim().optional(),
  format: z.enum(["markdown", "text"]).optional().default("markdown"),
  source: z.string().trim().optional().default("ai"),
});

const safeSegment = (value: string | null | undefined) =>
  (value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

export async function POST(req: Request) {
  try {
    const sess = await getSession();
    if (!sess?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rate = await enforceRateLimit(`documents:create:${sess.userId}`, {
      limit: 20,
      window: 60,
    });
    if (!rate.success) {
      const response = NextResponse.json(
        { error: "Too many documents created. Please slow down." },
        { status: 429 }
      );
      response.headers.set("Retry-After", String(rate.retryAfter));
      return response;
    }

    const payload = await req.json();
    const parsed = createDocumentSchema.safeParse(payload);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          code: "validation_error",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const { type, content, jobId, jobTitle, jobCompany, jobUrl, fileName, format, source } =
      parsed.data;

    const extension = format === "text" ? "txt" : "md";
    const contentType =
      format === "text" ? "text/plain; charset=utf-8" : "text/markdown; charset=utf-8";

    const baseName =
      fileName ||
      [
        type,
        safeSegment(jobTitle),
        safeSegment(jobCompany),
        new Date().toISOString().slice(0, 10),
      ]
        .filter(Boolean)
        .join("-");

    const finalFileName = `${baseName || `${type}-document`}.${extension}`;
    const baseKey = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const s3Key = `documents/${sess.userId}/${type}/${baseKey}-${safeSegment(
      jobTitle || finalFileName
    )}.${extension}`;
    const inlineKey = `inline/${sess.userId}/${type}/${baseKey}.${extension}`;

    let storageMethod: "s3" | "inline" = "inline";
    let storedKey = inlineKey;
    const metadata: Record<string, string> = { format, storage: "inline" };
    let downloadUrl: string | null = null;

    try {
      await uploadStringToS3(s3Key, content, contentType);
      storageMethod = "s3";
      storedKey = s3Key;
      metadata.storage = "s3";
      downloadUrl = await getSignedObjectUrl(storedKey, 120);
    } catch (err: any) {
      console.warn("DOCUMENT_S3_FALLBACK:", err?.message || err);
      metadata.inlineContent = content;
      metadata.storageError = err?.message || String(err);
    }

    if (storageMethod === "inline") {
      metadata.inlineContent = content;
    }

    const document = await db.documentAsset.create({
      data: {
        userId: sess.userId,
        type,
        jobId: jobId || null,
        jobTitle: jobTitle || null,
        jobCompany: jobCompany || null,
        jobUrl: jobUrl || null,
        s3Key: storedKey,
        fileName: finalFileName,
        contentType,
        contentLength: Buffer.byteLength(content, "utf-8"),
        source: source || "ai",
        metadata: metadata as Prisma.InputJsonObject,
      },
    });

    if (storageMethod === "inline") {
      downloadUrl = `data:${contentType};charset=utf-8,${encodeURIComponent(content)}`;
    }

    return NextResponse.json({
      success: true,
      document,
      downloadUrl,
      inline: storageMethod === "inline",
    });
  } catch (err: any) {
    console.error("DOCUMENT_CREATE_ERROR:", err);
    return NextResponse.json(
      {
        error: "Failed to store document",
        details: err?.message || String(err),
      },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    const sess = await getSession();
    if (!sess?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const page = Math.max(parseInt(searchParams.get("page") || "1", 10) || 1, 1);
    const pageSize = Math.min(
      Math.max(parseInt(searchParams.get("pageSize") || "6", 10) || 6, 1),
      20
    );
    const typeParam = searchParams.get("type");
    const jobId = searchParams.get("jobId")?.trim();

    const where: any = { userId: sess.userId };
    if (typeParam && ["resume", "cover_letter", "upload"].includes(typeParam)) {
      where.type = typeParam;
    }
    if (jobId) {
      where.jobId = jobId;
    }

    const skip = (page - 1) * pageSize;

    const [documents, total] = await Promise.all([
      db.documentAsset.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: pageSize,
      }),
      db.documentAsset.count({ where }),
    ]);

    return NextResponse.json({
      documents,
      page,
      pageSize,
      total,
      totalPages: Math.max(Math.ceil(total / pageSize), 1),
    });
  } catch (err: any) {
    console.error("DOCUMENT_LIST_ERROR:", err);
    return NextResponse.json(
      {
        error: "Failed to load documents",
        details: err?.message || String(err),
      },
      { status: 500 }
    );
  }
}
