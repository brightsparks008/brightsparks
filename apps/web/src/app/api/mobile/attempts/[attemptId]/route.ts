import { NextRequest, NextResponse } from "next/server";
import {
  mobileApi,
  mobileApiErrorResponse,
  runMobileQuery
} from "@/lib/api/mobile/server";

type RouteContext = {
  params: Promise<{
    attemptId: string;
  }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { attemptId } = await context.params;
    const result = await runMobileQuery(request, mobileApi.attemptsGetAttemptDetail, {
      attemptId
    });
    return NextResponse.json(result);
  } catch (error) {
    return mobileApiErrorResponse(error);
  }
}
