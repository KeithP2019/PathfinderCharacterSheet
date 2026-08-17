export type ClassCategory =
  | 'core'
  | 'base'
  | 'hybrid'
  | 'unchained'
  | 'occult'
  | 'alternate'
  | 'prestige'
  | 'npc'
  | 'thirdParty'

export type BabProgression = 'full' | 'threeQuarter' | 'half'

export type SaveProgression = 'good' | 'poor'

export type ClassSaves = {
  fort: SaveProgression
  ref: SaveProgression
  will: SaveProgression
}

export type SpellcastingType = 'prepared' | 'spontaneous' | 'other'

export type CastingAbility = 'intelligence' | 'wisdom' | 'charisma'

export type ClassFeatureKind = 'passive' | 'choice' | 'bonusFeat' | 'feature'

export type FeatureScaling = {
  stat: string
  base: number
  perLevels: number | null
  startLevel: number | null
}

export type ClassFeatureGrant = {
  id: string
  name: string
  level: number
  kind: ClassFeatureKind
  tags: string[]
  choiceCatalog: string | null
  scaling: FeatureScaling | null
  description: string
}

export type ClassProgressionLevel = {
  level: number
  bab: string
  babValue: number
  fort: number
  ref: number
  will: number
  special: string[]
  features: ClassFeatureGrant[]
}

export type ClassSpellcasting = {
  type: SpellcastingType
  ability: CastingAbility | null
  spellListClass: string | null
  slotsByLevel: number[][]
  spellsKnownByLevel: number[][]
}

export type Proficiencies = {
  weapons: string[]
  armor: string[]
  shields: string[]
}

export type ClassOption = {
  id: string
  name: string
  description: string
}

export type WeaponGroup = {
  id: string
  name: string
  weapons: string[]
}

export type ClassOptionCatalogs = {
  weaponGroups: WeaponGroup[]
  advancedArmorTraining: ClassOption[]
  advancedWeaponTraining: ClassOption[]
}

export type ClassSummary = {
  id: string
  name: string
  category: ClassCategory
  hitDie: number
  skillRanksPerLevel: number
  babProgression: BabProgression
  hasSpellcasting: boolean
  source: string | null
  description: string
}

export type ClassDefinition = {
  id: string
  name: string
  category: ClassCategory
  hitDie: number
  skillRanksPerLevel: number
  babProgression: BabProgression
  hasSpellcasting: boolean
  source: string | null
  description: string
  url: string | null
  classSkills: string[]
  proficiencies: Proficiencies
  saves: ClassSaves
  spellcasting: ClassSpellcasting | null
  levels: ClassProgressionLevel[]
  optionCatalogs: ClassOptionCatalogs
  fullText: string | null
}

export type ClassListResponse = {
  items: ClassSummary[]
  total: number
  limit: number
  offset: number
}

export const CLASS_CATEGORY_LABELS: Record<ClassCategory, string> = {
  core: 'Core',
  base: 'Base',
  hybrid: 'Hybrid',
  unchained: 'Unchained',
  occult: 'Occult',
  alternate: 'Alternate',
  prestige: 'Prestige',
  npc: 'NPC',
  thirdParty: 'Third Party',
}

export const CLASS_CATEGORY_ORDER: ClassCategory[] = [
  'core',
  'base',
  'hybrid',
  'alternate',
  'prestige',
  'unchained',
  'occult',
  'npc',
  'thirdParty',
]
