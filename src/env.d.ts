// The bundler inlines `NITRO_PUBLIC_*` variables from `.env` (see .env.example). They ship in the bundle; never put secrets here.
declare const process: {
  env: {
    readonly NITRO_PUBLIC_REVENUECAT_IOS_API_KEY?: string
    readonly NITRO_PUBLIC_REVENUECAT_ANDROID_API_KEY?: string
    readonly NITRO_PUBLIC_REVENUECAT_TEST_STORE_API_KEY?: string
    readonly NITRO_PUBLIC_BUGSNAG_API_KEY?: string
  }
}
