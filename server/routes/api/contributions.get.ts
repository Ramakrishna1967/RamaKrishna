import snapshot from '../../../data/contributions-fallback.json'

interface Day {
  date: string
  count: number
  level: number
}

interface Upstream {
  total?: Record<string, number>
  contributions?: Day[]
}

interface Payload {
  year: string
  total: number
  days: Day[]
  source: 'github' | 'snapshot'
  updatedAt: string
}

const USER = 'Ramakrishna1967'
const ENDPOINT = 'https://github-contributions-api.jogruber.de/v4'
const LIVE_TTL = 6 * 60 * 60 * 1000

const cache = new Map<string, { expires: number; payload: Payload }>()
const refreshing = new Set<string>()

const YEAR = /^(last|\d{4})$/

function resolveYear(input: unknown) {
  const raw = Array.isArray(input) ? input[0] : input
  const year = typeof raw === 'string' ? raw.trim() : ''
  return YEAR.test(year) ? year : 'last'
}

function isDay(value: unknown): value is Day {
  if (!value || typeof value !== 'object') return false
  const day = value as Record<string, unknown>
  return (
    typeof day.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(day.date) &&
    typeof day.count === 'number' &&
    Number.isFinite(day.count) &&
    day.count >= 0 &&
    typeof day.level === 'number' &&
    Number.isFinite(day.level)
  )
}

function normalize(year: string, raw: unknown): Payload | null {
  if (!raw || typeof raw !== 'object') return null
  const data = raw as Upstream
  if (!Array.isArray(data.contributions)) return null
  if (!data.contributions.every(isDay)) return null

  const days = data.contributions.map((day) => ({
    date: day.date,
    count: Math.min(9999, Math.round(day.count)),
    level: Math.max(0, Math.min(4, Math.round(day.level)))
  }))

  const totals = data.total && typeof data.total === 'object' ? data.total : {}
  const declared = year === 'last' ? totals.lastYear : totals[year]
  const total =
    typeof declared === 'number' && Number.isFinite(declared)
      ? Math.max(0, Math.round(declared))
      : days.reduce((sum, day) => sum + day.count, 0)

  return {
    year,
    total,
    days,
    source: 'github',
    updatedAt: new Date().toISOString()
  }
}

function fromSnapshot(year: string): Payload | null {
  const store = snapshot as unknown as Record<string, Upstream>
  const entry = store[year] ?? (year === 'last' ? store.last : undefined)
  if (!entry) return null
  const payload = normalize(year, entry)
  return payload ? { ...payload, source: 'snapshot' } : null
}

async function fetchLive(year: string): Promise<Payload> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 6000)

  try {
    const response = await fetch(`${ENDPOINT}/${USER}?y=${encodeURIComponent(year)}`, {
      headers: { accept: 'application/json', 'user-agent': 'ramakrishna-portfolio' },
      signal: controller.signal
    })
    if (!response.ok) throw new Error(`GitHub contributions upstream returned ${response.status}`)

    const payload = normalize(year, await response.json())
    if (!payload) throw new Error('GitHub contributions upstream returned an unexpected shape')

    cache.set(year, { expires: Date.now() + LIVE_TTL, payload })
    return payload
  } finally {
    clearTimeout(timer)
  }
}

function refreshInBackground(year: string) {
  if (refreshing.has(year)) return
  refreshing.add(year)
  void fetchLive(year)
    .catch(() => undefined)
    .finally(() => refreshing.delete(year))
}

export default defineEventHandler(async (event) => {
  const year = resolveYear(getQuery(event).y)
  const cached = cache.get(year)

  if (cached && cached.expires > Date.now()) {
    setHeader(event, 'cache-control', 'public, max-age=600, s-maxage=21600, stale-while-revalidate=86400')
    setHeader(event, 'x-contributions-source', cached.payload.source)
    return cached.payload
  }

  // A committed snapshot means server render never waits on a third party.
  const snapshotPayload = fromSnapshot(year)
  if (snapshotPayload) {
    refreshInBackground(year)
    setHeader(event, 'cache-control', 'public, max-age=300, s-maxage=1800, stale-while-revalidate=86400')
    setHeader(event, 'x-contributions-source', 'snapshot')
    return snapshotPayload
  }

  try {
    const live = await fetchLive(year)
    setHeader(event, 'cache-control', 'public, max-age=600, s-maxage=21600, stale-while-revalidate=86400')
    setHeader(event, 'x-contributions-source', 'github')
    return live
  } catch {
    // Unknown year and no upstream: an honest empty graph beats a 500.
    setHeader(event, 'cache-control', 'no-store')
    setHeader(event, 'x-contributions-source', 'empty')
    return {
      year,
      total: 0,
      days: [],
      source: 'snapshot',
      updatedAt: new Date(0).toISOString()
    } satisfies Payload
  }
})
