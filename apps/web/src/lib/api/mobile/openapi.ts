const DEFAULT_SERVER_URL = "/";

const errorResponseSchema = {
  type: "object",
  required: ["error"],
  properties: {
    error: {
      type: "object",
      required: ["code", "message"],
      properties: {
        code: { type: "string" },
        message: { type: "string" },
        details: {}
      }
    }
  }
} as const;

const genericSuccessSchema = {
  type: "object",
  additionalProperties: true
} as const;

const tags = [
  { name: "Mobile Auth", description: "Issue access tokens for mobile API bearer auth." },
  { name: "Mobile Content", description: "Read content used by the BrightSparks mobile app." },
  { name: "Mobile Attempts", description: "Submit and read lesson/puzzle attempts." },
  { name: "Mobile Progress", description: "Track and fetch student progression data." },
  { name: "Mobile Profile", description: "Read and update student profile data." }
] as const;

export const mobileOpenApiSpecBase = {
  openapi: "3.1.0",
  info: {
    title: "BrightSparks Mobile API",
    version: "1.0.0",
    description:
      "HTTP API for BrightSparks mobile clients, backed by shared Convex domain functions."
  },
  servers: [{ url: DEFAULT_SERVER_URL }],
  tags,
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT"
      }
    },
    schemas: {
      ErrorResponse: errorResponseSchema,
      GenericSuccess: genericSuccessSchema,
      Subject: {
        type: "string",
        enum: ["MATH", "VALUES"]
      },
      AuthTokenRequest: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: { type: "string", format: "email" },
          password: { type: "string" }
        }
      },
      AuthTokenResponse: {
        type: "object",
        required: ["tokenType", "accessToken"],
        properties: {
          tokenType: { type: "string", enum: ["Bearer"] },
          accessToken: { type: "string" }
        }
      }
    }
  },
  security: [{ bearerAuth: [] }],
  paths: {
    "/api/mobile/auth/token": {
      post: {
        operationId: "createMobileBearerToken",
        tags: ["Mobile Auth"],
        summary: "Exchange student credentials for a bearer token.",
        description:
          "Use this endpoint first to obtain `accessToken`, then call other endpoints with `Authorization: Bearer <accessToken>`.",
        security: [],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/AuthTokenRequest" }
            }
          }
        },
        responses: {
          200: {
            description: "Token issued successfully.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/AuthTokenResponse" }
              }
            }
          },
          400: {
            description: "Bad request",
            content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } }
          },
          401: {
            description: "Invalid credentials",
            content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } }
          },
          500: {
            description: "Server error",
            content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } }
          }
        }
      }
    },
    "/api/mobile/subjects": {
      get: {
        operationId: "listSubjects",
        tags: ["Mobile Content"],
        summary: "List supported subjects for the authenticated student.",
        responses: {
          200: {
            description: "Subjects fetched successfully.",
            content: {
              "application/json": {
                schema: { type: "array", items: { $ref: "#/components/schemas/GenericSuccess" } }
              }
            }
          },
          401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          400: { description: "Bad request", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          500: { description: "Server error", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } }
        }
      }
    },
    "/api/mobile/topics": {
      get: {
        operationId: "listTopicsForStudent",
        tags: ["Mobile Content"],
        summary: "List topics by subject for the authenticated student.",
        parameters: [
          {
            name: "subject",
            in: "query",
            required: true,
            schema: { $ref: "#/components/schemas/Subject" }
          }
        ],
        responses: {
          200: { description: "Topics fetched successfully.", content: { "application/json": { schema: { type: "array", items: { $ref: "#/components/schemas/GenericSuccess" } } } } },
          400: { description: "Bad request", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } }
        }
      }
    },
    "/api/mobile/topics/{topicId}/puzzle-sets": {
      get: {
        operationId: "listPublishedPuzzleSetsForStudent",
        tags: ["Mobile Content"],
        summary: "List published puzzle sets by topic and subject (deprecated).",
        deprecated: true,
        parameters: [
          { name: "topicId", in: "path", required: true, schema: { type: "string" } },
          { name: "subject", in: "query", required: true, schema: { $ref: "#/components/schemas/Subject" } }
        ],
        responses: {
          200: { description: "Puzzle sets fetched successfully.", content: { "application/json": { schema: { type: "array", items: { $ref: "#/components/schemas/GenericSuccess" } } } } },
          400: { description: "Bad request", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          404: { description: "Topic not found", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } }
        }
      }
    },
    "/api/mobile/levels/{levelId}/puzzle-sets": {
      get: {
        operationId: "listPublishedPuzzleSetsForLevel",
        tags: ["Mobile Content"],
        summary: "List published puzzle sets by level and subject.",
        parameters: [
          { name: "levelId", in: "path", required: true, schema: { type: "string" } },
          { name: "subject", in: "query", required: true, schema: { $ref: "#/components/schemas/Subject" } }
        ],
        responses: {
          200: { description: "Puzzle sets fetched successfully.", content: { "application/json": { schema: { type: "array", items: { $ref: "#/components/schemas/GenericSuccess" } } } } },
          400: { description: "Bad request", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          404: { description: "Level not found", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } }
        }
      }
    },
    "/api/mobile/puzzle-sets/{puzzleSetId}": {
      get: {
        operationId: "getPublishedPuzzleSetForPlay",
        tags: ["Mobile Content"],
        summary: "Get one published puzzle set for gameplay.",
        parameters: [{ name: "puzzleSetId", in: "path", required: true, schema: { type: "string" } }],
        responses: {
          200: { description: "Puzzle set fetched successfully.", content: { "application/json": { schema: { $ref: "#/components/schemas/GenericSuccess" } } } },
          401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          404: { description: "Puzzle set not found", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } }
        }
      }
    },
    "/api/mobile/puzzle-sets/{puzzleSetId}/start": {
      post: {
        operationId: "markPuzzleSetStartedForStudent",
        tags: ["Mobile Progress"],
        summary: "Mark a puzzle set as started.",
        parameters: [{ name: "puzzleSetId", in: "path", required: true, schema: { type: "string" } }],
        responses: {
          200: { description: "Progress updated.", content: { "application/json": { schema: { $ref: "#/components/schemas/GenericSuccess" } } } },
          401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          404: { description: "Puzzle set not found", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } }
        }
      }
    },
    "/api/mobile/puzzle-sets/{puzzleSetId}/attempts": {
      post: {
        operationId: "submitPuzzleSetAttempt",
        tags: ["Mobile Attempts"],
        summary: "Submit puzzle set attempt results.",
        parameters: [{ name: "puzzleSetId", in: "path", required: true, schema: { type: "string" } }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { type: "object", additionalProperties: true }
            }
          }
        },
        responses: {
          200: { description: "Attempt submitted.", content: { "application/json": { schema: { $ref: "#/components/schemas/GenericSuccess" } } } },
          400: { description: "Bad request", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } }
        }
      }
    },
    "/api/mobile/attempts/{attemptId}": {
      get: {
        operationId: "getAttemptDetail",
        tags: ["Mobile Attempts"],
        summary: "Get attempt details by attempt ID.",
        parameters: [{ name: "attemptId", in: "path", required: true, schema: { type: "string" } }],
        responses: {
          200: { description: "Attempt details fetched.", content: { "application/json": { schema: { $ref: "#/components/schemas/GenericSuccess" } } } },
          401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          404: { description: "Attempt not found", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } }
        }
      }
    },
    "/api/mobile/topics/{topicId}/lessons": {
      get: {
        operationId: "listPublishedLessonsForStudent",
        tags: ["Mobile Content"],
        summary: "List published lessons by topic and subject.",
        parameters: [
          { name: "topicId", in: "path", required: true, schema: { type: "string" } },
          { name: "subject", in: "query", required: true, schema: { $ref: "#/components/schemas/Subject" } }
        ],
        responses: {
          200: { description: "Lessons fetched.", content: { "application/json": { schema: { type: "array", items: { $ref: "#/components/schemas/GenericSuccess" } } } } },
          400: { description: "Bad request", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } }
        }
      }
    },
    "/api/mobile/lessons/{lessonId}": {
      get: {
        operationId: "getPublishedLessonForStudent",
        tags: ["Mobile Content"],
        summary: "Get one published lesson for the student.",
        parameters: [{ name: "lessonId", in: "path", required: true, schema: { type: "string" } }],
        responses: {
          200: { description: "Lesson fetched.", content: { "application/json": { schema: { $ref: "#/components/schemas/GenericSuccess" } } } },
          401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          404: { description: "Lesson not found", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } }
        }
      }
    },
    "/api/mobile/lessons/{lessonId}/start": {
      post: {
        operationId: "markLessonStartedForStudent",
        tags: ["Mobile Progress"],
        summary: "Mark a lesson as started.",
        parameters: [{ name: "lessonId", in: "path", required: true, schema: { type: "string" } }],
        responses: {
          200: { description: "Progress updated.", content: { "application/json": { schema: { $ref: "#/components/schemas/GenericSuccess" } } } },
          401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } }
        }
      }
    },
    "/api/mobile/lessons/{lessonId}/attempts": {
      post: {
        operationId: "submitLessonAttempt",
        tags: ["Mobile Attempts"],
        summary: "Submit lesson attempt results.",
        parameters: [{ name: "lessonId", in: "path", required: true, schema: { type: "string" } }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { type: "object", additionalProperties: true }
            }
          }
        },
        responses: {
          200: { description: "Attempt submitted.", content: { "application/json": { schema: { $ref: "#/components/schemas/GenericSuccess" } } } },
          400: { description: "Bad request", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } }
        }
      }
    },
    "/api/mobile/reminders/lesson": {
      get: {
        operationId: "getLessonReminderSummary",
        tags: ["Mobile Content"],
        summary: "Get reminder summary for next lesson.",
        responses: {
          200: { description: "Reminder fetched.", content: { "application/json": { schema: { $ref: "#/components/schemas/GenericSuccess" } } } },
          401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } }
        }
      }
    },
    "/api/mobile/continue": {
      get: {
        operationId: "getInProgressContentForStudent",
        tags: ["Mobile Content"],
        summary: "Get in-progress lessons and puzzle sets.",
        responses: {
          200: { description: "In-progress content fetched.", content: { "application/json": { schema: { $ref: "#/components/schemas/GenericSuccess" } } } },
          401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } }
        }
      }
    },
    "/api/mobile/progress/summary": {
      get: {
        operationId: "getStudentProgressSummary",
        tags: ["Mobile Progress"],
        summary: "Get progress summary for the current student.",
        responses: {
          200: { description: "Progress summary fetched.", content: { "application/json": { schema: { $ref: "#/components/schemas/GenericSuccess" } } } },
          401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } }
        }
      }
    },
    "/api/mobile/progress/grades": {
      get: {
        operationId: "getOverallStatsByGradeForStudent",
        tags: ["Mobile Progress"],
        summary: "Get grade-level progress stats for the current student.",
        responses: {
          200: { description: "Grade stats fetched.", content: { "application/json": { schema: { $ref: "#/components/schemas/GenericSuccess" } } } },
          401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } }
        }
      }
    },
    "/api/mobile/profile": {
      get: {
        operationId: "getCurrentStudentProfile",
        tags: ["Mobile Profile"],
        summary: "Get the current student profile.",
        responses: {
          200: { description: "Profile fetched.", content: { "application/json": { schema: { $ref: "#/components/schemas/GenericSuccess" } } } },
          401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } }
        }
      },
      put: {
        operationId: "upsertCurrentStudentProfile",
        tags: ["Mobile Profile"],
        summary: "Create or update the current student profile.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                additionalProperties: true,
                properties: {
                  gradeLevel: { type: "string", enum: ["ALL", "K", "1", "2", "3", "4", "5", "6"] },
                  displayName: { type: "string" },
                  clearDisplayName: { type: "boolean" }
                },
                required: ["gradeLevel"]
              }
            }
          }
        },
        responses: {
          200: { description: "Profile updated.", content: { "application/json": { schema: { $ref: "#/components/schemas/GenericSuccess" } } } },
          400: { description: "Bad request", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          401: { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } }
        }
      }
    }
  }
} as const;

export function getMobileOpenApiSpec(serverUrl?: string) {
  const normalizedServerUrl =
    typeof serverUrl === "string" && serverUrl.trim().length > 0
      ? serverUrl.trim()
      : DEFAULT_SERVER_URL;

  return {
    ...mobileOpenApiSpecBase,
    servers: [{ url: normalizedServerUrl }]
  };
}
