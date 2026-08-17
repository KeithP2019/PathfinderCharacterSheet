import { useEffect, useMemo, useState } from 'react'
import {
  featMatchesType,
  listFeats,
  type CompendiumFeatSummary,
} from '../../api/featsCompendium'
import { getClassDefinition } from '../../api/classesCompendium'
import type { Character, ClassChoices, Feat } from '../../types/character'
import type { ClassDefinition, ClassFeatureGrant } from '../../types/compendium/classes'
import { computeClassRules } from '../../lib/classRules'
import { formatModifier, updateClassChoices } from '../../lib/pathfinder'
import { SectionTitle } from '../ui/Form'

interface Props {
  character: Character
  classId: string
  className: string
  onChange: (patch: Partial<Character> | ((prev: Character) => Character)) => void
}

export function ClassDetailTab({ character, classId, className, onChange }: Props) {
  const [definition, setDefinition] = useState<ClassDefinition | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const classLevel = character.classLevels.filter(
    (entry) => (entry.classId || entry.className.toLowerCase()) === classId,
  ).length

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    void getClassDefinition(classId)
      .then((def) => {
        if (cancelled) return
        setDefinition(def)
        if (!def) setError('Class definition unavailable from the Classes API.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [classId])

  const definitions = useMemo(() => {
    const map = new Map<string, ClassDefinition>()
    if (definition) map.set(definition.id, definition)
    return map
  }, [definition])

  const rules = useMemo(
    () => computeClassRules({ character, definitions }),
    [character, definitions],
  )

  const progression = definition?.levels.find((row) => row.level === classLevel) ?? null
  const features: ClassFeatureGrant[] = []
  if (definition) {
    for (const row of definition.levels) {
      if (row.level <= classLevel) features.push(...row.features)
    }
  }

  function patchChoices(patch: Partial<ClassChoices>) {
    onChange((prev) => updateClassChoices(prev, classId, patch))
  }

  return (
    <div className="space-y-6">
      <div>
        <SectionTitle>{className}</SectionTitle>
        <p className="mt-1 text-sm text-ink-muted">
          Class level {classLevel}
          {definition ? ` · d${definition.hitDie} · ${definition.category}` : ''}
        </p>
        {loading ? <p className="mt-1 text-xs text-ink-muted">Loading class rules…</p> : null}
        {error ? <p className="mt-1 text-xs text-blood">{error}</p> : null}
      </div>

      {progression ? (
        <section className="rounded-sm border border-rule-dark/40 bg-parchment-light px-3 py-3">
          <p className="sheet-label mb-2">Progression at level {classLevel}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Readout label="BAB" value={progression.bab || formatModifier(progression.babValue)} />
            <Readout label="Fort" value={formatModifier(progression.fort)} />
            <Readout label="Ref" value={formatModifier(progression.ref)} />
            <Readout label="Will" value={formatModifier(progression.will)} />
          </div>
          {progression.special.length > 0 ? (
            <p className="mt-2 text-sm text-ink">
              <span className="sheet-label mr-1">Special</span>
              {progression.special.join(', ')}
            </p>
          ) : null}
        </section>
      ) : null}

      {classId === 'fighter' && definition ? (
        <FighterOptionsPanel
          character={character}
          definition={definition}
          classLevel={classLevel}
          onPatchChoices={patchChoices}
          onChange={onChange}
        />
      ) : null}

      <section>
        <SectionTitle>Class Features</SectionTitle>
        {features.length === 0 ? (
          <p className="mt-2 text-sm text-ink-muted">No structured features loaded.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {features.map((feature) => (
              <li
                key={`${feature.id}-${feature.level}`}
                className="rounded-sm border border-rule/60 bg-parchment-light px-3 py-2"
              >
                <div className="flex flex-wrap items-baseline gap-2">
                  <p className="font-semibold text-ink">{feature.name}</p>
                  <span className="text-[0.65rem] font-bold tracking-wide text-forest uppercase">
                    L{feature.level} · {feature.kind}
                  </span>
                </div>
                {feature.description ? (
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink-muted">
                    {feature.description}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      {rules.passiveBonuses
        .filter((bonus) => bonus.classId === classId)
        .map((bonus) => (
          <p key={bonus.id} className="text-sm text-ink">
            Active: <strong>{bonus.name}</strong>{' '}
            {bonus.stat === 'willSavesVsFear'
              ? `${formatModifier(bonus.value)} Will vs fear`
              : `${bonus.stat} ${formatModifier(bonus.value)}`}
          </p>
        ))}
    </div>
  )
}

function FighterOptionsPanel({
  character,
  definition,
  classLevel,
  onPatchChoices,
  onChange,
}: {
  character: Character
  definition: ClassDefinition
  classLevel: number
  onPatchChoices: (patch: Partial<ClassChoices>) => void
  onChange: (patch: Partial<Character> | ((prev: Character) => Character)) => void
}) {
  const grants = useMemo(() => {
    const features: ClassFeatureGrant[] = []
    for (const row of definition.levels) {
      if (row.level <= classLevel) features.push(...row.features)
    }
    return {
      bonusFeatSlots: features.filter((g) => g.kind === 'bonusFeat').length,
      weaponTrainingSlots: features.filter(
        (g) => g.kind === 'choice' && g.choiceCatalog === 'weaponGroups',
      ).length,
      advancedArmorSlots: features.filter(
        (g) => g.kind === 'choice' && g.choiceCatalog === 'advancedArmorTraining',
      ).length,
      advancedWeaponSlots: features.filter(
        (g) => g.kind === 'choice' && g.choiceCatalog === 'advancedWeaponTraining',
      ).length,
      hasWeaponMastery: features.some(
        (g) =>
          g.name.toLowerCase().includes('weapon mastery') ||
          g.choiceCatalog === 'weaponMastery',
      ),
    }
  }, [definition, classLevel])

  const choices = character.classChoices?.fighter ?? {}
  const [combatFeats, setCombatFeats] = useState<CompendiumFeatSummary[]>([])
  const [featsError, setFeatsError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void listFeats()
      .then((items) => {
        if (!cancelled) {
          setCombatFeats(items.filter((feat) => featMatchesType(feat, 'Combat')))
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setFeatsError(err instanceof Error ? err.message : 'Feats API unavailable')
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  function setBonusFeatAt(index: number, featId: string) {
    const next = [...(choices.bonusFeatIds ?? [])]
    while (next.length < grants.bonusFeatSlots) next.push('')
    next[index] = featId
    const cleaned = next.slice(0, grants.bonusFeatSlots).filter(Boolean)

    onPatchChoices({ bonusFeatIds: cleaned })

    const selected = combatFeats.find((feat) => feat.id === featId)
    if (!selected) return
    if (character.feats.some((feat) => feat.compendiumId === featId)) return
    const feat: Feat = {
      id: crypto.randomUUID(),
      compendiumId: selected.id,
      name: selected.name,
      type: selected.type,
      source: selected.source,
    }
    onChange({ feats: [...character.feats, feat] })
  }

  function setListChoice(
    key: 'weaponTrainingGroupIds' | 'advancedArmorTrainingIds' | 'advancedWeaponTrainingIds',
    index: number,
    value: string,
    slots: number,
  ) {
    const next = [...(choices[key] ?? [])]
    while (next.length < slots) next.push('')
    next[index] = value
    onPatchChoices({ [key]: next.slice(0, slots).filter(Boolean) })
  }

  return (
    <section className="space-y-4 rounded-sm border border-rule-dark/40 bg-parchment-light p-3">
      <div>
        <SectionTitle>Fighter Options</SectionTitle>
        <p className="mt-1 text-sm text-ink-muted">
          Assign bonus combat feats and weapon training choices for your Fighter levels.
        </p>
      </div>

      {grants.bonusFeatSlots > 0 ? (
        <div className="space-y-2">
          <p className="sheet-label">Bonus combat feats ({grants.bonusFeatSlots})</p>
          {featsError ? <p className="text-xs text-blood">{featsError}</p> : null}
          {Array.from({ length: grants.bonusFeatSlots }, (_, index) => (
            <select
              key={`bonus-feat-${index}`}
              className="w-full rounded-sm border border-rule bg-panel px-2 py-1.5 text-sm text-ink focus:border-forest-mid"
              value={choices.bonusFeatIds?.[index] ?? ''}
              onChange={(event) => setBonusFeatAt(index, event.target.value)}
              aria-label={`Fighter bonus combat feat ${index + 1}`}
            >
              <option value="">— Choose combat feat —</option>
              {combatFeats.map((feat) => (
                <option key={feat.id} value={feat.id}>
                  {feat.name}
                </option>
              ))}
            </select>
          ))}
        </div>
      ) : null}

      {grants.weaponTrainingSlots > 0 ? (
        <div className="space-y-2">
          <p className="sheet-label">Weapon training groups ({grants.weaponTrainingSlots})</p>
          {Array.from({ length: grants.weaponTrainingSlots }, (_, index) => (
            <select
              key={`weapon-group-${index}`}
              className="w-full rounded-sm border border-rule bg-panel px-2 py-1.5 text-sm text-ink focus:border-forest-mid"
              value={choices.weaponTrainingGroupIds?.[index] ?? ''}
              onChange={(event) =>
                setListChoice(
                  'weaponTrainingGroupIds',
                  index,
                  event.target.value,
                  grants.weaponTrainingSlots,
                )
              }
              aria-label={`Weapon training group ${index + 1}`}
            >
              <option value="">— Choose weapon group —</option>
              {definition.optionCatalogs.weaponGroups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>
          ))}
          {choices.weaponTrainingGroupIds?.map((groupId) => {
            const group = definition.optionCatalogs.weaponGroups.find((g) => g.id === groupId)
            if (!group) return null
            return (
              <p key={`wg-desc-${groupId}`} className="text-xs text-ink-muted">
                <strong>{group.name}:</strong> {group.weapons.join(', ')}
              </p>
            )
          })}
        </div>
      ) : null}

      {grants.advancedArmorSlots > 0 ? (
        <div className="space-y-2">
          <p className="sheet-label">
            Advanced armor training ({grants.advancedArmorSlots})
          </p>
          {Array.from({ length: grants.advancedArmorSlots }, (_, index) => (
            <select
              key={`aat-${index}`}
              className="w-full rounded-sm border border-rule bg-panel px-2 py-1.5 text-sm text-ink focus:border-forest-mid"
              value={choices.advancedArmorTrainingIds?.[index] ?? ''}
              onChange={(event) =>
                setListChoice(
                  'advancedArmorTrainingIds',
                  index,
                  event.target.value,
                  grants.advancedArmorSlots,
                )
              }
            >
              <option value="">— Choose option —</option>
              {definition.optionCatalogs.advancedArmorTraining.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </select>
          ))}
        </div>
      ) : null}

      {grants.advancedWeaponSlots > 0 ? (
        <div className="space-y-2">
          <p className="sheet-label">
            Advanced weapon training ({grants.advancedWeaponSlots})
          </p>
          {Array.from({ length: grants.advancedWeaponSlots }, (_, index) => (
            <select
              key={`awt-${index}`}
              className="w-full rounded-sm border border-rule bg-panel px-2 py-1.5 text-sm text-ink focus:border-forest-mid"
              value={choices.advancedWeaponTrainingIds?.[index] ?? ''}
              onChange={(event) =>
                setListChoice(
                  'advancedWeaponTrainingIds',
                  index,
                  event.target.value,
                  grants.advancedWeaponSlots,
                )
              }
            >
              <option value="">— Choose option —</option>
              {definition.optionCatalogs.advancedWeaponTraining.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </select>
          ))}
        </div>
      ) : null}

      {grants.hasWeaponMastery ? (
        <label className="block">
          <span className="sheet-label mb-1 block">Weapon mastery</span>
          <input
            type="text"
            className="w-full rounded-sm border border-rule bg-panel px-2 py-1.5 text-sm text-ink focus:border-forest-mid"
            value={choices.weaponMasteryWeaponName ?? ''}
            placeholder="Chosen weapon name"
            onChange={(event) =>
              onPatchChoices({ weaponMasteryWeaponName: event.target.value })
            }
          />
        </label>
      ) : null}
    </section>
  )
}

function Readout({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="sheet-label">{label}</p>
      <p className="font-display text-lg font-bold tabular-nums text-ink">{value}</p>
    </div>
  )
}
