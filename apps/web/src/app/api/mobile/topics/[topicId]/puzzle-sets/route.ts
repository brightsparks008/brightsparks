import { NextRequest, NextResponse } from "next/server";
import {
  mobileApi,
  mobileApiErrorResponse,
  parseSubjectParam,
  runMobileQuery
} from "@/lib/api/mobile/server";

type RouteContext = {
  params: Promise<{
    topicId: string;
  }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { topicId } = await context.params;
    const subject = parseSubjectParam(request);

    const result = await runMobileQuery(
      request,
      mobileApi.mobileContentListPublishedPuzzleSetsForStudent,
      {
        subject,
        topicId
      }
    );
    return NextResponse.json(result);
  } catch (error) {
    return mobileApiErrorResponse(error);
  }
}
