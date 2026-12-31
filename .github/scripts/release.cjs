const { execFileSync } = require('node:child_process')
const { createHash } = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

function inventory(tag) {
  assert.match(tag, /^v\d+\.\d+\.\d+$/)
  const win = 'WT-Music-' + tag
  const mac = 'WT-Music-' + tag.slice(1)
  const linux = 'WT-Music_' + tag.slice(1)
  const installers = ['x64', 'arm64', 'win7_x64'].map(arch => win + '-' + arch + '-Setup.exe')
  const channels = {
    'latest.yml': [installers[0]],
    'latest-linux.yml': [linux + '_x64.AppImage', linux + '_amd64.deb', mac + '.x64.rpm', linux + '_x64.pacman'],
    'latest-linux-arm64.yml': [linux + '_arm64.deb'],
    'latest-linux-arm.yml': [linux + '_armv7l.deb'],
  }
  const packages = [
    ...installers.flatMap(name => [name, name + '.blockmap']),
    ...['win_x64', 'win_arm64', 'win7_x64', 'win7_x86'].map(arch => win + '-' + arch + '-green.7z'),
    mac + '-x64.dmg', mac + '-arm64.dmg',
    ...Object.values(channels).slice(1).flat(),
  ]
  return { packages, channels }
}

function validateFiles(dir, packages) {
  assert.deepEqual(fs.readdirSync(dir).sort(), [...packages].sort(), 'Unexpected or missing release files')
  for (const name of packages) {
    const stat = fs.lstatSync(path.join(dir, name))
    assert(stat.isFile() && stat.size > 0, 'Empty or invalid file ' + name)
  }
}

function hash(file, algorithm = 'sha256') {
  return createHash(algorithm).update(fs.readFileSync(file)).digest(algorithm === 'sha512' ? 'base64' : 'hex')
}

function manifests(dir, tag, channels, date) {
  for (const [channel, names] of Object.entries(channels)) {
    const files = names.map(url => {
      const file = path.join(dir, url)
      return { url, sha512: hash(file, 'sha512'), size: fs.statSync(file).size }
    })
    // JSON is valid YAML and is accepted by electron-updater's js-yaml parser.
    const info = { version: tag.slice(1), files, path: files[0].url, sha512: files[0].sha512, releaseDate: date }
    fs.writeFileSync(path.join(dir, channel), JSON.stringify(info, null, 2) + '\n')
  }
  const sums = fs.readdirSync(dir).sort().map(name => hash(path.join(dir, name)) + '  ' + name + '\n')
  fs.writeFileSync(path.join(dir, 'SHA256SUMS.txt'), sums.join(''))
}

function publish() {
  const { RELEASE_TAG: tag, RELEASE_COMMIT: commit, GH_REPO: repo } = process.env
  const { packages, channels } = inventory(tag)
  const dir = 'packages'
  validateFiles(dir, packages)
  const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8' }).trim()
  const view = () => JSON.parse(gh('release', 'view', tag, '--json', 'isDraft,isPrerelease,assets,createdAt,targetCommitish'))
  assert.equal(gh('api', 'repos/' + repo + '/commits/refs/tags/' + tag, '--jq', '.sha'), commit)
  let release
  try {
    release = view()
  } catch {
    gh('release', 'create', tag, '--draft', '--verify-tag', '--target', commit, '--title', 'WT Music ' + tag,
      '--notes-file', 'publish/changeLog.md')
    release = view()
  }
  assert(!release.isPrerelease && release.targetCommitish === commit, 'Release does not match the verified commit')
  const existing = new Map(release.assets.map(asset => [asset.name, asset]))
  // A repair keeps every already published binary and its matching blockmap.
  for (const name of packages.filter(name => name.endsWith('.exe'))) {
    assert.equal(existing.has(name), existing.has(name + '.blockmap'), 'Incomplete installer pair: ' + name)
  }
  const keep = packages.filter(name => existing.has(name))
  if (keep.length) {
    gh('release', 'download', tag, '--dir', dir, '--clobber', ...keep.flatMap(name => ['--pattern', name]))
    for (const name of keep) assert.equal(existing.get(name).digest, 'sha256:' + hash(path.join(dir, name)), name)
  }
  manifests(dir, tag, channels, release.createdAt)
  const missing = packages.filter(name => !existing.has(name))
  if (missing.length) gh('release', 'upload', tag, ...missing.map(name => path.join(dir, name)))
  const metadata = [...Object.keys(channels), 'SHA256SUMS.txt'].map(name => path.join(dir, name))
  gh('release', 'upload', tag, '--clobber', ...metadata)
  const uploaded = new Map(view().assets.map(asset => [asset.name, asset]))
  for (const name of fs.readdirSync(dir)) {
    const asset = uploaded.get(name)
    assert.equal(asset?.state, 'uploaded', name)
    assert.equal(asset.digest, 'sha256:' + hash(path.join(dir, name)), name)
    console.log('Verified', name, asset.size)
  }
  if (release.isDraft) gh('release', 'edit', tag, '--draft=false')
}

module.exports = { inventory, validateFiles, manifests }
if (require.main === module) publish()
