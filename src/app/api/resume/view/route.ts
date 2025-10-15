// app/api/resume/view/route.ts
import { NextResponse } from "next/server";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getSession } from "@/lib/session";

const s3 = new S3Client({
    region: process.env.AWS_REGION!,
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
});

export async function POST(req: Request) {
    try {
        const { key } = await req.json();

        if (!key) {
            return NextResponse.json({ error: "Missing key" }, { status: 400 });
        }

        const command = new GetObjectCommand({
            Bucket: process.env.AWS_BUCKET_NAME!,
            Key: key,
        });

        const url = await getSignedUrl(s3, command, { expiresIn: 300 }); // 5 minutes
        
        return NextResponse.json({ url });
    } catch (err: any) {
        console.error("RESUME_VIEW_ERROR:", err);
        return NextResponse.json(
            { error: "Failed to generate resume URL", details: String(err?.message ?? err) },
            { status: 500 }
        );
    }
}