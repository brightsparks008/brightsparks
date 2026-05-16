# brightsparks-kids
C:\sites\brightsparks-kids\android\app\build\outputs\apk\release\


This is a [Next.js](https://nextjs.org) project bootstrapped with [v0](https://v0.app).

## Built with v0

This repository is linked to a [v0](https://v0.app) project. You can continue developing by visiting the link below -- start new chats to make changes, and v0 will push commits directly to this repo. Every merge to `main` will automatically deploy.

[Continue working on v0 →](https://v0.app/chat/projects/prj_h41M1YlfEZSRht781GrI86O2gHu3)

## Getting Started

Run this app from the monorepo root:

```bash
pnpm dev:capacitor
```

Or from this app folder directly:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

## Environment Files

This app uses a two-file env split:

- `.env`: app/runtime values used by Next.js and API routes.
- `.env.android`: Android signing values only (keystore and passwords).

### Runtime vars (`.env`)

Copy `.env.example` to `.env` and set:

- Runtime values used by this app.

### Android signing vars (`.env.android`)

Copy `.env.android.example` to `.env.android` and set:

- `ANDROID_KEYSTORE_PATH`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

## Android (APK/AAB via Capacitor)

See [docs/android-release.md](docs/android-release.md) for full setup and release commands.

## Learn More

To learn more, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.
- [v0 Documentation](https://v0.app/docs) - learn about v0 and how to use it.

<a href="https://v0.app/chat/api/kiro/clone/rickyblazzesystems/brightsparks-kids" alt="Open in Kiro"><img src="https://pdgvvgmkdvyeydso.public.blob.vercel-storage.com/open%20in%20kiro.svg?sanitize=true" /></a>
