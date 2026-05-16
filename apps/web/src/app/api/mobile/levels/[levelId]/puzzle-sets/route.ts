import { NextRequest, NextResponse } from "next/server";
import {
  mobileApi,
  mobileApiErrorResponse,
  parseSubjectParam,
  runMobileQuery
} from "@/lib/api/mobile/server";

type RouteContext = {
  params: Promise<{
    levelId: string;
  }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { levelId } = await context.params;
    const subject = parseSubjectParam(request);

    const result = await runMobileQuery(
      request,
      mobileApi.mobileContentListPublishedPuzzleSetsForLevel,
      {
        subject,
        levelId
      }
    );
    return NextResponse.json(result);
  } catch (error) {
    return mobileApiErrorResponse(error);
  }
}
