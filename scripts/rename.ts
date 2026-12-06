// Renames the app created from this template.
//
//   bun run rename --name MyApp --id com.acme.myapp [--display-name "My App"] [--team ABCDE12345]
//
// Current values are read from the project files, so the script can be re-run.
import { mkdir, readdir, rename, rmdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { parseArgs } from 'node:util'

const root = join(import.meta.dir, '..')

const { values } = parseArgs({
  options: {
    name: { type: 'string' },
    id: { type: 'string' },
    'display-name': { type: 'string' },
    team: { type: 'string' },
  },
  strict: true,
})

function fail(message: string): never {
  console.error(message)
  console.error('Usage: bun run rename --name MyApp --id com.acme.myapp [--display-name "My App"] [--team ABCDE12345]')
  process.exit(1)
}

const name = values.name ?? fail('Missing --name.')
const id = values.id ?? fail('Missing --id.')
const displayName = values['display-name'] ?? name
const team = values.team

// Same rules the NitroUI CLI applies when it creates the native projects.
if (!/^[A-Za-z][A-Za-z0-9]*$/.test(name)) fail(`--name must match [A-Za-z][A-Za-z0-9]*: ${name}`)
if (!/^[a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*)+$/.test(id))
  fail(`--id must be a lowercase reverse-DNS identifier valid on Android: ${id}`)
if (team !== undefined && !/^[A-Z0-9]{10}$/.test(team)) fail(`--team must be a 10-character Apple team ID: ${team}`)

const xmlDisplayName = displayName.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
// Android string resources additionally treat backslashes and quotes as escapes.
const androidDisplayName = xmlDisplayName.replaceAll('\\', '\\\\').replaceAll("'", "\\'").replaceAll('"', '\\"')
const packageName = name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()

async function edit(file: string, replacements: [RegExp, string][]) {
  const path = join(root, file)
  const before = await Bun.file(path).text()
  let after = before
  for (const [pattern, replacement] of replacements) {
    if (after.search(pattern) === -1) fail(`${file}: expected ${pattern} not found. Was the file edited by hand?`)
    after = after.replace(pattern, () => replacement)
  }
  if (after !== before) await Bun.write(path, after)
}

// Android package directory has to move with the namespace.
const gradlePath = 'android/app/build.gradle.kts'
const gradle = await Bun.file(join(root, gradlePath)).text()
const oldNamespace = gradle.match(/namespace = "([^"]+)"/)?.[1] ?? fail(`${gradlePath}: namespace not found.`)

await edit('package.json', [[/"name": "[^"]*"/, `"name": "${packageName}"`]])
await edit('bun.lock', [[/"": \{\s*"name": "[^"]*"/, `"": {\n      "name": "${packageName}"`]])
await edit('app.json', [[/"name": "[^"]*"/, `"name": "${name}"`]])
await edit('ios/NitroUI/Info.plist', [
  [
    /<key>CFBundleDisplayName<\/key>\s*<string>[^<]*<\/string>/,
    `<key>CFBundleDisplayName</key>\n\t<string>${xmlDisplayName}</string>`,
  ],
])
await edit('ios/NitroUI.xcodeproj/project.pbxproj', [
  [/PRODUCT_BUNDLE_IDENTIFIER = [^;]+;/g, `PRODUCT_BUNDLE_IDENTIFIER = ${id};`],
  ...(team === undefined ? [] : [[/DEVELOPMENT_TEAM = [^;]+;/g, `DEVELOPMENT_TEAM = ${team};`] as [RegExp, string]]),
])
await edit('android/settings.gradle.kts', [[/rootProject\.name = "[^"]*"/, `rootProject.name = "${name}"`]])
await edit(gradlePath, [
  [/namespace = "[^"]+"/, `namespace = "${id}"`],
  [/applicationId = "[^"]+"/, `applicationId = "${id}"`],
])
await edit('android/app/src/main/res/values/strings.xml', [
  [/<string name="app_name">[^<]*<\/string>/, `<string name="app_name">${androidDisplayName}</string>`],
])

const javaRoot = join(root, 'android/app/src/main/java')
const oldDirectory = join(javaRoot, ...oldNamespace.split('.'))
const newDirectory = join(javaRoot, ...id.split('.'))
if (oldDirectory !== newDirectory) {
  await mkdir(newDirectory, { recursive: true })
  for (const entry of await readdir(oldDirectory)) {
    if (entry.endsWith('.kt') || entry.endsWith('.java')) {
      const source = await Bun.file(join(oldDirectory, entry)).text()
      await Bun.write(join(newDirectory, entry), source.replace(`package ${oldNamespace}`, `package ${id}`))
      await Bun.file(join(oldDirectory, entry)).delete()
    } else {
      await rename(join(oldDirectory, entry), join(newDirectory, entry))
    }
  }
  // Remove the old package directories that are now empty.
  for (let directory = oldDirectory; directory !== javaRoot; directory = dirname(directory)) {
    if ((await readdir(directory)).length > 0) break
    await rmdir(directory)
  }
} else {
  await edit(join('android/app/src/main/java', ...id.split('.'), 'MainActivity.kt'), [
    [/package [\w.]+/, `package ${id}`],
  ])
}

console.log(`Renamed to ${name} (${id}), display name "${displayName}"${team === undefined ? '' : `, team ${team}`}.`)
console.log('Next: bun install')
