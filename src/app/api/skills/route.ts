import { NextResponse } from "next/server";
import skills from "../../../../public/skills.json"; // static import is fine

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = (searchParams.get("query") || "").toLowerCase();

  if (!query) {
    return NextResponse.json(skills.slice(0, 20)); // return some defaults
  }

  // filter with fuzzy match
  const filtered = skills.filter((s: string) =>
    s.toLowerCase().includes(query)
  );

  return NextResponse.json(filtered.slice(0, 20)); // limit results
}