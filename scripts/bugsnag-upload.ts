// Uploads the symbol files of the latest Release build to Bugsnag, so stack traces show original code.
//
//   bun run bugsnag:upload ios [--archive path/to/App.xcarchive | --dsym path/to/App.app.dSYM] [--dry-run]
//   bun run bugsnag:upload android [--dry-run]
//
// Run it after building the Release app you ship. It uploads:
// - the JavaScript source map, which the bundler writes to .nitro/sourcemaps/<platform>/ on every Release build;
// - iOS: dSYMs from the archive or the given dSYM, else from the latest Release device build in DerivedData;
// - Android: unstripped native libraries (NDK symbols) of the release variant.
// The API key is BUGSNAG_API_KEY, else NITRO_PUBLIC_BUGSNAG_API_KEY from the environment, .env or .env.local.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { $ } from 'bun'

const root = join(import.meta.dir, '..')
const usage =
  'Usage: bun run bugsnag:upload <ios|android> [--archive path/to/App.xcarchive | --dsym path/to/App.app.dSYM] [--dry-run]'

const { values, positionals } = parseArgs({
  args: Bun.argv.slice(2),
  options: {
    archive: { type: 'string' },
    dsym: { type: 'string' },
    'dry-run': { type: 'boolean', default: false },
  },
  allowPositionals: true,
  strict: true,
})

function fail(message: string): never {
  console.error(message)
  console.error(usage)
  process.exit(1)
}

function readEnvFile(name: string): Record<string, string> {
  const path = join(root, name)
  if (!existsSync(path)) return {}
  const entries = readFileSync(path, 'utf8')
    .split(/\r?\n/)
    .map((line) => /^\s*(?:export\s+)?([A-Za-z_]\w*)\s*=\s*['"]?(.*?)['"]?\s*$/.exec(line))
    .filter((match) => match !== null)
    .map(([, key, value]) => [key!, value!])
  return Object.fromEntries(entries)
}

const platform = positionals[0]
if (positionals.length !== 1 || (platform !== 'ios' && platform !== 'android')) fail('Choose one platform.')
if (platform === 'android' && (values.archive !== undefined || values.dsym !== undefined)) {
  fail('--archive and --dsym only apply to iOS.')
}
if (values.archive !== undefined && values.dsym !== undefined) fail('Pass either --archive or --dsym.')

const env = { ...readEnvFile('.env'), ...readEnvFile('.env.local'), ...process.env }
const apiKey =
  env.BUGSNAG_API_KEY ||
  env.NITRO_PUBLIC_BUGSNAG_API_KEY ||
  fail('Set BUGSNAG_API_KEY or NITRO_PUBLIC_BUGSNAG_API_KEY.')

const sourceMaps = join(root, '.nitro', 'sourcemaps', platform)
const bundle = join(sourceMaps, 'main.js')
const sourceMap = join(sourceMaps, 'main.js.map')
if (!existsSync(bundle) || !existsSync(sourceMap)) fail(`No source map in ${sourceMaps}. Build the Release app first.`)

const cli = join(root, 'node_modules', '.bin', 'bugsnag-cli')
const common = [`--api-key=${apiKey}`, ...(values['dry-run'] ? ['--dry-run'] : [])]
const sourceMapArguments = [
  `--platform=${platform}`,
  `--bundle=${bundle}`,
  `--source-map=${sourceMap}`,
  `--project-root=${root}`,
]

if (platform === 'ios') {
  const iosDirectory = join(root, 'ios')
  const projectName = readdirSync(iosDirectory).find((entry) => entry.endsWith('.xcodeproj'))
  if (projectName === undefined) fail('No Xcode project in ios/.')
  const project = join(iosDirectory, projectName)
  const scheme = projectName.slice(0, -'.xcodeproj'.length)
  const settingsJson =
    await $`xcodebuild -showBuildSettings -json -project ${project} -scheme ${scheme} -configuration Release`
      .quiet()
      .text()
  const [{ buildSettings }]: { buildSettings: Record<string, string> }[] = JSON.parse(settingsJson)
  const versionName = buildSettings.MARKETING_VERSION ?? fail('MARKETING_VERSION is not set.')
  const bundleVersion = buildSettings.CURRENT_PROJECT_VERSION ?? fail('CURRENT_PROJECT_VERSION is not set.')

  await $`${cli} upload react-native-sourcemaps ${common} ${sourceMapArguments} --version-name=${versionName} --bundle-version=${bundleVersion}`
  if (values.archive === undefined) {
    const dsym = values.dsym ?? join(buildSettings.DWARF_DSYM_FOLDER_PATH!, buildSettings.DWARF_DSYM_FILE_NAME!)
    if (!existsSync(dsym)) fail(`No dSYM at ${dsym}. Build Release for a device, or pass --archive or --dsym.`)
    await $`${cli} upload xcode-build ${common} ${dsym}`
  } else {
    await $`${cli} upload xcode-archive ${common} ${values.archive}`
  }
} else {
  const gradle = readFileSync(join(root, 'android', 'app', 'build.gradle.kts'), 'utf8')
  const versionName = /versionName\s*=\s*"([^"]+)"/.exec(gradle)?.[1] ?? fail('No versionName in app/build.gradle.kts.')
  const versionCode = /versionCode\s*=\s*(\d+)/.exec(gradle)?.[1] ?? fail('No versionCode in app/build.gradle.kts.')

  await $`${cli} upload react-native-sourcemaps ${common} ${sourceMapArguments} --version-name=${versionName} --version-code=${versionCode}`
  const ndkVersion = /ndkVersion\s*=\s*"([^"]+)"/.exec(gradle)?.[1] ?? fail('No ndkVersion in app/build.gradle.kts.')
  const sdk = env.ANDROID_HOME ?? env.ANDROID_SDK_ROOT ?? fail('Set ANDROID_HOME to the Android SDK.')
  const ndk = env.ANDROID_NDK_ROOT ?? join(sdk, 'ndk', ndkVersion)
  await $`${cli} upload android-ndk ${common} --android-ndk-root=${ndk} --variant=release --version-name=${versionName} --version-code=${versionCode} ${join(root, 'android')}`
}
