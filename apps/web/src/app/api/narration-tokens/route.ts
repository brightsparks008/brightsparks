import { NextResponse } from "next/server";
import { findExistingNarrationRoot, getDefaultNarrationTokens, listNarrationTokens } from "@/lib/narration-assets";

export async function GET() {
  const narrationRoot = await findExistingNarrationRoot();
  if (!narrationRoot) {
    return NextResponse.json({ tokens: getDefaultNarrationTokens() });
  }

  const tokens = await listNarrationTokens(narrationRoot);

  return NextResponse.json({ tokens });
}
