import { NextRequest, NextResponse } from "next/server";
import {
  MobileApiError,
  mobileApi,
  mobileApiErrorResponse,
  parseJsonBody,
  runMobileMutation,
  runMobileQuery
} from "@/lib/api/mobile/server";

type UpsertProfileBody = {
  gradeLevel: "ALL" | "K" | "1" | "2" | "3" | "4" | "5" | "6";
  displayName?: string;
  clearDisplayName?: boolean;
};

export async function GET(request: NextRequest) {
  try {
    const result = await runMobileQuery(request, mobileApi.studentsGetCurrentStudentProfile, {});
    return NextResponse.json(result);
  } catch (error) {
    return mobileApiErrorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await parseJsonBody<UpsertProfileBody>(request);
    if (!body || typeof body !== "object") {
      throw new MobileApiError(400, "invalid_body", "Request body is required.");
    }

    const result = await runMobileMutation(request, mobileApi.studentsUpsertCurrentStudentProfile, body);
    return NextResponse.json(result);
  } catch (error) {
    return mobileApiErrorResponse(error);
  }
}
