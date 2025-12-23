import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

const DB_NOT_READY_MESSAGE = "Database tables not set up. Please run migrations.";
const MODEL_NOT_READY_MESSAGE =
  "Database client not generated for this model. Please run: npx prisma generate && npx prisma migrate dev";

/**
 * Detects common Prisma errors that occur when the database schema
 * has not been migrated (missing tables/columns).
 */
export function isDbNotReadyError(error: unknown) {
  const prismaError = error as Partial<Prisma.PrismaClientKnownRequestError>;
  if (prismaError?.code === "P2021" || prismaError?.code === "P2022") {
    return true;
  }

  const message =
    typeof error === "object" && error && "message" in (error as any)
      ? String((error as any).message).toLowerCase()
      : "";

  return (
    message.includes("no such table") ||
    message.includes("unknown table") ||
    message.includes("relation") ||
    message.includes("does not exist") ||
    message.includes("doesn't exist") ||
    message.includes("no such column") ||
    message.includes("unknown column")
  );
}

export function dbNotReadyResponse() {
  return NextResponse.json({ error: DB_NOT_READY_MESSAGE }, { status: 503 });
}

/**
 * If Prisma Client was not generated after adding a model, the model
 * accessor will be undefined and attempts to call it will throw a TypeError.
 */
export function modelNotReadyResponse() {
  return NextResponse.json({ error: MODEL_NOT_READY_MESSAGE }, { status: 503 });
}

export function ensureModelReady(model: any) {
  return typeof model === "object" && typeof model?.create === "function";
}
