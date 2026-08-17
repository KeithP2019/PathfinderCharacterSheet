import type {
  AbilityAdjustments,
  AbilityName,
  AbilityScores,
  ArmorClassBreakdown,
  Character,
  ClassChoices,
  ClassLevelEntry,
  CreateCharacterInput,
  FavoredClassBenefit,
  SpellSlots,
} from '../types/character'
import {
  LEGACY_CLASS_NAME_TO_ID,
  LEGACY_PLAYABLE_CLASSES,
} from '../types/character'

/** Pathfinder 1e medium XP progression (thresholds to reach each level). */
export const XP_THRESHOLDS: number[] = [
  0, // level 1
  2_000,
  5_000,
  9_000,
  15_000,
  23_000,
  35_000,
  51_000,
  75_000,
  105_000,
  155_000,
  220_000,
  315_000,
  445_000,
  635_000,
  890_000,
  1_300_000,
  1_800_000,
  2_550_000,
  3_600_000, // level 20
]

/** Offline fallback hit dice for legacy / unknown classes. */
export const CLASS_HIT_DIE: Record<string, number> = {
  barbarian: 12,
  fighter: 10,
  wizard: 6,
  sorcerer: 6,
  cleric: 8,
  Barbarian: 12,
  Fighter: 10,
  Wizard: 6,
  Sorcerer: 6,
  Cleric: 8,
}

export const ABILITY_LABELS: Record<AbilityName, string> = {
  strength: 'STR',
  dexterity: 'DEX',
  constitution: 'CON',
  intelligence: 'INT',
  wisdom: 'WIS',
  charisma: 'CHA',
}

export const ABILITY_NAMES: AbilityName[] = [
  'strength',
  'dexterity',
  'constitution',
  'intelligence',
  'wisdom',
  'charisma',
]

export function abilityModifier(score: number): number {
  return Math.floor((score - 10) / 2)
}

export function formatModifier(mod: number): string {
  return mod >= 0 ? `+${mod}` : `${mod}`
}

export function blankAbilityAdjustments(): AbilityAdjustments {
  return {
    strength: 0,
    dexterity: 0,
    constitution: 0,
    intelligence: 0,
    wisdom: 0,
    charisma: 0,
  }
}

export function effectiveAbilityScore(character: Character, name: AbilityName): number {
  const base = character.abilities[name]
  const adj = character.abilityAdjustments?.[name] ?? 0
  return Math.min(45, Math.max(1, base + adj))
}

export function baseAbilityModifier(character: Character, name: AbilityName): number {
  return abilityModifier(character.abilities[name])
}

export function effectiveAbilityModifier(character: Character, name: AbilityName): number {
  return abilityModifier(effectiveAbilityScore(character, name))
}

export function totalArmorClass(ac: ArmorClassBreakdown): number {
  return (
    10 +
    ac.armor +
    ac.shield +
    ac.dex +
    ac.natural +
    ac.deflection +
    ac.dodge +
    ac.misc
  )
}

export function touchArmorClass(ac: ArmorClassBreakdown): number {
  return 10 + ac.dex + ac.deflection + ac.dodge + ac.misc
}

export function flatFootedArmorClass(ac: ArmorClassBreakdown): number {
  return 10 + ac.armor + ac.shield + ac.natural + ac.deflection + ac.misc
}

export function xpForLevel(level: number): number {
  const idx = Math.min(Math.max(level, 1), 20) - 1
  return XP_THRESHOLDS[idx] ?? 0
}

export function levelFromXp(xp: number): number {
  let level = 1
  for (let i = 1; i < XP_THRESHOLDS.length; i++) {
    if (xp >= XP_THRESHOLDS[i]!) level = i + 1
    else break
  }
  return Math.min(level, 20)
}

export function xpToNextLevel(level: number, xp: number): number | null {
  if (level >= 20) return null
  return Math.max(0, xpForLevel(level + 1) - xp)
}

export function nextLevelXpThreshold(level: number): number | null {
  if (level >= 20) return null
  return xpForLevel(level + 1)
}

export function slugifyClassId(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function titleCaseClassName(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return 'Adventurer'
  if (trimmed.includes(' ') || /[A-Z]/.test(trimmed)) return trimmed
  return trimmed
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export type ClassIdentity = { classId: string; className: string }

/**
 * Resolve a class id + display name from legacy saved strings or catalog picks.
 * Catalog match (case-insensitive name or exact id) wins when provided.
 */
export function resolveClassIdentity(
  value: string | undefined | null,
  catalog?: Array<{ id: string; name: string }> | null,
  explicitId?: string | null,
): ClassIdentity {
  if (explicitId && explicitId.trim()) {
    const id = slugifyClassId(explicitId)
    const fromCatalog = catalog?.find((entry) => entry.id === id)
    if (fromCatalog) return { classId: fromCatalog.id, className: fromCatalog.name }
    return {
      classId: id,
      className: value?.trim() ? titleCaseClassName(value) : titleCaseClassName(id),
    }
  }

  const raw = (value ?? '').trim()
  if (!raw) return { classId: 'fighter', className: 'Fighter' }

  if (catalog && catalog.length > 0) {
    const byId = catalog.find((entry) => entry.id === slugifyClassId(raw))
    if (byId) return { classId: byId.id, className: byId.name }
    const byName = catalog.find(
      (entry) => entry.name.toLowerCase() === raw.toLowerCase(),
    )
    if (byName) return { classId: byName.id, className: byName.name }
  }

  const legacyId = LEGACY_CLASS_NAME_TO_ID[raw.toLowerCase()]
  if (legacyId) {
    return { classId: legacyId, className: titleCaseClassName(legacyId) }
  }

  const slug = slugifyClassId(raw)
  return {
    classId: slug || 'fighter',
    className: titleCaseClassName(raw || slug || 'fighter'),
  }
}

/** @deprecated Prefer resolveClassIdentity. */
export function isPlayableClass(value: string): boolean {
  return (LEGACY_PLAYABLE_CLASSES as readonly string[]).includes(value)
}

/** @deprecated Prefer resolveClassIdentity. */
export function resolvePlayableClass(value: string | undefined | null): string {
  return resolveClassIdentity(value).className
}

export function classHitDie(
  classIdOrName: string,
  hitDieByClassId?: Map<string, number> | Record<string, number>,
): number {
  const id = slugifyClassId(classIdOrName)
  if (hitDieByClassId instanceof Map) {
    const fromMap = hitDieByClassId.get(id)
    if (typeof fromMap === 'number') return fromMap
  } else if (hitDieByClassId && typeof hitDieByClassId[id] === 'number') {
    return hitDieByClassId[id]!
  }
  return CLASS_HIT_DIE[id] ?? CLASS_HIT_DIE[classIdOrName] ?? 8
}

export function formatHitDie(
  classIdOrName: string,
  hitDieByClassId?: Map<string, number> | Record<string, number>,
): string {
  return `d${classHitDie(classIdOrName, hitDieByClassId)}`
}

/** Highest-level spellcasting class among class history, if any (legacy whitelist). */
export function primarySpellcastingClass(
  classLevels: ClassLevelEntry[],
): 'wizard' | 'sorcerer' | 'cleric' | null {
  const counts: Record<'wizard' | 'sorcerer' | 'cleric', number> = {
    wizard: 0,
    sorcerer: 0,
    cleric: 0,
  }
  for (const entry of classLevels) {
    const key = (entry.classId || entry.className).toLowerCase()
    if (key === 'wizard' || key === 'sorcerer' || key === 'cleric') {
      counts[key] += 1
    }
  }
  let best: 'wizard' | 'sorcerer' | 'cleric' | null = null
  let bestCount = 0
  for (const name of ['wizard', 'sorcerer', 'cleric'] as const) {
    if (counts[name] > bestCount) {
      best = name
      bestCount = counts[name]
    }
  }
  return best
}

/** Average hit points for a class level: floor(HD / 2) + 1. */
export function defaultHitPointsForClass(
  classIdOrName: string,
  hitDieByClassId?: Map<string, number> | Record<string, number>,
): number {
  return Math.floor(classHitDie(classIdOrName, hitDieByClassId) / 2) + 1
}

export function preferredClassId(classLevels: ClassLevelEntry[]): string {
  return classLevels[0]?.classId || resolveClassIdentity(classLevels[0]?.className).classId
}

export function preferredClass(classLevels: ClassLevelEntry[]): string {
  return classLevels[0]?.className || resolveClassIdentity(classLevels[0]?.classId).className
}

export function createClassLevelEntry(
  level: number,
  identity: ClassIdentity | string,
  options?: {
    hitPoints?: number
    favoredBenefit?: FavoredClassBenefit | null
    preferredClassId?: string
    hitDie?: number
  },
): ClassLevelEntry {
  const resolved =
    typeof identity === 'string' ? resolveClassIdentity(identity) : identity
  const preferredId = options?.preferredClassId ?? (level === 1 ? resolved.classId : undefined)
  const isPreferred = preferredId !== undefined && resolved.classId === preferredId
  const hitDie = options?.hitDie ?? classHitDie(resolved.classId)
  return {
    level,
    classId: resolved.classId,
    className: resolved.className,
    hitPoints:
      options?.hitPoints ?? Math.floor(hitDie / 2) + 1,
    favoredBenefit: isPreferred ? (options?.favoredBenefit ?? null) : null,
  }
}

export function formatClassSummary(classLevels: ClassLevelEntry[]): string {
  if (classLevels.length === 0) return 'Adventurer'
  const counts = new Map<string, { name: string; levels: number }>()
  const order: string[] = []
  for (const entry of classLevels) {
    const id = entry.classId || slugifyClassId(entry.className)
    if (!counts.has(id)) {
      order.push(id)
      counts.set(id, { name: entry.className || titleCaseClassName(id), levels: 0 })
    }
    const row = counts.get(id)!
    row.levels += 1
    if (entry.className) row.name = entry.className
  }
  return order.map((id) => `${counts.get(id)!.name} ${counts.get(id)!.levels}`).join(' / ')
}

export function computeMaxHitPoints(character: Character): number {
  const conMod = effectiveAbilityModifier(character, 'constitution')
  const preferredId = preferredClassId(character.classLevels)
  let total = 0
  for (const entry of character.classLevels) {
    const favoredHp =
      entry.classId === preferredId && entry.favoredBenefit === 'hp' ? 1 : 0
    total += entry.hitPoints + conMod + favoredHp
  }
  return Math.max(1, total)
}

/** Recompute max HP and preserve damage by applying the same delta to current HP. */
export function withSyncedHitPoints(character: Character): Character {
  const nextMax = computeMaxHitPoints(character)
  const delta = nextMax - character.hitPoints.max
  if (delta === 0 && character.hitPoints.max === nextMax) return character
  const nextCurrent = Math.min(
    nextMax,
    Math.max(character.hitPoints.current + delta, Math.min(0, nextMax)),
  )
  return {
    ...character,
    hitPoints: {
      ...character.hitPoints,
      max: nextMax,
      current: nextCurrent,
    },
  }
}

function normalizeLegacyClassLevelEntry(
  entry: Partial<ClassLevelEntry> & {
    className?: string
    classId?: string
    level?: number
  },
  catalog?: Array<{ id: string; name: string }> | null,
): ClassLevelEntry | null {
  if (!entry || typeof entry.level !== 'number') return null
  const identity = resolveClassIdentity(entry.className, catalog, entry.classId)
  return {
    level: entry.level,
    classId: identity.classId,
    className: identity.className,
    hitPoints:
      typeof entry.hitPoints === 'number' && Number.isFinite(entry.hitPoints)
        ? Math.max(1, Math.floor(entry.hitPoints))
        : defaultHitPointsForClass(identity.classId),
    favoredBenefit:
      entry.favoredBenefit === 'hp' || entry.favoredBenefit === 'skill'
        ? entry.favoredBenefit
        : null,
  }
}

export function ensureClassLevels(
  classLevels: ClassLevelEntry[] | undefined,
  level: number,
  fallback: ClassIdentity | string,
  options?: {
    preserveMaxHp?: number
    constitutionMod?: number
    catalog?: Array<{ id: string; name: string }> | null
  },
): ClassLevelEntry[] {
  const targetLevel = Math.min(Math.max(level, 1), 20)
  const fallbackIdentity =
    typeof fallback === 'string'
      ? resolveClassIdentity(fallback, options?.catalog)
      : fallback
  const preferredFromExisting = classLevels?.[0]
    ? resolveClassIdentity(classLevels[0].className, options?.catalog, classLevels[0].classId)
    : fallbackIdentity
  const preferredId = preferredFromExisting.classId

  const byLevel = new Map<number, ClassLevelEntry>()
  if (Array.isArray(classLevels)) {
    for (const raw of classLevels) {
      const entry = normalizeLegacyClassLevelEntry(raw, options?.catalog)
      if (!entry) continue
      byLevel.set(entry.level, {
        ...entry,
        favoredBenefit:
          entry.classId === preferredId &&
          (entry.favoredBenefit === 'hp' || entry.favoredBenefit === 'skill')
            ? entry.favoredBenefit
            : null,
      })
    }
  }

  const next: ClassLevelEntry[] = []
  for (let lvl = 1; lvl <= targetLevel; lvl++) {
    const existing = byLevel.get(lvl)
    if (existing) {
      next.push({
        ...existing,
        level: lvl,
        favoredBenefit: existing.classId === preferredId ? existing.favoredBenefit : null,
      })
    } else {
      next.push(
        createClassLevelEntry(lvl, preferredFromExisting, {
          preferredClassId: preferredId,
        }),
      )
    }
  }

  if (
    options?.preserveMaxHp !== undefined &&
    (!classLevels || classLevels.length === 0) &&
    next.length > 0
  ) {
    const conMod = options.constitutionMod ?? 0
    const withoutL1Hp = next.reduce((sum, entry, index) => {
      if (index === 0) return sum
      const favoredHp =
        entry.classId === preferredId && entry.favoredBenefit === 'hp' ? 1 : 0
      return sum + entry.hitPoints + conMod + favoredHp
    }, 0)
    const l1Favored =
      next[0]!.classId === preferredId && next[0]!.favoredBenefit === 'hp' ? 1 : 0
    const needed = options.preserveMaxHp - withoutL1Hp - conMod - l1Favored
    next[0] = {
      ...next[0]!,
      hitPoints: Math.max(1, needed),
    }
  }

  return next
}

function withSyncedSpellSlots(character: Character, previousLevel: number): Character {
  if (character.level === previousLevel) return character
  const slots = defaultSpellSlotsForLevel(character.level)
  return {
    ...character,
    spellSlots: {
      max: slots.max,
      used: (character.spellSlots?.used ?? slots.used).map((used, i) =>
        Math.min(used, slots.max[i] ?? 0),
      ),
    },
  }
}

/** Sync level, class history, display class, spell slots, and HP from experience. */
export function withSyncedProgression(character: Character): Character {
  const experience = Math.max(0, Math.floor(character.experience || 0))
  const previousLevel = character.level
  const level = levelFromXp(experience)
  const fallback = resolveClassIdentity(
    character.classLevels?.[0]?.className ?? character.className,
    null,
    character.classLevels?.[0]?.classId,
  )
  const classLevels = ensureClassLevels(character.classLevels, level, fallback)
  const className = formatClassSummary(classLevels)

  let next: Character = {
    ...character,
    experience,
    level,
    classLevels,
    className,
    classChoices: character.classChoices ?? {},
  }
  next = withSyncedSpellSlots(next, previousLevel)
  next = withSyncedHitPoints(next)
  return next
}

export function addExperience(character: Character, amount: number): Character {
  const gain = Math.max(0, Math.floor(amount) || 0)
  if (gain === 0) return character
  return withSyncedProgression({
    ...character,
    experience: character.experience + gain,
  })
}

export function updateClassLevelEntry(
  character: Character,
  level: number,
  patch: Partial<
    Pick<ClassLevelEntry, 'classId' | 'className' | 'hitPoints' | 'favoredBenefit'>
  > & { hitDie?: number },
  catalog?: Array<{ id: string; name: string }> | null,
): Character {
  const nextPreferredGuess =
    level === 1 && (patch.classId || patch.className)
      ? resolveClassIdentity(patch.className, catalog, patch.classId).classId
      : preferredClassId(character.classLevels)

  const classLevels = character.classLevels.map((entry) => {
    if (entry.level !== level) {
      return entry.classId === nextPreferredGuess
        ? entry
        : { ...entry, favoredBenefit: null }
    }

    const identity =
      patch.classId || patch.className
        ? resolveClassIdentity(patch.className ?? entry.className, catalog, patch.classId)
        : { classId: entry.classId, className: entry.className }
    const classChanged = identity.classId !== entry.classId
    const hitPoints =
      patch.hitPoints !== undefined
        ? Math.max(1, Math.floor(patch.hitPoints) || 1)
        : classChanged
          ? defaultHitPointsForClass(identity.classId, patch.hitDie ? { [identity.classId]: patch.hitDie } : undefined)
          : entry.hitPoints
    const isPreferred = identity.classId === nextPreferredGuess
    const favoredBenefit = isPreferred
      ? patch.favoredBenefit !== undefined
        ? patch.favoredBenefit
        : entry.favoredBenefit
      : null

    return {
      level,
      classId: identity.classId,
      className: identity.className,
      hitPoints:
        classChanged && patch.hitDie
          ? Math.floor(patch.hitDie / 2) + 1
          : hitPoints,
      favoredBenefit,
    }
  })

  const preferredId = preferredClassId(classLevels)
  const normalizedLevels = classLevels.map((entry) =>
    entry.classId === preferredId ? entry : { ...entry, favoredBenefit: null },
  )

  return withSyncedHitPoints({
    ...character,
    classLevels: normalizedLevels,
    className: formatClassSummary(normalizedLevels),
  })
}

export function updateClassChoices(
  character: Character,
  classId: string,
  patch: Partial<ClassChoices>,
): Character {
  const existing = character.classChoices?.[classId] ?? {}
  return {
    ...character,
    classChoices: {
      ...character.classChoices,
      [classId]: {
        ...existing,
        ...patch,
      },
    },
  }
}

/**
 * Generic full-caster spell slots by character level (wizard/cleric style).
 * Prefer class definition slots when available via classRules.
 */
export function defaultSpellSlotsForLevel(level: number): SpellSlots {
  const table: number[][] = [
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], // unused
    [3, 1, 0, 0, 0, 0, 0, 0, 0, 0], // 1
    [4, 2, 0, 0, 0, 0, 0, 0, 0, 0], // 2
    [4, 2, 1, 0, 0, 0, 0, 0, 0, 0], // 3
    [4, 3, 2, 0, 0, 0, 0, 0, 0, 0], // 4
    [4, 3, 2, 1, 0, 0, 0, 0, 0, 0], // 5
    [4, 3, 3, 2, 0, 0, 0, 0, 0, 0], // 6
    [4, 4, 3, 2, 1, 0, 0, 0, 0, 0], // 7
    [4, 4, 3, 3, 2, 0, 0, 0, 0, 0], // 8
    [4, 4, 4, 3, 2, 1, 0, 0, 0, 0], // 9
    [4, 4, 4, 3, 3, 2, 0, 0, 0, 0], // 10
    [4, 4, 4, 4, 3, 2, 1, 0, 0, 0], // 11
    [4, 4, 4, 4, 3, 3, 2, 0, 0, 0], // 12
    [4, 4, 4, 4, 4, 3, 2, 1, 0, 0], // 13
    [4, 4, 4, 4, 4, 3, 3, 2, 0, 0], // 14
    [4, 4, 4, 4, 4, 4, 3, 2, 1, 0], // 15
    [4, 4, 4, 4, 4, 4, 3, 3, 2, 0], // 16
    [4, 4, 4, 4, 4, 4, 4, 3, 2, 1], // 17
    [4, 4, 4, 4, 4, 4, 4, 3, 3, 2], // 18
    [4, 4, 4, 4, 4, 4, 4, 4, 3, 3], // 19
    [4, 4, 4, 4, 4, 4, 4, 4, 4, 4], // 20
  ]
  const capped = Math.min(Math.max(level, 1), 20)
  const max = [...(table[capped] ?? table[1]!)]
  return { max, used: max.map(() => 0) }
}

export function createBlankCharacter(input: CreateCharacterInput): Character {
  const now = new Date().toISOString()
  const abilities: AbilityScores = {
    strength: 10,
    dexterity: 10,
    constitution: 10,
    intelligence: 10,
    wisdom: 10,
    charisma: 10,
  }
  const startingClass = resolveClassIdentity(input.className, null, input.classId)
  const experience = 0
  const level = levelFromXp(experience)
  const classLevels = [
    createClassLevelEntry(1, startingClass, { preferredClassId: startingClass.classId }),
  ]

  const draft: Character = {
    id: crypto.randomUUID(),
    name: input.name.trim() || 'Unnamed Adventurer',
    playerName: input.playerName?.trim() || '',
    race: input.race?.trim() || 'Human',
    className: formatClassSummary(classLevels),
    level,
    experience,
    classLevels,
    classChoices: {},
    alignment: input.alignment ?? 'N',
    deity: '',
    size: 'Medium',
    abilities,
    abilityAdjustments: blankAbilityAdjustments(),
    hitPoints: { max: 1, current: 1, temporary: 0, nonlethal: 0 },
    armorClass: {
      armor: 0,
      shield: 0,
      dex: 0,
      natural: 0,
      deflection: 0,
      dodge: 0,
      misc: 0,
    },
    initiativeMisc: 0,
    baseAttackBonus: 0,
    cmbMisc: 0,
    cmdMisc: 0,
    saves: {
      fortitude: { base: 0, misc: 0 },
      reflex: { base: 0, misc: 0 },
      will: { base: 0, misc: 0 },
    },
    speed: 30,
    equipment: [],
    feats: [],
    skillRanks: {},
    spells: [],
    spellSlots: defaultSpellSlotsForLevel(level),
    status: { conditions: [], circumstances: [] },
    notes: '',
    createdAt: now,
    updatedAt: now,
  }

  return withSyncedHitPoints(draft)
}

export function initiativeTotal(character: Character): number {
  return effectiveAbilityModifier(character, 'dexterity') + character.initiativeMisc
}

export function fortitudeTotal(character: Character): number {
  return (
    character.saves.fortitude.base +
    effectiveAbilityModifier(character, 'constitution') +
    character.saves.fortitude.misc
  )
}

export function reflexTotal(character: Character): number {
  return (
    character.saves.reflex.base +
    effectiveAbilityModifier(character, 'dexterity') +
    character.saves.reflex.misc
  )
}

export function willTotal(character: Character): number {
  return (
    character.saves.will.base +
    effectiveAbilityModifier(character, 'wisdom') +
    character.saves.will.misc
  )
}

export function cmbTotal(character: Character): number {
  return (
    character.baseAttackBonus +
    effectiveAbilityModifier(character, 'strength') +
    character.cmbMisc
  )
}

export function cmdTotal(character: Character): number {
  return (
    10 +
    character.baseAttackBonus +
    effectiveAbilityModifier(character, 'strength') +
    effectiveAbilityModifier(character, 'dexterity') +
    character.cmdMisc
  )
}

/** Keep AC dex bonus in sync when abilities (or adjustments) change. */
export function withSyncedAcDex(character: Character): Character {
  const dex = effectiveAbilityModifier(character, 'dexterity')
  if (character.armorClass.dex === dex) return character
  return {
    ...character,
    armorClass: { ...character.armorClass, dex },
  }
}

/** Normalize older saved characters missing recently added sheet collections. */
export function normalizeCharacter(character: Character): Character {
  const experience = Math.max(0, Math.floor(character.experience || 0))
  // XP is the source of truth for level once progression is in use.
  // Legacy characters with level but 0 XP keep their stored level until XP is awarded.
  const derivedLevel = levelFromXp(experience)
  const storedLevel = Math.min(20, Math.max(1, character.level || 1))
  const finalLevel = experience > 0 ? derivedLevel : storedLevel

  const fallback = resolveClassIdentity(
    character.classLevels?.[0]?.className ?? character.className,
    null,
    character.classLevels?.[0]?.classId,
  )
  const hadHistory = Array.isArray(character.classLevels) && character.classLevels.length > 0
  const classLevels = ensureClassLevels(
    character.classLevels,
    finalLevel,
    fallback,
    hadHistory
      ? undefined
      : {
          preserveMaxHp: character.hitPoints?.max,
          constitutionMod: abilityModifier(
            (character.abilities?.constitution ?? 10) +
              (character.abilityAdjustments?.constitution ?? 0),
          ),
        },
  )

  const withAdj: Character = {
    ...character,
    experience,
    level: finalLevel,
    classLevels,
    className: formatClassSummary(classLevels),
    classChoices:
      character.classChoices && typeof character.classChoices === 'object'
        ? character.classChoices
        : {},
    abilityAdjustments: {
      ...blankAbilityAdjustments(),
      ...character.abilityAdjustments,
    },
    status: {
      conditions: character.status?.conditions ?? [],
      circumstances: character.status?.circumstances ?? [],
    },
    feats: Array.isArray(character.feats) ? character.feats : [],
    skillRanks:
      character.skillRanks && typeof character.skillRanks === 'object'
        ? character.skillRanks
        : {},
    spellSlots: character.spellSlots ?? defaultSpellSlotsForLevel(finalLevel),
  }

  return withSyncedHitPoints(withSyncedAcDex(withAdj))
}
