# Changelog

## Unreleased

### Added

- Google Analytics (GA4) through [`nanalytics`](https://www.npmjs.com/package/nanalytics) 0.1.0: a `screen_view` on every screen change, Firebase's automatic screen reporting turned off, and no Android advertising ID. Analytics calls are no-ops until `GoogleService-Info.plist` (`ios/NitroUI/`) and `google-services.json` (`android/app/`) are added; see README → Analytics.

### Changed

- Screen tracking moved from `src/errorReporting.ts` to `src/screenTracking.ts`, which also logs analytics; `errorReporting.ts` exports `recordScreenChange` for the breadcrumb and context.
