import { existsSync, readFileSync } from "node:fs"
import path from "node:path"

const requiredVars = [
  "ANDROID_KEYSTORE_PATH",
  "ANDROID_KEYSTORE_PASSWORD",
  "ANDROID_KEY_ALIAS",
  "ANDROID_KEY_PASSWORD",
]

const parseEnvFile = (envFilePath) => {
  if (!existsSync(envFilePath)) {
    return {}
  }

  const content = readFileSync(envFilePath, "utf8")
  const parsed = {}
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith("#")) {
      continue
    }
    const separatorIndex = line.indexOf("=")
    if (separatorIndex <= 0) {
      continue
    }

    const key = line.slice(0, separatorIndex).trim()
    let value = line.slice(separatorIndex + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    parsed[key] = value
  }

  return parsed
}

const envFromFile = parseEnvFile(path.resolve(process.cwd(), ".env.android"))
const getSecret = (key) => {
  const fromProcess = process.env[key]
  if (typeof fromProcess === "string" && fromProcess.trim().length > 0) {
    return fromProcess.trim()
  }

  const fromFile = envFromFile[key]
  if (typeof fromFile === "string" && fromFile.trim().length > 0) {
    return fromFile.trim()
  }

  return ""
}

const missingVars = requiredVars.filter((key) => getSecret(key).length === 0)

if (missingVars.length > 0) {
  console.error("Missing required Android signing environment variables:")
  for (const key of missingVars) {
    console.error(`- ${key}`)
  }
  console.error("")
  console.error("Provide signing values in process env or apps/capacitor/.env.android before release builds.")
  console.error("Example (PowerShell):")
  console.error(
    "Get-Content .env.android | ForEach-Object { if ($_ -match '^\\s*#' -or $_ -match '^\\s*$') { return }; $pair = $_ -split '=', 2; [Environment]::SetEnvironmentVariable($pair[0], $pair[1], 'Process') }",
  )
  process.exit(1)
}
