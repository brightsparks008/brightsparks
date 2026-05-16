import { api } from "@repo/convex/api";
import { ConvexHttpClient } from "convex/browser";
import { NextRequest, NextResponse } from "next/server";
import { MobileApiError, mobileApiErrorResponse } from "@/lib/api/mobile/server";

type SignInRequestBody = {
  email?: unknown;
  password?: unknown;
};

type AuthSignInResult = {
  tokens?: {
    token: string;
    refreshToken: string;
  } | null;
  redirect?: string;
  verifier?: string;
  started?: boolean;
};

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

function getErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return "Authentication failed.";
}

function parseCredentials(body: SignInRequestBody) {
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!email) {
    throw new MobileApiError(400, "missing_email", "Field `email` is required.");
  }
  if (!password) {
    throw new MobileApiError(400, "missing_password", "Field `password` is required.");
  }

  return { email, password };
}

export async function POST(request: NextRequest) {
  try {
    let body: SignInRequestBody;
    try {
      body = (await request.json()) as SignInRequestBody;
    } catch {
      throw new MobileApiError(400, "invalid_json_body", "Request body must be valid JSON.");
    }

    const { email, password } = parseCredentials(body);

    const client = new ConvexHttpClient(getConvexUrl());

    let signInResult: AuthSignInResult;
    try {
      signInResult = (await client.action(api.auth.signIn, {
        provider: "password",
        params: {
          flow: "signIn",
          email,
          password
        },
        calledBy: "mobile-api-token-route"
      })) as AuthSignInResult;
    } catch (error) {
      const message = getErrorMessage(error);
      const normalized = message.toLowerCase();
      if (
        normalized.includes("invalid") ||
        normalized.includes("incorrect") ||
        normalized.includes("credential") ||
        normalized.includes("password") ||
        normalized.includes("sign in")
      ) {
        throw new MobileApiError(401, "invalid_credentials", "Invalid email or password.");
      }
      throw error;
    }

    const token = signInResult?.tokens?.token;
    if (!token) {
      throw new MobileApiError(
        401,
        "invalid_credentials",
        "Could not issue access token for these credentials."
      );
    }

    return NextResponse.json({
      tokenType: "Bearer",
      accessToken: token
    });
  } catch (error) {
    return mobileApiErrorResponse(error);
  }
}
