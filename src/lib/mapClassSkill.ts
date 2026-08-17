import { SKILLS } from '../data/skills'

/** Normalize messy API class-skill tokens for comparison. */
export function normalizeSkillToken(value: string): string {
  return value
    .toLowerCase()
    .replace(/[._]+/g, ' ')
    .replace(/[^a-z0-9()\s-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function toKebab(value: string): string {
  return normalizeSkillToken(value)
    .replace(/[()]/g, ' ')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

/**
 * Map an API classSkills string onto a local skill id from `src/data/skills.ts`.
 * Returns null when no reasonable match exists.
 */
export function mapClassSkillToId(apiName: string): string | null {
  const normalized = normalizeSkillToken(apiName)
  if (!normalized) return null

  const kebab = toKebab(normalized)
  const byId = SKILLS.find((skill) => skill.id === kebab)
  if (byId) return byId.id

  const byName = SKILLS.find(
    (skill) => normalizeSkillToken(skill.name) === normalized,
  )
  if (byName) return byName.id

  // Tolerate trailing punctuation / slight wording drift via kebab equality on names.
  const byNameKebab = SKILLS.find((skill) => toKebab(skill.name) === kebab)
  if (byNameKebab) return byNameKebab.id

  return null
}

export function mapClassSkillsToIds(apiNames: string[]): string[] {
  const ids = new Set<string>()
  for (const name of apiNames) {
    const id = mapClassSkillToId(name)
    if (id) ids.add(id)
  }
  return [...ids]
}
