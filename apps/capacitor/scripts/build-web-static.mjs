import { spawnSync } from "node:child_process"
import { existsSync, renameSync } from "node:fs"
import path from "node:path"

const voiceRoutePath = path.resolve(process.cwd(), "app", "api", "voice")
const temporaryVoiceRoutePath = path.resolve(process.cwd(), "app", "api", "__voice-disabled")

let routeMoved = false
if (existsSync(voiceRoutePath)) {
  renameSync(voiceRoutePath, temporaryVoiceRoutePath)
  routeMoved = true
}

const restoreRoute = () => {
  if (!routeMoved) return
  if (existsSync(temporaryVoiceRoutePath)) {
    renameSync(temporaryVoiceRoutePath, voiceRoutePath)
  }
}

try {
  const result = spawnSync("pnpm exec next build", {
    stdio: "inherit",
    shell: true,
    env: {
      ...process.env,
      NEXT_OUTPUT_MODE: "export",
    },
  })

  if (result.error) {
    console.error(result.error)
    process.exitCode = 1
  } else {
    process.exitCode = result.status ?? 1
  }
} finally {
  restoreRoute()
}
