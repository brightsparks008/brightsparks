# Android Release Runbook (Capacitor)

This project builds a static Next.js export and packages it as a native Android app with Capacitor.

Env convention:
- `.env` is for app/runtime variables.
- `.env.android` is only for Android signing/build variables.

## Prerequisites

- Node.js + pnpm installed
- Android Studio installed (SDK + platform tools)
- Java JDK 17+ installed and available in `PATH`

## 1) Configure signing variables

Copy `.env.android.example` to `.env.android` and fill in values:

```powershell
Copy-Item .env.android.example .env.android
```

Set values in `.env.android`:

- `ANDROID_KEYSTORE_PATH`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

Load variables into the current PowerShell session:

```powershell
Get-Content .env.android | ForEach-Object {
  if ($_ -match '^\s*#' -or $_ -match '^\s*$') { return }
  $pair = $_ -split '=', 2
  [Environment]::SetEnvironmentVariable($pair[0], $pair[1], 'Process')
}
```

Release scripts now validate these variables before Gradle runs and fail fast with guidance when values are missing.

## 2) Generate an upload keystore (once)

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\generate-android-keystore.ps1
```

This creates the keystore at `%USERPROFILE%\.keystores\brightsparks-upload.jks` by default.

## 3) Build Android artifacts

From repo root:

```powershell
pnpm --filter @repo/capacitor android:release:apk
pnpm --filter @repo/capacitor android:release:aab
```

Artifacts:

- APK: `android/app/build/outputs/apk/release/app-release.apk`
- AAB: `android/app/build/outputs/bundle/release/app-release.aab`

## 4) Local testing checklist

- Install APK and verify app launches
- Verify complete gameplay loop works
- Enable airplane mode and relaunch app (offline check)
- Verify audio feedback triggers on tap/correct/incorrect answers

## 5) Play Store submission checklist

- Create app in Play Console with package `com.brightsparks.android`
- Enroll in Play App Signing
- Upload `app-release.aab`
- Complete Data Safety + Content Rating + Target Audience declarations
- Fill store listing assets and roll out first to internal testing

## Version bump checklist

- Update version name/code in `android/app/build.gradle`
- Rebuild APK/AAB
- Upload new AAB to Play Console track
