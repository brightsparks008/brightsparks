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
    puzzleSetId: string;
  }>;
};

type SubmitPuzzleSetAttemptBody = {
  startedAt: number;
  completedAt: number;
  durationMs: number;
  maxLives: number;
  remainingLives: number;
  completedReason: "completed" | "out_of_lives" | "abandoned";
  performanceTier: "great" | "good" | "practice";
  questionResults: Array<{
    puzzleId: string;
    puzzleType:
      | "image-multichoice"
      | "memory-match"
      | "pattern-puzzle"
      | "word-pair-matching"
      | "word-scramble"
      | "word-search"
      | "word-to-picture-matching"
      | "image-counter"
      | "picture-to-picture-matching"
      | "image-arithmetic";
    isCorrect: boolean;
    responseKey?: string;
  }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { puzzleSetId } = await context.params;
    const body = await parseJsonBody<SubmitPuzzleSetAttemptBody>(request);

    if (!body || typeof body !== "object") {
      throw new MobileApiError(400, "invalid_body", "Request body is required.");
    }

    const result = await runMobileMutation(request, mobileApi.attemptsSubmitPuzzleSetAttempt, {
      puzzleSetId,
      ...body
    });

    return NextResponse.json(result);
  } catch (error) {
    return mobileApiErrorResponse(error);
  }
}
