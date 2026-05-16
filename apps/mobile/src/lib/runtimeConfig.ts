const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL?.trim() ?? "";

export function getConvexUrl(): string | null {
  return convexUrl.length > 0 ? convexUrl : null;
}

export function getConvexSetupMessage(): string {
  return "Set EXPO_PUBLIC_CONVEX_URL in apps/mobile/.env.local for local development, and in EAS environment variables for cloud builds.";
}
