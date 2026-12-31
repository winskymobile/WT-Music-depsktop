interface SearchState<T> {
  key: string | null
  list: T[]
  total: number
  noItemLabel: string
  failed?: boolean
}

// A repeated query can have the same cache key as an earlier, still pending request.
const pending = new WeakMap<object, symbol>()

const withTimeout = async<R>(fetchSource: () => Promise<R>, timeout: number) => {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      fetchSource(),
      new Promise<never>((resolve, reject) => {
        timer = setTimeout(() => { reject(new Error('Search timeout')) }, timeout)
      }),
    ])
  } finally {
    clearTimeout(timer)
  }
}

export const requestSearch = async<T, R>(
  state: SearchState<T>,
  key: string,
  sources: LX.OnlineSource[],
  fetchSource: (source: LX.OnlineSource) => Promise<R>,
  applyResults: (results: R[]) => T[],
  timeout = 15000,
): Promise<T[]> => {
  if (state.key === key && state.list.length && !pending.has(state)) return state.list
  const token = Symbol('search')
  pending.set(state, token)
  state.key = key
  state.failed = false
  state.noItemLabel = window.i18n.t('list__loading')
  state.list = []
  state.total = 0
  const responses = await Promise.allSettled(sources.map(async source => withTimeout(async() => fetchSource(source), timeout)))
  if (pending.get(state) !== token || state.key !== key) return []
  pending.delete(state)
  const results = responses.flatMap(response => response.status === 'fulfilled' ? [response.value] : [])
  if (!results.length) {
    state.failed = true
    state.noItemLabel = window.i18n.t('lx_ui_search_failed')
    return []
  }
  const list = applyResults(results)
  state.noItemLabel = list.length ? '' : window.i18n.t('lx_ui_search_empty')
  return list
}
