import { NextRequest, NextResponse } from "next/server";
import {
  mobileApi,
  mobileApiErrorResponse,
  runMobileMutation
} from "@/lib/api/mobile/server";

type RouteContext = {
  params: Promise<{
    puzzleSetId: string;
  }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { puzzleSetId } = await context.params;
    const result = await runMobileMutation(
      request,
      mobileApi.progressMarkPuzzleSetStartedForStudent,
      {
        puzzleSetId
      }
    );
    return NextResponse.json(result);
  } catch (error) {
    return mobileApiErrorResponse(error);
  }
}
