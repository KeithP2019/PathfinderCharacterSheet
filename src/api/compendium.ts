export type SupportedSpellcastingClass = string

export interface CompendiumClassLevel {
  class: string
  level: number
}

export interface CompendiumSpellSummary {
  id: string
  name: string
  school: string
  levels: CompendiumClassLevel[]
  source: string | null
}

export interface CompendiumSpellDetail {
  id: string
  name: string
  school: string
  subschool: string | null
  descriptors: string[]
  levels: CompendiumClassLevel[]
  castingTime: string | null
  components: string | null
  range: string | null
  target: string | null
  area: string | null
  effect: string | null
  duration: string | null
  savingThrow: string | null
  spellResistance: string | null
  description: string
  source: string | null
  url: string | null
}

interface SpellListResponse {
  items: CompendiumSpellSummary[]
  total: number
  limit: number
  offset: number
}

const API_URL =
  (import.meta.env.VITE_COMPENDIUM_API_URL as string | undefined)?.replace(/\/$/, '') ??
  'http://127.0.0.1:3001'

const listCache = new Map<string, Promise<CompendiumSpellSummary[]>>()
const detailCache = new Map<string, Promise<CompendiumSpellDetail>>()

export function supportedSpellcastingClass(
  className: string,
): SupportedSpellcastingClass | null {
  const normalized = className.trim().toLowerCase()
  return normalized.length > 0 ? normalized : null
}

async function fetchPage(
  className: SupportedSpellcastingClass,
  level: number,
  offset: number,
): Promise<SpellListResponse> {
  const params = new URLSearchParams({
    class: className,
    level: String(level),
    limit: '200',
    offset: String(offset),
  })
  const response = await fetch(`${API_URL}/spells?${params}`)
  if (!response.ok) {
    throw new Error(`Compendium request failed (${response.status})`)
  }
  return response.json() as Promise<SpellListResponse>
}

export function listClassSpells(
  className: SupportedSpellcastingClass,
  level: number,
): Promise<CompendiumSpellSummary[]> {
  const key = `${className}:${level}`
  const cached = listCache.get(key)
  if (cached) return cached

  const request = (async () => {
    const first = await fetchPage(className, level, 0)
    const items = [...first.items]
    for (let offset = first.limit; offset < first.total; offset += first.limit) {
      const page = await fetchPage(className, level, offset)
      items.push(...page.items)
    }
    return items.sort((a, b) => a.name.localeCompare(b.name))
  })()

  listCache.set(key, request)
  request.catch(() => listCache.delete(key))
  return request
}

export async function getSpellDetail(id: string): Promise<CompendiumSpellDetail | null> {
  const cached = detailCache.get(id)
  if (cached) return cached

  try {
    const response = await fetch(`${API_URL}/spells/${encodeURIComponent(id)}`)
    // Anything other than a successful payload is treated as unavailable
    // (e.g. Cure Light Wounds and other incomplete API entries).
    if (response.status !== 200) return null

    const data = (await response.json()) as Partial<CompendiumSpellDetail> | null
    if (!isUsableSpellDetail(data)) return null

    const detail = data as CompendiumSpellDetail
    detailCache.set(id, Promise.resolve(detail))
    return detail
  } catch {
    return null
  }
}

function isUsableSpellDetail(
  data: Partial<CompendiumSpellDetail> | null | undefined,
): data is CompendiumSpellDetail {
  return Boolean(
    data &&
      typeof data === 'object' &&
      typeof data.id === 'string' &&
      data.id.length > 0 &&
      typeof data.name === 'string' &&
      data.name.length > 0 &&
      typeof data.school === 'string' &&
      data.school.length > 0 &&
      Array.isArray(data.descriptors) &&
      Array.isArray(data.levels) &&
      typeof data.description === 'string' &&
      data.description.trim().length > 0,
  )
}
