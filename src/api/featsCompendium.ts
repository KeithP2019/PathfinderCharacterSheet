export interface CompendiumFeatSummary {
  id: string
  name: string
  type: string
  source?: string | null
  tags?: string[]
}

export interface CompendiumFeatDetail {
  id: string
  sourceId: number
  name: string
  type: string
  description: string
  prerequisites?: string | null
  prerequisiteFeats?: string | null
  prerequisiteSkills?: string | null
  benefit?: string | null
  normal?: string | null
  special?: string | null
  source?: string | null
  fullText: string
  tags?: string[]
  raceName?: string | null
  note?: string | null
  goal?: string | null
  completionBenefit?: string | null
  multiples: boolean
  suggestedTraits?: string | null
}

interface FeatListResponse {
  items: CompendiumFeatSummary[]
  total: number
  limit: number
  offset: number
}

const API_URL =
  (import.meta.env.VITE_FEATS_API_URL as string | undefined)?.replace(/\/$/, '') ??
  'http://127.0.0.1:3003'

const LIST_CACHE_KEY = 'all'
const listCache = new Map<string, Promise<CompendiumFeatSummary[]>>()
const detailCache = new Map<string, Promise<CompendiumFeatDetail | null>>()

async function fetchPage(offset: number): Promise<FeatListResponse> {
  const params = new URLSearchParams({
    limit: '200',
    offset: String(offset),
  })
  const response = await fetch(`${API_URL}/feats?${params}`)
  if (!response.ok) {
    throw new Error(`Feats request failed (${response.status})`)
  }
  const data = (await response.json()) as FeatListResponse
  if (!data || !Array.isArray(data.items)) {
    throw new Error('Feats API returned invalid content')
  }
  return data
}

export function listFeats(): Promise<CompendiumFeatSummary[]> {
  const cached = listCache.get(LIST_CACHE_KEY)
  if (cached) return cached

  const request = (async () => {
    const first = await fetchPage(0)
    const items = [...first.items]
    for (let offset = first.limit; offset < first.total; offset += first.limit) {
      const page = await fetchPage(offset)
      items.push(...page.items)
    }
    return items
  })()

  listCache.set(LIST_CACHE_KEY, request)
  request.catch(() => listCache.delete(LIST_CACHE_KEY))
  return request
}

export async function getFeatDetail(id: string): Promise<CompendiumFeatDetail | null> {
  const cached = detailCache.get(id)
  if (cached) return cached

  const request = (async () => {
    try {
      const response = await fetch(`${API_URL}/feats/${encodeURIComponent(id)}`)
      if (response.status !== 200) return null

      const data = (await response.json()) as Partial<CompendiumFeatDetail> | null
      if (!isUsableFeatDetail(data)) return null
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

export function uniqueFeatTypes(feats: CompendiumFeatSummary[]): string[] {
  const seen = new Map<string, string>()
  for (const feat of feats) {
    for (const token of feat.type.split(',')) {
      const trimmed = token.trim()
      if (!isUsableTypeToken(trimmed)) continue
      const key = trimmed.toLowerCase()
      if (!seen.has(key)) seen.set(key, titleCase(trimmed))
    }
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b))
}

export function featMatchesType(feat: CompendiumFeatSummary, type: string): boolean {
  if (!type) return true
  const wanted = type.trim().toLowerCase()
  return feat.type
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .includes(wanted)
}

function isUsableFeatDetail(
  data: Partial<CompendiumFeatDetail> | null | undefined,
): data is CompendiumFeatDetail {
  return Boolean(
    data &&
      typeof data === 'object' &&
      typeof data.id === 'string' &&
      data.id.length > 0 &&
      typeof data.name === 'string' &&
      data.name.length > 0 &&
      typeof data.type === 'string' &&
      data.type.length > 0,
  )
}

function isUsableTypeToken(token: string): boolean {
  if (!token || token.length > 24) return false
  return token.split(/\s+/).length <= 2
}

function titleCase(value: string): string {
  return value.replace(/\b\w/g, (letter) => letter.toUpperCase())
}
