const path = require('node:path')
const { spawnSync } = require('node:child_process')

const projectRoot = path.resolve(__dirname, '..')
const requestedTarget = process.argv[2]
const isDryRun = process.argv.includes('--dry-run')
const targets = requestedTarget === 'both'
  ? ['x64', 'arm64']
  : requestedTarget === 'x64' || requestedTarget === 'arm64'
    ? [requestedTarget]
    : null

if (!targets) {
  console.error('Usage: node build-config/build-pack-mac.js <x64|arm64|both>')
  process.exit(2)
}

const run = (command, args) => {
  if (isDryRun) {
    console.log([command, ...args].join(' '))
    return
  }

  const result = spawnSync(command, args, {
    cwd: projectRoot,
    env: process.env,
    stdio: 'inherit',
  })

  if (result.error) {
    console.error(result.error)
    process.exit(1)
  }
  if (result.status !== 0) process.exit(result.status ?? 1)
}

// Build the production main, renderer, lyric, and renderer-script bundles from source
// before electron-builder reads dist. For the dual-architecture command this is done
// exactly once because both targets consume the same app resources.
run(process.execPath, ['build-config/pack.js'])

for (const arch of targets) {
  run(process.execPath, ['build-config/build-pack.js', 'target=mac', `arch=${arch}`, 'type=dmg'])
}
