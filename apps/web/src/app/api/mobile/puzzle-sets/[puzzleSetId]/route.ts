import { NextRequest, NextResponse } from "next/server";
import {
  mobileApi,
  mobileApiErrorResponse,
  runMobileQuery
} from "@/lib/api/mobile/server";

type RouteContext = {
  params: Promise<{
    puzzleSetId: string;
  }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { puzzleSetId } = await context.params;
    const result = await runMobileQuery(request, mobileApi.mobileContentGetPublishedPuzzleSetForPlay, {
      puzzleSetId
    });
    return NextResponse.json(result);
  } catch (error) {
    return mobileApiErrorResponse(error);
  }
}
