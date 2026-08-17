export type AbilityName =
  | 'strength'
  | 'dexterity'
  | 'constitution'
  | 'intelligence'
  | 'wisdom'
  | 'charisma'

export type AbilityScores = Record<AbilityName, number>

/** Temporary / enhancement adjustments applied to base ability scores. */
export type AbilityAdjustments = Record<AbilityName, number>

export type Alignment =
  | 'LG'
  | 'NG'
  | 'CG'
  | 'LN'
  | 'N'
  | 'CN'
  | 'LE'
  | 'NE'
  | 'CE'

export interface ArmorClassBreakdown {
  armor: number
  shield: number
  dex: number
  natural: number
  deflection: number
  dodge: number
  misc: number
}

export interface SavingThrows {
  fortitude: { base: number; misc: number }
  reflex: { base: number; misc: number }
  will: { base: number; misc: number }
}

export interface EquipmentItem {
  id: string
  compendiumId?: string
  kind?: 'weapon' | 'armor' | 'gear'
  name: string
  cost?: string | null
  source?: string | null
  quantity: number
  weight: number
  equipped: boolean
  notes: string
}

export interface Feat {
  id: string
  compendiumId: string
  name: string
  type: string
  source?: string | null
}

export interface Spell {
  id: string
  compendiumId?: string
  name: string
  level: number
  school?: string
  source?: string | null
  prepared: number
  cast: number
}

export interface SpellSlots {
  /** Index = spell level (0–9). Value = slots available at that level. */
  max: number[]
  used: number[]
}

export interface CharacterStatus {
  /** Active primary condition keys (e.g. "flat-footed"). */
  conditions: string[]
  /** Active circumstance condition keys (e.g. "fighting-defensively"). */
  circumstances: string[]
}

/** Legacy hard-coded roster; kept for offline fallbacks and migration. */
export const LEGACY_PLAYABLE_CLASSES = [
  'Barbarian',
  'Fighter',
  'Wizard',
  'Sorcerer',
  'Cleric',
] as const

export type LegacyPlayableClass = (typeof LEGACY_PLAYABLE_CLASSES)[number]

/** @deprecated Use class catalog ids; retained for type compatibility during migration. */
export const PLAYABLE_CLASSES = LEGACY_PLAYABLE_CLASSES
/** @deprecated Use string class ids from the Classes API. */
export type PlayableClass = LegacyPlayableClass

export const LEGACY_CLASS_NAME_TO_ID: Record<string, string> = {
  barbarian: 'barbarian',
  fighter: 'fighter',
  wizard: 'wizard',
  sorcerer: 'sorcerer',
  cleric: 'cleric',
}

/** Preferred-class bonus for a level in the preferred class. */
export type FavoredClassBenefit = 'hp' | 'skill'

export interface ClassLevelEntry {
  /** Character level this row represents (1–20). */
  level: number
  /** Compendium class id (kebab-case), e.g. `fighter`. */
  classId: string
  /** Display name, e.g. `Fighter`. */
  className: string
  /** Hit points from the hit die for this level (before CON and favored-class HP). */
  hitPoints: number
  /** Preferred-class bonus; only meaningful when this row’s class matches level 1. */
  favoredBenefit: FavoredClassBenefit | null
}

/** Player picks for class feature choices, keyed by classId. */
export type ClassChoices = {
  /** Ordered picks for bonusFeat grants (compendium feat ids). */
  bonusFeatIds?: string[]
  /** Weapon training groups in grant order. */
  weaponTrainingGroupIds?: string[]
  advancedArmorTrainingIds?: string[]
  advancedWeaponTrainingIds?: string[]
  weaponMasteryWeaponName?: string
}

export type SkillRanks = Record<string, number>

export interface Character {
  id: string
  name: string
  playerName: string
  race: string
  /** Derived multiclass display string (e.g. "Fighter 3 / Wizard 1"). */
  className: string
  level: number
  experience: number
  /** One entry per attained character level; length should match `level`. */
  classLevels: ClassLevelEntry[]
  /** Class feature choices keyed by compendium class id. */
  classChoices: Record<string, ClassChoices>
  alignment: Alignment
  deity: string
  size: 'Fine' | 'Diminutive' | 'Tiny' | 'Small' | 'Medium' | 'Large' | 'Huge' | 'Gargantuan' | 'Colossal'
  abilities: AbilityScores
  abilityAdjustments: AbilityAdjustments
  hitPoints: {
    max: number
    current: number
    temporary: number
    nonlethal: number
  }
  armorClass: ArmorClassBreakdown
  initiativeMisc: number
  baseAttackBonus: number
  cmbMisc: number
  cmdMisc: number
  saves: SavingThrows
  speed: number
  equipment: EquipmentItem[]
  feats: Feat[]
  skillRanks: SkillRanks
  spells: Spell[]
  spellSlots: SpellSlots
  status: CharacterStatus
  notes: string
  createdAt: string
  updatedAt: string
}

export type CharacterSummary = Pick<
  Character,
  'id' | 'name' | 'className' | 'level' | 'race' | 'updatedAt'
>

export type CreateCharacterInput = {
  name: string
  playerName?: string
  race?: string
  /** Compendium class id or legacy display name. */
  className?: string
  classId?: string
  alignment?: Alignment
}

export type UpdateCharacterInput = Partial<Omit<Character, 'id' | 'createdAt'>>
