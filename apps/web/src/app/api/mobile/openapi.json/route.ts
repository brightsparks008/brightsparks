import { NextRequest, NextResponse } from "next/server";
import { getMobileOpenApiSpec } from "@/lib/api/mobile/openapi";

export async function GET(request: NextRequest) {
  const serverUrl = request.nextUrl.origin;
  return NextResponse.json(getMobileOpenApiSpec(serverUrl));
}
