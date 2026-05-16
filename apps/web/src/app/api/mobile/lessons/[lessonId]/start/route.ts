import { NextRequest, NextResponse } from "next/server";
import {
  mobileApi,
  mobileApiErrorResponse,
  runMobileMutation
} from "@/lib/api/mobile/server";

type RouteContext = {
  params: Promise<{
    lessonId: string;
  }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { lessonId } = await context.params;
    const result = await runMobileMutation(request, mobileApi.progressMarkLessonStartedForStudent, {
      lessonId
    });
    return NextResponse.json(result);
  } catch (error) {
    return mobileApiErrorResponse(error);
  }
}
