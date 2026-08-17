export type EquipmentKind = 'weapon' | 'armor' | 'gear'

export interface CompendiumEquipmentSummary {
  id: string
  name: string
  kind: EquipmentKind
  cost: string | null
  weight: string | null
  source: string | null
  subcategory: string | null
}

export interface CompendiumEquipmentDetail {
  id: string
  name: string
  kind: EquipmentKind
  url: string | null
  cost: string | null
  weight: string | null
  source: string | null
  description: string
  section: string | null
  subcategory: string | null
  properties: Record<string, unknown> | null
  proficiency: string | null
  weaponGroup: string | null
  damageSmall: string | null
  damageMedium: string | null
  critical: string | null
  range: string | null
  damageType: string | null
  special: string | null
  armorKind: string | null
  armorBonus: string | null
  maxDex: string | null
  armorCheckPenalty: string | null
  spellFailure: string | null
  speed30: string | null
  speed20: string | null
}

interface EquipmentListResponse {
  items: CompendiumEquipmentSummary[]
  total: number
  limit: number
  offset: number
}

const API_URL =
  (import.meta.env.VITE_EQUIPMENT_API_URL as string | undefined)?.replace(/\/$/, '') ??
  'http://127.0.0.1:3002'

const listCache = new Map<string, Promise<CompendiumEquipmentSummary[]>>()
const detailCache = new Map<string, Promise<CompendiumEquipmentDetail>>()

const endpoint: Record<EquipmentKind, string> = {
  weapon: 'weapons',
  armor: 'armor',
  gear: 'gear',
}

export function listEquipment(
  kind: EquipmentKind,
  query = '',
): Promise<CompendiumEquipmentSummary[]> {
  const normalizedQuery = query.trim().toLowerCase()
  const key = `${kind}:${normalizedQuery}`
  const cached = listCache.get(key)
  if (cached) return cached

  const request = (async () => {
    const params = new URLSearchParams({ limit: '200', offset: '0' })
    if (normalizedQuery) params.set('q', normalizedQuery)

    const response = await fetch(`${API_URL}/equipment/${endpoint[kind]}?${params}`)
    if (!response.ok) {
      throw new Error(`Equipment request failed (${response.status})`)
    }
    const data = (await response.json()) as EquipmentListResponse
    if (!data || !Array.isArray(data.items)) {
      throw new Error('Equipment API returned invalid content')
    }
    return data.items.sort((a, b) => a.name.localeCompare(b.name))
  })()

  listCache.set(key, request)
  request.catch(() => listCache.delete(key))
  return request
}

export async function getEquipmentDetail(
  id: string,
): Promise<CompendiumEquipmentDetail | null> {
  const cached = detailCache.get(id)
  if (cached) return cached

  try {
    const response = await fetch(`${API_URL}/equipment/${encodeURIComponent(id)}`)
    if (response.status !== 200) return null

    const data = (await response.json()) as Partial<CompendiumEquipmentDetail> | null
    if (!isUsableEquipmentDetail(data)) return null

    const detail = data as CompendiumEquipmentDetail
    detailCache.set(id, Promise.resolve(detail))
    return detail
  } catch {
    return null
  }
}

export function parseEquipmentWeight(weight: string | null): number {
  if (!weight) return 0
  const parsed = Number.parseFloat(weight.replace(/,/g, ''))
  return Number.isFinite(parsed) ? parsed : 0
}

function isUsableEquipmentDetail(
  data: Partial<CompendiumEquipmentDetail> | null | undefined,
): data is CompendiumEquipmentDetail {
  return Boolean(
    data &&
      typeof data === 'object' &&
      typeof data.id === 'string' &&
      data.id.length > 0 &&
      typeof data.name === 'string' &&
      data.name.length > 0 &&
      (data.kind === 'weapon' || data.kind === 'armor' || data.kind === 'gear'),
  )
}
