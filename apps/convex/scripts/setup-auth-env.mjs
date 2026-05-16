import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { exportJWK, exportPKCS8, generateKeyPair } from "jose";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const packageDir = path.resolve(scriptDir, "..");
const convexCli = path.resolve(packageDir, "..", "..", "node_modules", "convex", "bin", "main.js");

if (!existsSync(convexCli)) {
  throw new Error(`Convex CLI not found at ${convexCli}`);
}

async function generateAuthKeys() {
  const keys = await generateKeyPair("RS256");
  const privateKey = (await exportPKCS8(keys.privateKey))
    .trimEnd()
    .replace(/\n/g, " ");
  const publicKey = await exportJWK(keys.publicKey);

  return {
    privateKey,
    jwks: JSON.stringify({ keys: [{ use: "sig", ...publicKey }] }),
  };
}

function setConvexEnvVar(name, value) {
  execFileSync(process.execPath, [convexCli, "env", "set", name], {
    cwd: packageDir,
    input: value,
    stdio: ["pipe", "inherit", "inherit"],
  });
}

const siteUrlIndex = process.argv.indexOf("--site-url");
const siteUrl = siteUrlIndex >= 0 ? process.argv[siteUrlIndex + 1] : undefined;

if (siteUrlIndex >= 0 && !siteUrl) {
  throw new Error("Missing value after --site-url.");
}

const { privateKey, jwks } = await generateAuthKeys();

setConvexEnvVar("JWT_PRIVATE_KEY", privateKey);
setConvexEnvVar("JWKS", jwks);

if (siteUrl) {
  setConvexEnvVar("SITE_URL", siteUrl);
  setConvexEnvVar("CONVEX_SITE_URL", siteUrl);
}

console.log(
  siteUrl
    ? `Configured Convex auth env vars: JWT_PRIVATE_KEY, JWKS, SITE_URL=${siteUrl}, CONVEX_SITE_URL=${siteUrl}`
    : "Configured Convex auth env vars: JWT_PRIVATE_KEY, JWKS",
);
