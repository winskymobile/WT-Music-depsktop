export const artworkBackground = (url?: string | null) => url
  ? 'url(' + JSON.stringify(url) + ')'
  : undefined

export const formatDesktopTime = (seconds: number) => {
  const value = Math.max(0, Math.floor(seconds || 0))
  return String(Math.floor(value / 60)).padStart(2, '0') + ':' + String(value % 60).padStart(2, '0')
}
