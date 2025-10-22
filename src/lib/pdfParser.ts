// src/lib/pdfParser.ts
import type { PDFDocumentProxy } from "pdfjs-dist";

export async function extractTextFromPdf(buffer: Buffer): Promise<string> {
  // dynamically import pdf-parse only when called
  const pdfModule = await import("pdf-parse");
  const pdf = (pdfModule as any).default ?? pdfModule;
  const parsed = await pdf(buffer);
  return parsed.text;
}