import type { Character, ClassChoices, ClassLevelEntry } from '../types/character'
import type {
  ClassDefinition,
  ClassFeatureGrant,
  ClassProgressionLevel,
} from '../types/compendium/classes'
import { mapClassSkillsToIds } from './mapClassSkill'
import { effectiveAbilityModifier } from './pathfinder'

export type PassiveBonus = {
  id: string
  name: string
  classId: string
  stat: string
  value: number
  description: string
}

export type SpellcastingSummary = {
  classId: string
  className: string
  classLevel: number
  type: string
  ability: string | null
  spellListClass: string | null
  /** Index = spell level 0–9 */
  slots: number[]
  spellsKnown: number[] | null
}

export type FeatBudget = {
  generalSlots: number
  bonusFeatSlots: number
  combatBonusFeatSlots: number
  bonusFeatGrants: ClassFeatureGrant[]
}

export type FighterGrants = {
  bonusFeatSlots: number
  weaponTrainingSlots: number
  advancedArmorTrainingSlots: number
  advancedWeaponTrainingSlots: number
  hasWeaponMastery: boolean
  choices: ClassChoices
}

export type ClassRulesSnapshot = {
  levelsByClassId: Map<string, { classId: string; className: string; levels: number }>
  hitDieByClassId: Map<string, number>
  bab: number
  saves: { fortitude: number; reflex: number; will: number }
  skillRankBudget: number
  skillRanksSpent: number
  classSkillIds: Set<string>
  featBudget: FeatBudget
  passiveBonuses: PassiveBonus[]
  spellcastingByClass: SpellcastingSummary[]
  distinctClasses: Array<{ classId: string; className: string; levels: number }>
  fighterGrants: FighterGrants | null
  definitionsAvailable: boolean
}

function progressionRow(
  definition: ClassDefinition | undefined,
  classLevel: number,
): ClassProgressionLevel | null {
  if (!definition || classLevel < 1) return null
  return (
    definition.levels.find((row) => row.level === classLevel) ??
    definition.levels[classLevel - 1] ??
    null
  )
}

function featuresUpToLevel(
  definition: ClassDefinition,
  classLevel: number,
): ClassFeatureGrant[] {
  const grants: ClassFeatureGrant[] = []
  for (const row of definition.levels) {
    if (row.level > classLevel) continue
    grants.push(...row.features)
  }
  return grants
}

function scalingValue(
  scaling: NonNullable<ClassFeatureGrant['scaling']>,
  classLevel: number,
): number {
  const start = scaling.startLevel ?? 1
  if (classLevel < start) return 0
  if (scaling.perLevels && scaling.perLevels > 0) {
    const steps = Math.floor((classLevel - start) / scaling.perLevels)
    return scaling.base + steps
  }
  return scaling.base
}

export function countLevelsByClass(classLevels: ClassLevelEntry[]): Map<string, number> {
  const counts = new Map<string, number>()
  for (const entry of classLevels) {
    const id = entry.classId || entry.className.toLowerCase()
    counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  return counts
}

export function generalFeatSlotsForCharacterLevel(characterLevel: number): number {
  // PF1e: feat at 1st and every odd level thereafter (1, 3, 5, …).
  const level = Math.min(Math.max(characterLevel, 1), 20)
  return Math.ceil(level / 2)
}

export function computeClassRules(input: {
  character: Character
  definitions: Map<string, ClassDefinition>
}): ClassRulesSnapshot {
  const { character, definitions } = input
  const classLevels = character.classLevels ?? []
  const counts = countLevelsByClass(classLevels)
  const levelsByClassId = new Map<
    string,
    { classId: string; className: string; levels: number }
  >()
  const hitDieByClassId = new Map<string, number>()
  const order: string[] = []

  for (const entry of classLevels) {
    const id = entry.classId || entry.className.toLowerCase()
    if (!levelsByClassId.has(id)) {
      order.push(id)
      levelsByClassId.set(id, {
        classId: id,
        className: entry.className || id,
        levels: counts.get(id) ?? 0,
      })
    } else {
      const existing = levelsByClassId.get(id)!
      // Prefer a nicer display name if we only had a slug before.
      if (entry.className && entry.className !== id) {
        existing.className = entry.className
      }
    }
  }

  let bab = 0
  let fort = 0
  let ref = 0
  let will = 0
  const classSkillIds = new Set<string>()
  const passiveBonuses: PassiveBonus[] = []
  const spellcastingByClass: SpellcastingSummary[] = []
  const bonusFeatGrants: ClassFeatureGrant[] = []
  let combatBonusFeatSlots = 0
  let anyDefinition = false

  const intMod = effectiveAbilityModifier(character, 'intelligence')

  let skillRankBudget = 0
  for (const entry of classLevels) {
    const id = entry.classId || entry.className.toLowerCase()
    const def = definitions.get(id)
    const ranksPerLevel = def?.skillRanksPerLevel ?? fallbackSkillRanks(id)
    skillRankBudget += Math.max(1, ranksPerLevel + intMod)
    if (entry.favoredBenefit === 'skill') skillRankBudget += 1
  }

  for (const [classId, info] of levelsByClassId) {
    const def = definitions.get(classId)
    if (def) {
      anyDefinition = true
      hitDieByClassId.set(classId, def.hitDie)
      for (const skillId of mapClassSkillsToIds(def.classSkills)) {
        classSkillIds.add(skillId)
      }

      const row = progressionRow(def, info.levels)
      if (row) {
        bab += row.babValue
        fort += row.fort
        ref += row.ref
        will += row.will
      }

      const grants = featuresUpToLevel(def, info.levels)
      for (const grant of grants) {
        if (grant.kind === 'bonusFeat') {
          bonusFeatGrants.push(grant)
          if (grant.tags.some((tag) => tag.toLowerCase() === 'combat')) {
            combatBonusFeatSlots += 1
          }
        }
        if (grant.kind === 'passive' && grant.scaling) {
          passiveBonuses.push({
            id: grant.id,
            name: grant.name,
            classId,
            stat: grant.scaling.stat,
            value: scalingValue(grant.scaling, info.levels),
            description: grant.description,
          })
        }
      }

      if (def.spellcasting && def.hasSpellcasting) {
        const slotsRow = def.spellcasting.slotsByLevel?.[info.levels] ?? null
        const knownRow = def.spellcasting.spellsKnownByLevel?.[info.levels] ?? null
        const slots = normalizeSlotRow(slotsRow)
        spellcastingByClass.push({
          classId,
          className: info.className,
          classLevel: info.levels,
          type: def.spellcasting.type,
          ability: def.spellcasting.ability,
          spellListClass: def.spellcasting.spellListClass,
          slots,
          spellsKnown: knownRow ? normalizeSlotRow(knownRow) : null,
        })
      }
    } else {
      hitDieByClassId.set(classId, fallbackHitDie(classId))
    }
  }

  const skillRanksSpent = Object.values(character.skillRanks ?? {}).reduce(
    (sum, ranks) => sum + Math.max(0, ranks || 0),
    0,
  )

  const fighterInfo = levelsByClassId.get('fighter')
  const fighterDef = definitions.get('fighter')
  let fighterGrants: FighterGrants | null = null
  if (fighterInfo && fighterDef) {
    const grants = featuresUpToLevel(fighterDef, fighterInfo.levels)
    fighterGrants = {
      bonusFeatSlots: grants.filter((g) => g.kind === 'bonusFeat').length,
      weaponTrainingSlots: grants.filter(
        (g) => g.kind === 'choice' && g.choiceCatalog === 'weaponGroups',
      ).length,
      advancedArmorTrainingSlots: grants.filter(
        (g) => g.kind === 'choice' && g.choiceCatalog === 'advancedArmorTraining',
      ).length,
      advancedWeaponTrainingSlots: grants.filter(
        (g) => g.kind === 'choice' && g.choiceCatalog === 'advancedWeaponTraining',
      ).length,
      hasWeaponMastery: grants.some(
        (g) =>
          g.kind === 'choice' &&
          (g.choiceCatalog === 'weaponMastery' ||
            g.name.toLowerCase().includes('weapon mastery')),
      ),
      choices: character.classChoices?.fighter ?? {},
    }
  }

  return {
    levelsByClassId,
    hitDieByClassId,
    bab,
    saves: { fortitude: fort, reflex: ref, will: will },
    skillRankBudget,
    skillRanksSpent,
    classSkillIds,
    featBudget: {
      generalSlots: generalFeatSlotsForCharacterLevel(character.level),
      bonusFeatSlots: bonusFeatGrants.length,
      combatBonusFeatSlots,
      bonusFeatGrants,
    },
    passiveBonuses,
    spellcastingByClass,
    distinctClasses: order.map((id) => levelsByClassId.get(id)!),
    fighterGrants,
    definitionsAvailable: anyDefinition,
  }
}

function normalizeSlotRow(row: number[] | null): number[] {
  // API uses -1 for "no slot of this level yet".
  return Array.from({ length: 10 }, (_, i) => {
    const value = row?.[i] ?? 0
    return value > 0 ? value : 0
  })
}

function fallbackHitDie(classId: string): number {
  switch (classId) {
    case 'barbarian':
      return 12
    case 'fighter':
      return 10
    case 'cleric':
      return 8
    case 'wizard':
    case 'sorcerer':
      return 6
    default:
      return 8
  }
}

function fallbackSkillRanks(classId: string): number {
  switch (classId) {
    case 'barbarian':
    case 'fighter':
      return 2
    case 'cleric':
    case 'wizard':
    case 'sorcerer':
      return 2
    default:
      return 2
  }
}

/** Apply derived BAB / save bases onto the character when definitions are present. */
export function withSyncedDerivedCombat(
  character: Character,
  definitions: Map<string, ClassDefinition>,
  options?: { syncSpellSlots?: boolean },
): Character {
  if (definitions.size === 0) return character
  const rules = computeClassRules({ character, definitions })
  if (!rules.definitionsAvailable) return character

  const next: Character = {
    ...character,
    baseAttackBonus: rules.bab,
    saves: {
      fortitude: { ...character.saves.fortitude, base: rules.saves.fortitude },
      reflex: { ...character.saves.reflex, base: rules.saves.reflex },
      will: { ...character.saves.will, base: rules.saves.will },
    },
  }

  if (!options?.syncSpellSlots) return next

  const primaryCaster = rules.spellcastingByClass[0]
  if (primaryCaster) {
    const used = (character.spellSlots?.used ?? primaryCaster.slots.map(() => 0)).map(
      (value, i) => Math.min(value, primaryCaster.slots[i] ?? 0),
    )
    return {
      ...next,
      spellSlots: { max: [...primaryCaster.slots], used },
    }
  }

  return next
}
