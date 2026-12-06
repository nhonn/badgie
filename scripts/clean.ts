// Removes every git-ignored file (node_modules, .nitro, nitrogen output, native build
// folders, Xcode user data, .DS_Store, ...) so the checkout matches a fresh clone.
//
//   bun run clean [--dry-run] [--all]
//
// Local configuration (.env, .env.local, android/local.properties, .codegraph) is kept
// unless --all is passed. Tracked and untracked-but-not-ignored files are never touched.
// Run `bun install` afterwards to restore dependencies and regenerate .nitro.
import { join } from 'node:path'
import { parseArgs } from 'node:util'

const root = join(import.meta.dir, '..')

const { values } = parseArgs({
  options: {
    'dry-run': { type: 'boolean', default: false },
    all: { type: 'boolean', default: false },
  },
  strict: true,
})

const keep = ['.env', '.env.local', 'android/local.properties', '.codegraph']

// Pathspec exclusions instead of `-e !pattern`: nested .gitignore files (e.g. .codegraph's)
// take precedence over command-line patterns.
const args = ['clean', '-X', '-d', values['dry-run'] ? '-n' : '-ff', '--', '.']
if (!values.all) for (const path of keep) args.push(`:(exclude,top)${path}`)

const result = Bun.spawnSync(['git', ...args], { cwd: root, stdout: 'inherit', stderr: 'inherit' })
if (result.exitCode !== 0) process.exit(result.exitCode ?? 1)

if (!values['dry-run']) console.log('Clean. Run `bun install` to restore dependencies.')
