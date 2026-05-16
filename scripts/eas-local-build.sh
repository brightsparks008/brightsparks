#!/usr/bin/env bash
set -euo pipefail

root_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
mobile_dir="$root_dir/apps/mobile"
cd "$mobile_dir"

if ! command -v pnpm >/dev/null 2>&1; then
  if ! command -v corepack >/dev/null 2>&1; then
    echo "pnpm is required for this monorepo, and corepack is not available."
    echo "Install pnpm globally, or install a Node.js version with corepack."
    exit 1
  fi

  corepack_bin_dir="${COREPACK_BIN_DIR:-$HOME/.local/bin}"
  mkdir -p "$corepack_bin_dir"
  corepack enable --install-directory "$corepack_bin_dir"
  export PATH="$corepack_bin_dir:$PATH"
fi

if ! command -v pnpm >/dev/null 2>&1; then
  echo "pnpm is still unavailable after corepack setup."
  exit 1
fi

# Local Android builds require SDK env vars. Try common SDK install locations.
if [ -z "${ANDROID_HOME:-}" ] || [ ! -d "${ANDROID_HOME:-}" ]; then
  for sdk_dir in \
    "$HOME/Library/Android/sdk" \
    "$HOME/Android/Sdk" \
    "/usr/local/share/android-sdk"
  do
    if [ -d "$sdk_dir" ]; then
      export ANDROID_HOME="$sdk_dir"
      export ANDROID_SDK_ROOT="$sdk_dir"
      export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
      echo "Using Android SDK at $ANDROID_HOME"
      break
    fi
  done
fi

# Local Android builds require Java/Gradle. Fall back to a user-space JDK if present.
if ! java -version >/dev/null 2>&1; then
  jdk_home_default="$HOME/.jdks/temurin17/Contents/Home"
  if [ -x "$jdk_home_default/bin/java" ]; then
    export JAVA_HOME="$jdk_home_default"
    export PATH="$JAVA_HOME/bin:$PATH"
    echo "Using local JDK at $JAVA_HOME"
  else
    echo "Java runtime not found."
    echo "Install a JDK (17+) or place one at $jdk_home_default."
    exit 1
  fi
fi

exec eas build --local "$@"
