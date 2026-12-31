// A manifest describes the script. Only fetch its target after the user has
// reviewed the actual URL. Do not follow nested manifests.
export function sourceURL(value, httpsOnly = false) {
  if (typeof value !== 'string' || !/^https?:\/\//i.test(value)) return
  try {
    const url = new URL(value)
    if (url.username || url.password || (httpsOnly && url.protocol !== 'https:')) return
    return url
  } catch {}
}

function metadata(info) {
  const field = key => typeof info[key] === 'string' ? info[key].trim() : ''
  return { name: field('name'), version: field('version'), author: field('author') }
}

export function readScript(body, invalidMessage) {
  const script = typeof body === 'string' ? body.trimStart() : ''
  const header = /^\/\*[\s\S]+?\*\//.exec(script)?.[0]
  if (!header) throw new Error(invalidMessage)
  const entries = [...header.matchAll(/^\s*\*\s*@(name|author|version)\s+(.+)$/gm)]
  return { script, ...metadata(Object.fromEntries(entries.map(([, k, v]) => [k, v]))) }
}

export function previewSource(body, url, invalidMessage) {
  if (typeof body === 'string' && body.trimStart().startsWith('{')) {
    try {
      body = JSON.parse(body)
    } catch {}
  }
  if (Array.isArray(body?.plugins)) {
    const [plugin] = body.plugins
    const target = sourceURL(plugin?.url, true)
    if (body.plugins.length !== 1 || !target) throw new Error(invalidMessage)
    return { url: target, ...metadata(plugin) }
  }
  return { url, ...readScript(body, invalidMessage) }
}
