import repository from './releaseRepo.json'

const { owner, repo } = repository

export const projectUrl = `https://github.com/${owner}/${repo}`
export const releasesUrl = `${projectUrl}/releases`
export const latestReleaseApi = `https://api.github.com/repos/${owner}/${repo}/releases/latest`
export const manualUpdates = process.platform === 'darwin' || (process.platform === 'win32' && process.arch.includes('arm'))

interface Release {
  tag_name?: string
  body?: string | null
  draft?: boolean
  prerelease?: boolean
}

export const readRelease = (release: Release) => {
  const match = /^v?(\d+\.\d+\.\d+)$/.exec(release.tag_name ?? '')
  if (!match || release.draft === true || release.prerelease === true) throw new Error('Invalid WT Music release')
  return { version: match[1], releaseNotes: release.body ?? '', manual: true }
}
