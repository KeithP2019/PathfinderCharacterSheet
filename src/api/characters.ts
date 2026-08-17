import type {
  Character,
  CharacterSummary,
  CreateCharacterInput,
  UpdateCharacterInput,
} from '../types/character'
import { createBlankCharacter, normalizeCharacter, withSyncedAcDex } from '../lib/pathfinder'

const STORAGE_KEY = 'pathfinder-characters-v1'

function delay(ms = 180): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function loadAll(): Character[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return seedIfEmpty()
    const parsed = JSON.parse(raw) as Character[]
    if (!Array.isArray(parsed)) return seedIfEmpty()
    return parsed.map(normalizeCharacter)
  } catch {
    return seedIfEmpty()
  }
}

function saveAll(characters: Character[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(characters))
}

function seedIfEmpty(): Character[] {
  const sample = createBlankCharacter({
    name: 'Kael Thornwick',
    playerName: 'Demo',
    race: 'Human',
    className: 'Fighter',
    alignment: 'NG',
  })
  sample.abilities = {
    strength: 16,
    dexterity: 14,
    constitution: 15,
    intelligence: 10,
    wisdom: 12,
    charisma: 8,
  }
  // Max HD (10) at 1st level + CON (+2) => 12 HP.
  sample.classLevels = [
    {
      level: 1,
      classId: 'fighter',
      className: 'Fighter',
      hitPoints: 10,
      favoredBenefit: null,
    },
  ]
  sample.classChoices = {}
  sample.armorClass = {
    armor: 6,
    shield: 2,
    dex: 2,
    natural: 0,
    deflection: 0,
    dodge: 0,
    misc: 0,
  }
  sample.baseAttackBonus = 1
  sample.saves = {
    fortitude: { base: 2, misc: 0 },
    reflex: { base: 0, misc: 0 },
    will: { base: 0, misc: 0 },
  }
  sample.equipment = [
    {
      id: crypto.randomUUID(),
      compendiumId: 'breastplate',
      kind: 'armor',
      name: 'Breastplate',
      quantity: 1,
      weight: 30,
      equipped: true,
      notes: '+6 AC, max Dex +3',
    },
    {
      id: crypto.randomUUID(),
      compendiumId: 'heavy-steel-shield',
      kind: 'armor',
      name: 'Heavy steel shield',
      quantity: 1,
      weight: 15,
      equipped: true,
      notes: '+2 AC',
    },
    {
      id: crypto.randomUUID(),
      compendiumId: 'longsword',
      kind: 'weapon',
      name: 'Longsword',
      quantity: 1,
      weight: 4,
      equipped: true,
      notes: '1d8, 19-20/x2',
    },
  ]
  const seeded = [normalizeCharacter(withSyncedAcDex(sample))]
  saveAll(seeded)
  return seeded
}

/**
 * Mock character API — swap this module for AWS (API Gateway / AppSync) later.
 * All methods are async to mirror a real network boundary.
 */
export const characterApi = {
  async list(): Promise<CharacterSummary[]> {
    await delay()
    return loadAll()
      .map(({ id, name, className, level, race, updatedAt }) => ({
        id,
        name,
        className,
        level,
        race,
        updatedAt,
      }))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  },

  async get(id: string): Promise<Character | null> {
    await delay()
    return loadAll().find((c) => c.id === id) ?? null
  },

  async create(input: CreateCharacterInput): Promise<Character> {
    await delay(250)
    const character = withSyncedAcDex(createBlankCharacter(input))
    const all = loadAll()
    all.push(character)
    saveAll(all)
    return character
  },

  async update(id: string, patch: UpdateCharacterInput): Promise<Character> {
    await delay(200)
    const all = loadAll()
    const index = all.findIndex((c) => c.id === id)
    if (index < 0) throw new Error(`Character ${id} not found`)

    const merged = normalizeCharacter({
      ...all[index]!,
      ...patch,
      id,
      updatedAt: new Date().toISOString(),
    })
    all[index] = merged
    saveAll(all)
    return merged
  },

  async remove(id: string): Promise<void> {
    await delay(150)
    saveAll(loadAll().filter((c) => c.id !== id))
  },
}
