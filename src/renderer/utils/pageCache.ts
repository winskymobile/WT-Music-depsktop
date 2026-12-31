// Expiration is based on fetch time, independent of how often a page is used.
export class PageCache<T> {
  private readonly pages = new Map<string, { data: T, expires: number }>()
  constructor(private readonly capacity = 32, private readonly ttl = 10 * 60 * 1000) {}

  has(key: string) {
    const page = this.pages.get(key)
    if (!page) return false
    if (page.expires > Date.now()) return true
    this.delete(key)
    return false
  }

  get(key: string) {
    const page = this.pages.get(key)
    if (!page || !this.has(key)) return
    this.delete(key)
    this.pages.set(key, page)
    return page.data
  }

  set(key: string, data: T) {
    this.delete(key)
    this.pages.set(key, { data, expires: Date.now() + this.ttl })
    if (this.pages.size > this.capacity) this.pages.delete(this.pages.keys().next().value!)
  }

  delete(key: string) {
    this.pages.delete(key)
  }
}
