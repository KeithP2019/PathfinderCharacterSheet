import { useMemo, useState, type FormEvent } from 'react'
import type { Character, FavoredClassBenefit } from '../../types/character'
import {
  CLASS_CATEGORY_LABELS,
  CLASS_CATEGORY_ORDER,
  type ClassCategory,
  type ClassSummary,
} from '../../types/compendium/classes'
import { useClassRules } from '../../hooks/useClassRules'
import {
  addExperience,
  effectiveAbilityModifier,
  formatHitDie,
  formatModifier,
  nextLevelXpThreshold,
  preferredClass,
  preferredClassId,
  updateClassLevelEntry,
  xpToNextLevel,
} from '../../lib/pathfinder'
import { PrimaryButton, SectionTitle } from '../ui/Form'

interface Props {
  character: Character
  onChange: (patch: Partial<Character> | ((prev: Character) => Character)) => void
}

const compactInput =
  'w-full rounded-sm border border-rule bg-panel px-1.5 py-1 text-center text-sm font-semibold tabular-nums text-ink focus:border-forest-mid'

const compactSelect =
  'w-full rounded-sm border border-rule bg-panel px-1.5 py-1 text-sm text-ink focus:border-forest-mid'

function groupCatalog(catalog: ClassSummary[]) {
  const groups = new Map<ClassCategory, ClassSummary[]>()
  for (const entry of catalog) {
    const list = groups.get(entry.category) ?? []
    list.push(entry)
    groups.set(entry.category, list)
  }
  for (const list of groups.values()) {
    list.sort((a, b) => a.name.localeCompare(b.name))
  }
  return CLASS_CATEGORY_ORDER.map((category) => ({
    category,
    label: CLASS_CATEGORY_LABELS[category],
    items: groups.get(category) ?? [],
  })).filter((group) => group.items.length > 0)
}

export function ClassesTab({ character, onChange }: Props) {
  const [xpGain, setXpGain] = useState('')
  const { catalog, catalogError, catalogLoading, rules } = useClassRules(character)
  const preferred = preferredClass(character.classLevels)
  const preferredId = preferredClassId(character.classLevels)
  const conBonus = effectiveAbilityModifier(character, 'constitution')
  const xpRemaining = xpToNextLevel(character.level, character.experience)
  const nextThreshold = nextLevelXpThreshold(character.level)
  const grouped = useMemo(() => groupCatalog(catalog), [catalog])

  const orphanOptions = useMemo(() => {
    const known = new Set(catalog.map((entry) => entry.id))
    const orphans = new Map<string, string>()
    for (const entry of character.classLevels) {
      if (!known.has(entry.classId)) {
        orphans.set(entry.classId, entry.className)
      }
    }
    return [...orphans.entries()].map(([id, name]) => ({ id, name }))
  }, [catalog, character.classLevels])

  function handleAddXp(event: FormEvent) {
    event.preventDefault()
    const amount = Math.max(0, Math.floor(Number(xpGain)) || 0)
    if (amount <= 0) return
    onChange((prev) => addExperience(prev, amount))
    setXpGain('')
  }

  return (
    <div className="space-y-4">
      <div>
        <SectionTitle>Class Progression</SectionTitle>
        <p className="mt-1 text-sm text-ink-muted">
          Medium advancement. Preferred class is the class taken at 1st level. Maximum HP is
          derived from each level’s hit points, Constitution, and favored-class +1 HP choices.
          Class list comes from the Classes API catalog.
        </p>
        {catalogLoading ? (
          <p className="mt-1 text-xs text-ink-muted">Loading class catalog…</p>
        ) : null}
        {catalogError ? (
          <p className="mt-1 text-xs text-blood">
            {catalogError}. Start the classes API on port 3004
            {catalog.length ? ' — using last-known catalog for this session.' : '.'}
          </p>
        ) : null}
      </div>

      <form
        onSubmit={handleAddXp}
        className="flex flex-wrap items-end gap-x-3 gap-y-2 rounded-sm border border-rule-dark/40 bg-parchment-light px-3 py-2"
      >
        <Readout label="XP" value={character.experience.toLocaleString()} />
        <Readout label="Level" value={String(character.level)} />
        <Readout
          label="Next level"
          value={
            nextThreshold === null
              ? 'Max'
              : `${nextThreshold.toLocaleString()}${
                  xpRemaining !== null ? ` (${xpRemaining.toLocaleString()} left)` : ''
                }`
          }
        />
        <label className="min-w-[7rem] flex-1 sm:flex-none">
          <span className="sheet-label mb-0.5 block">Add XP</span>
          <input
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            className={`${compactInput} sm:w-28`}
            value={xpGain}
            onChange={(e) => setXpGain(e.target.value)}
            placeholder="0"
            aria-label="Experience to add"
          />
        </label>
        <PrimaryButton type="submit" className="px-3 py-1.5" disabled={!xpGain || Number(xpGain) <= 0}>
          Add XP
        </PrimaryButton>
      </form>

      <div className="overflow-x-auto rounded-sm border border-rule-dark/40 bg-parchment-light">
        <div
          className="grid min-w-[44rem] items-center gap-x-2 border-b border-rule bg-parchment px-3 py-2"
          style={{
            gridTemplateColumns:
              '3.5rem minmax(8rem,1.2fr) 3.25rem 4.5rem 3.5rem minmax(9rem,1fr)',
          }}
        >
          <span className="sheet-label">Lvl</span>
          <span className="sheet-label">Class</span>
          <span className="sheet-label text-center">HD</span>
          <span className="sheet-label text-center">HP</span>
          <span className="sheet-label text-center">CON</span>
          <span className="sheet-label">Favored class</span>
        </div>

        <div className="divide-y divide-rule/60">
          {character.classLevels.map((entry) => {
            const isPreferred = entry.classId === preferredId
            const hitDie =
              rules.hitDieByClassId.get(entry.classId) ??
              catalog.find((c) => c.id === entry.classId)?.hitDie
            return (
              <div
                key={entry.level}
                className="grid min-w-[44rem] items-center gap-x-2 px-3 py-1.5"
                style={{
                  gridTemplateColumns:
                    '3.5rem minmax(8rem,1.2fr) 3.25rem 4.5rem 3.5rem minmax(9rem,1fr)',
                }}
              >
                <span className="text-center font-display text-sm font-bold tabular-nums text-forest">
                  {entry.level}
                </span>

                <select
                  className={compactSelect}
                  aria-label={`Class for level ${entry.level}`}
                  value={entry.classId}
                  disabled={catalog.length === 0 && orphanOptions.length === 0}
                  onChange={(e) => {
                    const selected = catalog.find((c) => c.id === e.target.value)
                    const orphan = orphanOptions.find((o) => o.id === e.target.value)
                    onChange((prev) =>
                      updateClassLevelEntry(
                        prev,
                        entry.level,
                        {
                          classId: e.target.value,
                          className: selected?.name ?? orphan?.name ?? e.target.value,
                          hitDie: selected?.hitDie,
                        },
                        catalog,
                      ),
                    )
                  }}
                >
                  {orphanOptions.map((orphan) => (
                    <option key={`orphan-${orphan.id}`} value={orphan.id}>
                      {orphan.name} (saved)
                    </option>
                  ))}
                  {grouped.map((group) => (
                    <optgroup key={group.category} label={group.label}>
                      {group.items.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>

                <span className="text-center text-sm font-semibold tabular-nums text-ink-muted">
                  {hitDie ? `d${hitDie}` : formatHitDie(entry.classId)}
                </span>

                <input
                  type="number"
                  min={1}
                  className={compactInput}
                  aria-label={`Hit points for level ${entry.level}`}
                  value={entry.hitPoints}
                  onChange={(e) =>
                    onChange((prev) =>
                      updateClassLevelEntry(prev, entry.level, {
                        hitPoints: Math.max(1, Number(e.target.value) || 1),
                      }),
                    )
                  }
                />

                <span
                  className="text-center text-sm font-semibold tabular-nums text-ink-muted"
                  aria-label={`Constitution bonus for level ${entry.level}`}
                  title="Current Constitution modifier (applied each level)"
                >
                  {formatModifier(conBonus)}
                </span>

                <select
                  className={compactSelect}
                  aria-label={`Favored class benefit for level ${entry.level}`}
                  value={entry.favoredBenefit ?? ''}
                  disabled={!isPreferred}
                  title={
                    isPreferred
                      ? 'Preferred-class bonus'
                      : `Only available for ${preferred} (1st-level class)`
                  }
                  onChange={(e) => {
                    const value = e.target.value
                    onChange((prev) =>
                      updateClassLevelEntry(prev, entry.level, {
                        favoredBenefit:
                          value === 'hp' || value === 'skill'
                            ? (value as FavoredClassBenefit)
                            : null,
                      }),
                    )
                  }}
                >
                  <option value="">—</option>
                  <option value="hp">+1 HP</option>
                  <option value="skill">+1 skill point</option>
                </select>
              </div>
            )
          })}
        </div>
      </div>

      <p className="text-xs text-ink-muted">
        Preferred class: <strong className="text-ink">{preferred}</strong>
        {' · '}
        Max HP: <strong className="text-ink tabular-nums">{character.hitPoints.max}</strong>
        {rules.definitionsAvailable ? (
          <>
            {' · '}
            Derived BAB {formatModifier(rules.bab)} · Fort {formatModifier(rules.saves.fortitude)} /
            Ref {formatModifier(rules.saves.reflex)} / Will {formatModifier(rules.saves.will)}
          </>
        ) : null}
      </p>
    </div>
  )
}

function Readout({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="sheet-label mb-0.5">{label}</p>
      <p className="truncate font-display text-sm font-bold tabular-nums text-ink">{value}</p>
    </div>
  )
}
