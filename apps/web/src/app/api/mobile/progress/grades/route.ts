import { NextRequest, NextResponse } from "next/server";
import { mobileApi, mobileApiErrorResponse, runMobileQuery } from "@/lib/api/mobile/server";

export async function GET(request: NextRequest) {
  try {
    const result = await runMobileQuery(
      request,
      mobileApi.mobileContentGetOverallStatsByGradeForStudent,
      {}
    );
    return NextResponse.json(result);
  } catch (error) {
    return mobileApiErrorResponse(error);
  }
}
