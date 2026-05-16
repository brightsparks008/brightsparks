import { NextRequest, NextResponse } from "next/server";
import {
  mobileApi,
  mobileApiErrorResponse,
  parseSubjectParam,
  runMobileQuery
} from "@/lib/api/mobile/server";

export async function GET(request: NextRequest) {
  try {
    const subject = parseSubjectParam(request);
    const result = await runMobileQuery(request, mobileApi.mobileContentListTopicsForStudent, {
      subject
    });
    return NextResponse.json(result);
  } catch (error) {
    return mobileApiErrorResponse(error);
  }
}
