/* global console, process */
import fs from "node:fs";
import path from "node:path";

const requiredPublicVars = ["EXPO_PUBLIC_CONVEX_URL"];
const localEnvPath = path.resolve(process.cwd(), ".env.local");

function readLocalEnv() {
  if (!fs.existsSync(localEnvPath)) {
    return {};
  }

  const content = fs.readFileSync(localEnvPath, "utf8");
  const parsed = {};

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }

    const equalsIndex = line.indexOf("=");
    if (equalsIndex === -1) {
      continue;
    }

    const key = line.slice(0, equalsIndex).trim();
    const value = line.slice(equalsIndex + 1).trim();
    parsed[key] = value;
  }

  return parsed;
}

const localEnv = readLocalEnv();

const missing = requiredPublicVars.filter((name) => {
  const value = process.env[name] ?? localEnv[name];
  return typeof value !== "string" || value.trim().length === 0;
});

if (missing.length > 0) {
  console.error(
    [
      "[mobile env check] Missing required environment variables:",
      ...missing.map((name) => `- ${name}`),
      "Set these in EAS project environments (development/preview/production) for cloud builds.",
      "For local development, define EXPO_PUBLIC_CONVEX_URL in apps/mobile/.env.local."
    ].join("\n")
  );
  process.exit(1);
}

console.log(
  `[mobile env check] OK: ${requiredPublicVars.join(", ")} present.`
);
