// Shared, dependency-free media-provider helpers for downloader plugins.
// Public endpoints are best-effort: providers can rate-limit or change response schemas.
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)
const URL_KEYS = [
  'download_url', 'video_url', 'videoUrl', 'download', 'dl', 'hd', 'high',
  'sd', 'video', 'media_url', 'mediaUrl', 'play', 'audio', 'image', 'url', 'link'
]

export function isHttpUrl(value) {
  if (typeof value !== 'string' || value.length > 8192) return false
  try {
    const u = new URL(value)
    return (u.protocol === 'https:' || u.protocol === 'http:') &&
      !!u.hostname && !u.username && !u.password
  } catch {
    return false
  }
}

export function isSupportedMediaSource(value) {
  if (!isHttpUrl(value)) return false
  const host = new URL(value).hostname.toLowerCase().replace(/^www\./, '')
  return [
    'instagram.com', 'instagr.am', 'facebook.com', 'fb.watch',
    'youtube.com', 'youtu.be', 'threads.net', 'threads.com',
    'twitter.com', 'x.com', 'tiktok.com', 'vm.tiktok.com'
  ].some(domain => host === domain || host.endsWith(`.${domain}`))
}

export function extractMediaUrl(payload, depth = 0, seen = new Set()) {
  if (!payload || typeof payload !== 'object' || depth > 7 || seen.has(payload)) return null
  seen.add(payload)
  if (Array.isArray(payload)) {
    for (const item of payload) {
      const found = extractMediaUrl(item, depth + 1, seen)
      if (found) return found
    }
    return null
  }
  for (const key of URL_KEYS) {
    const value = payload[key]
    if (typeof value === 'string' && isHttpUrl(value)) return value
    if (Array.isArray(value) || (value && typeof value === 'object')) {
      const found = extractMediaUrl(value, depth + 1, seen)
      if (found) return found
    }
  }
  for (const [key, value] of Object.entries(payload)) {
    if (URL_KEYS.includes(key) || /thumb|avatar|profile|poster/i.test(key)) continue
    if (value && typeof value === 'object') {
      const found = extractMediaUrl(value, depth + 1, seen)
      if (found) return found
    }
  }
  return null
}

export function extractMediaType(payload, depth = 0, seen = new Set()) {
  if (!payload || typeof payload !== 'object' || depth > 6 || seen.has(payload)) return ''
  seen.add(payload)
  if (Array.isArray(payload)) {
    for (const item of payload) {
      const found = extractMediaType(item, depth + 1, seen)
      if (found) return found
    }
    return ''
  }
  for (const key of ['type', 'media_type', 'mime_type', 'mimetype']) {
    const value = payload[key]
    if (typeof value === 'string') {
      const v = value.toLowerCase()
      if (v.includes('image') || v === 'photo' || v === 'carousel_image') return 'image'
      if (v.includes('video')) return 'video'
    }
  }
  for (const value of Object.values(payload)) {
    if (value && typeof value === 'object') {
      const found = extractMediaType(value, depth + 1, seen)
      if (found) return found
    }
  }
  return ''
}

export async function getJsonWithTimeout(url, timeoutMs = 12000) {
  const response = await fetch(url, {
    headers: { accept: 'application/json', 'user-agent': 'Mozilla/5.0 KYRILLOS-MD' },
    signal: AbortSignal.timeout(timeoutMs),
    redirect: 'follow'
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const type = response.headers.get('content-type') || ''
  if (!type.includes('json')) throw new Error('Provider returned non-JSON response')
  return response.json()
}

export async function getYtDlpDirectUrl(sourceUrl, format = 'best[ext=mp4]/best') {
  if (!isSupportedMediaSource(sourceUrl)) throw new Error('رابط غير مدعوم')
  const local = process.platform === 'win32' ? 'yt-dlp.exe' : './yt-dlp'
  const binary = process.env.YT_DLP_BIN || local
  const args = ['--no-warnings', '--no-playlist', '--get-url', '-f', format, sourceUrl]
  try {
    const { stdout } = await execFileAsync(binary, args, {
      timeout: 30000,
      maxBuffer: 1024 * 1024,
      windowsHide: true
    })
    const candidate = String(stdout || '').split(/\r?\n/).map(s => s.trim()).find(isHttpUrl)
    return candidate || null
  } catch (error) {
    // If local binary is absent, try PATH once; never interpolate user input into a shell.
    if (binary !== 'yt-dlp') {
      const { stdout } = await execFileAsync('yt-dlp', args, {
        timeout: 30000, maxBuffer: 1024 * 1024, windowsHide: true
      })
      return String(stdout || '').split(/\r?\n/).map(s => s.trim()).find(isHttpUrl) || null
    }
    throw error
  }
}
