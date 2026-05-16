import { NextRequest, NextResponse } from "next/server";
import {
  mobileApi,
  mobileApiErrorResponse,
  runMobileQuery
} from "@/lib/api/mobile/server";

type RouteContext = {
  params: Promise<{
    lessonId: string;
  }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { lessonId } = await context.params;
    const result = await runMobileQuery(
      request,
      mobileApi.mobileContentGetPublishedLessonForStudent,
      {
        lessonId
      }
    );
    return NextResponse.json(result);
  } catch (error) {
    return mobileApiErrorResponse(error);
  }
}
