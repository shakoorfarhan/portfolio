import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
import { getSignedObjectUrl } from "@/lib/storage";

const schema = z.object({
  id: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const sess = await getSession();
    if (!sess?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = await req.json();
    const parsed = schema.safeParse(payload);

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

    const document = await db.documentAsset.findFirst({
      where: { id: parsed.data.id, userId: sess.userId },
    });

    if (!document) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    const inlineContent =
      (document.metadata as any)?.inlineContent &&
      typeof (document.metadata as any).inlineContent === "string"
        ? ((document.metadata as any).inlineContent as string)
        : null;

    if (inlineContent) {
      return NextResponse.json({
        inline: true,
        content: inlineContent,
        fileName: document.fileName,
        contentType: document.contentType,
      });
    }

    const url = await getSignedObjectUrl(document.s3Key, 120);

    return NextResponse.json({
      inline: false,
      url,
      fileName: document.fileName,
      contentType: document.contentType,
    });
  } catch (err: any) {
    console.error("DOCUMENT_VIEW_ERROR:", err);
    return NextResponse.json(
      {
        error: "Failed to generate document link",
        details: err?.message || String(err),
      },
      { status: 500 }
    );
  }
}
