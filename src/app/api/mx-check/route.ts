import { NextResponse } from "next/server";

// Removed with the checker tools — no remaining tool uses this endpoint.
export function POST() {
  return NextResponse.json({ error: "not_found" }, { status: 404 });
}
