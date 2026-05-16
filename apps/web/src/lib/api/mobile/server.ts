import { api } from "@repo/convex/api";
import type { FunctionReference } from "convex/server";
import { ConvexHttpClient } from "convex/browser";
import { NextRequest, NextResponse } from "next/server";

type PublicQueryRef = FunctionReference<"query", "public">;
type PublicMutationRef = FunctionReference<"mutation", "public">;

export class MobileApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function getConvexUrl() {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL?.trim();
  if (!url) {
    throw new MobileApiError(
      500,
      "convex_not_configured",
      "NEXT_PUBLIC_CONVEX_URL is not configured."
    );
  }
  return url;
}

function getBearerToken(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  if (!authorization) {
    throw new MobileApiError(401, "missing_authorization", "Missing Authorization header.");
  }

  const [scheme, token] = authorization.split(" ");
  if (!scheme || !token || scheme.toLowerCase() !== "bearer") {
    throw new MobileApiError(
      401,
      "invalid_authorization_format",
      "Authorization header must use Bearer token format."
    );
  }

  return token.trim();
}

function createAuthedClient(request: NextRequest) {
  const token = getBearerToken(request);
  const client = new ConvexHttpClient(getConvexUrl());
  client.setAuth(token);
  return client;
}

function getMessage(error: unknown) {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return "Unexpected server error.";
}

function resolveErrorCode(message: string, status: number) {
  if (status === 401) {
    return "unauthorized";
  }
  if (status === 403) {
    return "forbidden";
  }
  if (status === 404) {
    return "not_found";
  }
  if (status === 400) {
    return "bad_request";
  }
  return "internal_error";
}

function mapUnknownError(error: unknown): MobileApiError {
  if (error instanceof MobileApiError) {
    return error;
  }

  const message = getMessage(error);
  const normalized = message.toLowerCase();

  if (
    normalized.includes("not signed in") ||
    normalized.includes("must be signed in") ||
    normalized.includes("invalid auth") ||
    normalized.includes("unauthorized")
  ) {
    return new MobileApiError(401, "unauthorized", message);
  }

  if (normalized.includes("not authorized") || normalized.includes("forbidden")) {
    return new MobileApiError(403, "forbidden", message);
  }

  if (normalized.includes("not found")) {
    return new MobileApiError(404, "not_found", message);
  }

  if (
    normalized.includes("required") ||
    normalized.includes("invalid") ||
    normalized.includes("must") ||
    normalized.includes("at least") ||
    normalized.includes("cannot") ||
    normalized.includes("complete onboarding")
  ) {
    return new MobileApiError(400, "bad_request", message);
  }

  return new MobileApiError(500, "internal_error", message);
}

export function parseSubjectParam(request: NextRequest) {
  const subject = request.nextUrl.searchParams.get("subject");
  if (!subject) {
    throw new MobileApiError(400, "missing_subject", "Query parameter `subject` is required.");
  }

  if (subject !== "MATH" && subject !== "VALUES") {
    throw new MobileApiError(
      400,
      "invalid_subject",
      "Query parameter `subject` must be `MATH` or `VALUES`."
    );
  }

  return subject;
}

export async function parseJsonBody<T>(request: NextRequest): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw new MobileApiError(400, "invalid_json_body", "Request body must be valid JSON.");
  }
}

export async function runMobileQuery<Output>(
  request: NextRequest,
  fn: PublicQueryRef,
  args: Record<string, unknown>
) {
  const client = createAuthedClient(request);
  return client.query(fn, args) as Promise<Output>;
}

export async function runMobileMutation<Output>(
  request: NextRequest,
  fn: PublicMutationRef,
  args: Record<string, unknown>
) {
  const client = createAuthedClient(request);
  return client.mutation(fn, args) as Promise<Output>;
}

export function mobileApiErrorResponse(error: unknown) {
  const mapped = mapUnknownError(error);

  return NextResponse.json(
    {
      error: {
        code: mapped.code || resolveErrorCode(mapped.message, mapped.status),
        message: mapped.message,
        ...(mapped.details !== undefined ? { details: mapped.details } : {})
      }
    },
    { status: mapped.status }
  );
}

export const mobileApi = {
  attemptsGetAttemptDetail: api.attempts.getAttemptDetail,
  attemptsSubmitPuzzleSetAttempt: api.attempts.submitPuzzleSetAttempt,
  lessonAttemptsSubmitLessonAttempt: api.lessonAttempts.submitLessonAttempt,
  mobileContentGetInProgressContentForStudent: api.mobileContent.getInProgressContentForStudent,
  mobileContentGetLessonReminderSummary: api.mobileContent.getLessonReminderSummary,
  mobileContentGetOverallStatsByGradeForStudent:
    api.mobileContent.getOverallStatsByGradeForStudent,
  mobileContentGetPublishedLessonForStudent: api.mobileContent.getPublishedLessonForStudent,
  mobileContentGetPublishedPuzzleSetForPlay: api.mobileContent.getPublishedPuzzleSetForPlay,
  mobileContentGetStudentProgressSummary: api.mobileContent.getStudentProgressSummary,
  mobileContentListPublishedLessonsForStudent: api.mobileContent.listPublishedLessonsForStudent,
  mobileContentListPublishedPuzzleSetsForStudent:
    api.mobileContent.listPublishedPuzzleSetsForStudent,
  mobileContentListPublishedPuzzleSetsForLevel:
    api.mobileContent.listPublishedPuzzleSetsForLevel,
  mobileContentListSubjects: api.mobileContent.listSubjects,
  mobileContentListTopicsForStudent: api.mobileContent.listTopicsForStudent,
  progressMarkLessonStartedForStudent: api.progress.markLessonStartedForStudent,
  progressMarkPuzzleSetStartedForStudent: api.progress.markPuzzleSetStartedForStudent,
  studentsGetCurrentStudentProfile: api.students.getCurrentStudentProfile,
  studentsUpsertCurrentStudentProfile: api.students.upsertCurrentStudentProfile
};
