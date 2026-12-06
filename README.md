# NitroTemplate

Starter for new [NitroUI](https://nitro-ui.com) apps: iOS and Android projects, a tab navigator, Liquid Glass, and agent skills (`.agents/skills`).

## Create an app

```sh
# GitHub template (mark this repo as a template in Settings first)
gh repo create my-app --private --template <owner>/NitroTemplate --clone
# or without GitHub
git clone --depth 1 <url> my-app && rm -rf my-app/.git && git -C my-app init

cd my-app
bun run rename --name MyApp --id com.acme.myapp --display-name "My App" --team ABCDE12345
bun install
```

`rename` updates:

| Flag                                    | Files                                                                                                          |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `--name` (`[A-Za-z][A-Za-z0-9]*`)       | `app.json`, `package.json` / `bun.lock` (kebab-case), `android/settings.gradle.kts`                            |
| `--id` (lowercase reverse-DNS)          | iOS `PRODUCT_BUNDLE_IDENTIFIER`, Android `namespace`, `applicationId`, `MainActivity.kt` package and directory |
| `--display-name` (defaults to `--name`) | `ios/NitroUI/Info.plist`, `android/.../strings.xml`                                                            |
| `--team` (optional)                     | iOS `DEVELOPMENT_TEAM`                                                                                         |

It reads the current values from those files, so it can be run again later. The Xcode project and scheme stay `NitroUI`, the CLI default.

## Develop

Requires [Bun](https://bun.com) 1.4.4 or newer as the package manager and runtime.

```sh
bun run start     # dev server
bun run ios       # build and run on iOS
bun run android   # build and run on Android
bun check         # type check
bun fmt           # format (config in bunfig.toml); bun fmt --check in CI
bun run clean     # delete git-ignored files (node_modules, .nitro, builds); --dry-run, --all also drops .env
```

`bun install` points `core.hooksPath` at `.githooks/`. The `pre-commit` hook runs `bun fmt --staged` (formats and re-stages staged files) and `bun check`; a type error blocks the commit. Bypass once with `git commit --no-verify`.

After upgrading `nitro-ui-*` packages, run `bun run nitro-ui upgrade --json` and apply any pending native migrations.

Before shipping Android, replace the debug keystore used for `release` in `android/app/build.gradle.kts`.

## In-app purchases

[RevenueCat](https://www.revenuecat.com) is wired in through the local module `Modules/Purchases` (`import { Purchases } from 'app-purchases'`), backed by `purchases-ios` (SwiftPM, `Modules/Purchases/Package.swift`) and `purchases-android` (`Modules/Purchases/android/build.gradle`).

1. Create a RevenueCat project with an App Store and a Play Store app, products, an entitlement and a current offering.
2. `cp .env.example .env` and fill in the public SDK keys (`appl_…`, `goog_…`). Set the entitlement identifier in `proEntitlement` (`src/purchases.ts`). Purchases stay disabled while a key is missing.
3. iOS: add the In-App Purchase capability to the `NitroUI` target. Android: the billing permission comes from the SDK; test with a build uploaded to a Play Console testing track.

```ts
const { current } = await Purchases.getOfferings()
const customerInfo = await Purchases.purchasePackage(current!.packages[0]) // undefined when cancelled
const isPro = customerInfo != null && hasActiveEntitlement(customerInfo, 'pro')
const remove = Purchases.addCustomerInfoListener((info) => {})
```

`src/ProScreen.tsx` shows the current offering, purchase and restore. Also available: `getCustomerInfo`, `restorePurchases`, `logIn`, `logOut`, `getAppUserId`, `setLogLevel`.

### Environment variables

The bundler inlines `process.env.NITRO_PUBLIC_*` from `.env` and `.env.local` (both git-ignored) into the JavaScript bundle; variables already set in the build environment (e.g. CI) take precedence. Only the `NITRO_PUBLIC_` prefix is inlined, because every value ships in the app. Declare new variables in `src/env.d.ts`, and restart `bun run start` after editing `.env`. This comes from a local patch to `nitro-ui-bundler` (`patches/`, applied by `bun install`); re-check it when upgrading NitroUI.

## Error reporting

[Bugsnag](https://www.bugsnag.com) is wired in through the local module `Modules/ErrorReporting` (`import { ErrorReporting } from 'app-errorreporting'`), backed by `bugsnag-cocoa` (SwiftPM) and `bugsnag-android` (`Modules/ErrorReporting/android/build.gradle`). Set `NITRO_PUBLIC_BUGSNAG_API_KEY` in `.env`; reporting stays disabled while it is missing.

- Reported automatically: native crashes, app hangs and OOMs; JavaScript errors thrown in event handlers, timers, animation frames, microtasks and native callbacks; unhandled promise rejections; render errors (`src/ErrorBoundary.tsx`, around the whole app).
- Breadcrumbs: screen changes (also set as the event context, see `recordScreenChange` in `src/errorReporting.ts`) and `console.warn`/`console.error`.
- Manual: `ErrorReporting.notify(error, { severity, context, metadata })`, `leaveBreadcrumb`, `setUser`, `setContext`.

Uncaught errors in event handlers and native callbacks reach JavaScript through a listener added to nitro-core's `GlobalErrorHandler`, and every Release build writes the JavaScript source map to `.nitro/sourcemaps/<platform>/`. Both come from local patches (`patches/`); re-check them when upgrading NitroUI.

After building the Release app you ship, upload its symbols so stack traces show original code:

```sh
bun run bugsnag:upload ios [--archive App.xcarchive | --dsym App.app.dSYM]   # JS source map + dSYMs
bun run bugsnag:upload android                                                 # JS source map + NDK symbols
```

The script reads the version from the native projects and the API key from `BUGSNAG_API_KEY` or `NITRO_PUBLIC_BUGSNAG_API_KEY`; add `--dry-run` to check it without uploading.

## Analytics

[Google Analytics (GA4)](https://firebase.google.com/docs/analytics) comes from [`nanalytics`](https://www.npmjs.com/package/nanalytics) (Firebase Analytics, linked by `nitro-ui prepare`). Analytics calls are no-ops until the Firebase config files are added:

1. Create a Firebase project with Google Analytics, and register the iOS and Android apps with the bundle ID and package name set by `rename`.
2. iOS: put `GoogleService-Info.plist` in `ios/NitroUI/` (the synchronized group adds it to the target). Android: put `google-services.json` in `android/app/`; the Google services Gradle plugin applies only when the file exists.
3. Rebuild the app.

- Screen views: `screen_view` with the route name on every screen change (`src/screenTracking.ts`). Firebase's automatic screen reporting is off in `Info.plist` and `AndroidManifest.xml`.
- Android drops the advertising ID (`AD_ID` permission removed), matching iOS, which links Firebase without IDFA support. App Tracking Transparency is not set up; see the package skill (`.agents/skills/nanalytics`) to add it.

```ts
import { logEvent, setUserId, setConsent } from 'nanalytics'

logEvent('sign_up', { method: 'apple' }) // recommended events have typed params
logEvent('plan_upgraded', { plan: 'pro' }) // custom event
setUserId('user-123') // never PII
setConsent({ analyticsStorage: false })
```

Debug: add `-FIRDebugEnabled` to the Xcode scheme's Run arguments, or `adb shell setprop debug.firebase.analytics.app <package>`, then watch Firebase console → DebugView.
