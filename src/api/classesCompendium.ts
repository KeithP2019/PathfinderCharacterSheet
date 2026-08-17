import type {
  ClassDefinition,
  ClassListResponse,
  ClassSummary,
} from '../types/compendium/classes'

const API_URL =
  (import.meta.env.VITE_CLASSES_API_URL as string | undefined)?.replace(/\/$/, '') ??
  'http://127.0.0.1:3004'

const LIST_CACHE_KEY = 'all'
const listCache = new Map<string, Promise<ClassSummary[]>>()
const detailCache = new Map<string, Promise<ClassDefinition | null>>()

/** Last successfully loaded catalog kept for offline fallback within the session. */
let lastKnownCatalog: ClassSummary[] | null = null

async function fetchPage(offset: number): Promise<ClassListResponse> {
  const params = new URLSearchParams({
    limit: '200',
    offset: String(offset),
  })
  const response = await fetch(`${API_URL}/classes?${params}`)
  if (!response.ok) {
    throw new Error(`Classes request failed (${response.status})`)
  }
  const data = (await response.json()) as ClassListResponse
  if (!data || !Array.isArray(data.items)) {
    throw new Error('Classes API returned invalid content')
  }
  return data
}

export function listClasses(): Promise<ClassSummary[]> {
  const cached = listCache.get(LIST_CACHE_KEY)
  if (cached) return cached

  const request = (async () => {
    const first = await fetchPage(0)
    const items = [...first.items]
    for (let offset = first.limit; offset < first.total; offset += first.limit) {
      const page = await fetchPage(offset)
      items.push(...page.items)
    }
    lastKnownCatalog = items
    return items
  })()

  listCache.set(LIST_CACHE_KEY, request)
  request.catch(() => listCache.delete(LIST_CACHE_KEY))
  return request
}

/** Returns the last successfully fetched catalog, if any (session memory only). */
export function getLastKnownClassCatalog(): ClassSummary[] | null {
  return lastKnownCatalog
}

export async function getClassDefinition(id: string): Promise<ClassDefinition | null> {
  const cached = detailCache.get(id)
  if (cached) return cached

  const request = (async () => {
    try {
      const response = await fetch(`${API_URL}/classes/${encodeURIComponent(id)}`)
      if (response.status !== 200) return null

      const data = (await response.json()) as Partial<ClassDefinition> | null
      if (!isUsableClassDefinition(data)) return null
      return data
    } catch {
      return null
    }
  })()

  detailCache.set(id, request)
  const detail = await request
  if (!detail) detailCache.delete(id)
  return detail
}

export async function getClassDefinitions(
  ids: string[],
): Promise<Map<string, ClassDefinition>> {
  const unique = [...new Set(ids.filter(Boolean))]
  const entries = await Promise.all(
    unique.map(async (id) => {
      const def = await getClassDefinition(id)
      return def ? ([id, def] as const) : null
    }),
  )
  return new Map(entries.filter((entry): entry is readonly [string, ClassDefinition] => Boolean(entry)))
}

function isUsableClassDefinition(
  data: Partial<ClassDefinition> | null | undefined,
): data is ClassDefinition {
  return Boolean(
    data &&
      typeof data === 'object' &&
      typeof data.id === 'string' &&
      data.id.length > 0 &&
      typeof data.name === 'string' &&
      data.name.length > 0 &&
      typeof data.hitDie === 'number' &&
      Array.isArray(data.levels),
  )
}
