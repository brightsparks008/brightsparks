import { NextRequest, NextResponse } from "next/server";
import {
  MobileApiError,
  mobileApi,
  mobileApiErrorResponse,
  parseJsonBody,
  runMobileMutation
} from "@/lib/api/mobile/server";

type RouteContext = {
  params: Promise<{
    lessonId: string;
  }>;
};

type SubmitLessonAttemptBody = {
  startedAt: number;
  completedAt: number;
  conceptViewMs: number;
  questionResults: Array<{
    questionId: string;
    isCorrect: boolean;
  }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { lessonId } = await context.params;
    const body = await parseJsonBody<SubmitLessonAttemptBody>(request);

    if (!body || typeof body !== "object") {
      throw new MobileApiError(400, "invalid_body", "Request body is required.");
    }

    const result = await runMobileMutation(request, mobileApi.lessonAttemptsSubmitLessonAttempt, {
      lessonId,
      ...body
    });
    return NextResponse.json(result);
  } catch (error) {
    return mobileApiErrorResponse(error);
  }
}
