import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, ChevronRight, Plus, Search, X } from 'lucide-react'
import {
  getSpellDetail,
  listClassSpells,
  type CompendiumSpellDetail,
  type CompendiumSpellSummary,
} from '../../api/compendium'
import { useClassRules } from '../../hooks/useClassRules'
import type { Character, Spell } from '../../types/character'
import { primarySpellcastingClass } from '../../lib/pathfinder'
import { SecondaryButton, SectionTitle } from '../ui/Form'

interface Props {
  character: Character
  onChange: (patch: Partial<Character>) => void
}

export function SpellsTab({ character, onChange }: Props) {
  const { spells, spellSlots } = character
  const { rules } = useClassRules(character)
  const castingClasses = rules.spellcastingByClass
  const legacyCaster = primarySpellcastingClass(character.classLevels)
  const [activeCasterId, setActiveCasterId] = useState<string | null>(null)

  const activeCaster =
    castingClasses.find((entry) => entry.classId === activeCasterId) ??
    castingClasses[0] ??
    null

  const casterListClass =
    activeCaster?.spellListClass ??
    activeCaster?.classId ??
    legacyCaster

  const displaySlots = activeCaster?.slots ?? spellSlots.max

  useEffect(() => {
    if (castingClasses.length === 0) {
      setActiveCasterId(null)
      return
    }
    if (!activeCasterId || !castingClasses.some((c) => c.classId === activeCasterId)) {
      setActiveCasterId(castingClasses[0]!.classId)
    }
  }, [castingClasses, activeCasterId])

  const [expandedLevels, setExpandedLevels] = useState<Set<number>>(
    () => new Set(spells.map((spell) => spell.level)),
  )
  const [pickerLevel, setPickerLevel] = useState<number | null>(null)
  const [available, setAvailable] = useState<CompendiumSpellSummary[]>([])
  const [loadingSpells, setLoadingSpells] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [detailSpell, setDetailSpell] = useState<Spell | null>(null)

  function setSlotUsed(level: number, used: number) {
    const max = spellSlots.max[level] ?? 0
    const nextUsed = [...spellSlots.used]
    nextUsed[level] = Math.min(max, Math.max(0, used))
    onChange({ spellSlots: { ...spellSlots, used: nextUsed } })
  }

  function setSlotMax(level: number, max: number) {
    const nextMax = [...spellSlots.max]
    const nextUsed = [...spellSlots.used]
    nextMax[level] = Math.max(0, max)
    nextUsed[level] = Math.min(nextUsed[level] ?? 0, nextMax[level])
    onChange({ spellSlots: { max: nextMax, used: nextUsed } })
  }

  function updateSpell(id: string, patch: Partial<Spell>) {
    onChange({
      spells: spells.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    })
  }

  function removeSpell(id: string) {
    onChange({ spells: spells.filter((s) => s.id !== id) })
  }

  function addSpell(level: number, selected: CompendiumSpellSummary) {
    const spell: Spell = {
      id: crypto.randomUUID(),
      compendiumId: selected.id,
      name: selected.name,
      level,
      school: selected.school,
      source: selected.source,
      prepared: 1,
      cast: 0,
    }
    onChange({ spells: [...spells, spell] })
    setPickerLevel(null)
    setSearch('')
  }

  function resetDaily() {
    onChange({
      spellSlots: { ...spellSlots, used: spellSlots.max.map(() => 0) },
      spells: spells.map((s) => ({ ...s, cast: 0 })),
    })
  }

  function toggleLevel(level: number) {
    setExpandedLevels((current) => {
      const next = new Set(current)
      if (next.has(level)) next.delete(level)
      else next.add(level)
      return next
    })
  }

  async function openPicker(level: number) {
    if (!casterListClass) return
    setExpandedLevels((current) => new Set(current).add(level))
    setPickerLevel(level)
    setSearch('')
    setLoadError(null)
    setLoadingSpells(true)
    try {
      setAvailable(await listClassSpells(casterListClass, level))
    } catch (error) {
      setAvailable([])
      setLoadError(
        error instanceof Error
          ? error.message
          : 'Unable to load spells from the compendium.',
      )
    } finally {
      setLoadingSpells(false)
    }
  }

  const filteredAvailable = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return available
    return available.filter(
      (spell) =>
        spell.name.toLowerCase().includes(query) ||
        spell.school.toLowerCase().includes(query),
    )
  }, [available, search])

  return (
    <div className="space-y-6">
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <SectionTitle>Spell Slots</SectionTitle>
            <p className="mt-1 text-sm text-ink-muted">
              Track daily slots for prepared or spontaneous casting. Max slots remain editable.
              {activeCaster
                ? ` Showing ${activeCaster.className} (class level ${activeCaster.classLevel}) table when available.`
                : ''}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {activeCaster ? (
              <SecondaryButton
                onClick={() =>
                  onChange({
                    spellSlots: {
                      max: [...activeCaster.slots],
                      used: activeCaster.slots.map((max, i) =>
                        Math.min(spellSlots.used[i] ?? 0, max),
                      ),
                    },
                  })
                }
              >
                Use {activeCaster.className} table
              </SecondaryButton>
            ) : null}
            <SecondaryButton onClick={resetDaily}>Reset Daily Uses</SecondaryButton>
          </div>
        </div>

        {castingClasses.length > 1 ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {castingClasses.map((caster) => (
              <button
                key={caster.classId}
                type="button"
                onClick={() => setActiveCasterId(caster.classId)}
                className={`rounded-sm border px-2 py-1 text-xs font-semibold uppercase tracking-wide ${
                  activeCaster?.classId === caster.classId
                    ? 'border-forest bg-forest/10 text-forest'
                    : 'border-rule text-ink-muted hover:border-forest-mid'
                }`}
              >
                {caster.className} {caster.classLevel}
              </button>
            ))}
          </div>
        ) : null}

        {castingClasses.length > 0 ? (
          <div className="mt-2 space-y-1 text-xs text-ink-muted">
            {castingClasses.map((caster) => (
              <p key={`summary-${caster.classId}`}>
                {caster.className}: {caster.type}
                {caster.spellListClass ? ` · list “${caster.spellListClass}”` : ''}
                {caster.ability ? ` · ${caster.ability}` : ''}
              </p>
            ))}
          </div>
        ) : null}

        <div className="mt-3 flex max-w-full gap-1.5 overflow-x-auto pb-1">
          {displaySlots.map((suggestedMax, level) => {
            const max = spellSlots.max[level] ?? suggestedMax
            return (
            <div
              key={level}
              className={`w-[4.5rem] shrink-0 rounded-sm border px-1.5 py-2 text-center ${
                max > 0
                  ? 'border-rule-dark/40 bg-parchment-light'
                  : 'border-rule/50 bg-parchment/40 opacity-60'
              }`}
            >
              <p className="sheet-label">Lvl {level}</p>
              <p className="font-display text-base font-bold tabular-nums">
                {spellSlots.used[level] ?? 0}/{max}
              </p>
              {activeCaster && suggestedMax !== max ? (
                <p className="text-[0.6rem] text-ink-muted">table {suggestedMax}</p>
              ) : null}
              <div className="mt-1 flex justify-center gap-1">
                <button
                  type="button"
                  className="rounded-sm border border-rule px-1.5 py-0.5 text-[0.65rem] hover:bg-panel disabled:opacity-40"
                  disabled={(spellSlots.used[level] ?? 0) >= max || max === 0}
                  onClick={() => setSlotUsed(level, (spellSlots.used[level] ?? 0) + 1)}
                >
                  Use
                </button>
                <button
                  type="button"
                  className="rounded-sm border border-rule px-1.5 py-0.5 text-[0.65rem] hover:bg-panel disabled:opacity-40"
                  disabled={(spellSlots.used[level] ?? 0) <= 0}
                  onClick={() => setSlotUsed(level, (spellSlots.used[level] ?? 0) - 1)}
                >
                  −
                </button>
              </div>
              <div className="mt-1">
                <label className="sr-only">Max slots level {level}</label>
                <input
                  type="number"
                  min={0}
                  className="w-full rounded-sm border border-rule bg-panel px-1 py-0.5 text-center text-xs tabular-nums"
                  value={max}
                  onChange={(e) => setSlotMax(level, Number(e.target.value) || 0)}
                  title="Edit max slots"
                />
              </div>
            </div>
            )
          })}
        </div>
      </section>

      <section>
        <div>
          <SectionTitle>Spell List</SectionTitle>
          <p className="mt-1 text-sm text-ink-muted">
            {casterListClass
              ? `Choose from the ${casterListClass} list. “Ready” can represent prepared copies or an innate spell known.`
              : 'Spell selection needs a casting class with a spell list. Add a caster on the Classes tab.'}
          </p>
        </div>

        <div className="mt-3 space-y-1.5">
          {Array.from({ length: 10 }, (_, level) => {
            const levelSpells = spells
              .filter((spell) => spell.level === level)
              .sort((a, b) => a.name.localeCompare(b.name))
            const expanded = expandedLevels.has(level)

            return (
              <div
                key={level}
                className="overflow-hidden rounded-sm border border-rule-dark/40 bg-parchment-light"
              >
                <div className="flex min-h-9 items-center gap-2 px-2">
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-left"
                    onClick={() => toggleLevel(level)}
                    aria-expanded={expanded}
                  >
                    {expanded ? (
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                    )}
                    <span className="font-display text-xs font-bold tracking-wider text-forest uppercase">
                      Level {level}
                    </span>
                    <span className="text-xs text-ink-muted">
                      {levelSpells.length} {levelSpells.length === 1 ? 'spell' : 'spells'}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={!casterListClass}
                    onClick={() => void openPicker(level)}
                    className="inline-flex items-center gap-1 rounded-sm px-1.5 py-1 text-[0.65rem] font-semibold uppercase tracking-wide text-forest hover:bg-forest/10 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus className="h-3 w-3" />
                    Add
                  </button>
                </div>

                {expanded ? (
                  <div className="border-t border-rule">
                    {pickerLevel === level ? (
                      <SpellPicker
                        level={level}
                        spells={filteredAvailable}
                        search={search}
                        loading={loadingSpells}
                        error={loadError}
                        onSearch={setSearch}
                        onSelect={(spell) => addSpell(level, spell)}
                        onClose={() => setPickerLevel(null)}
                      />
                    ) : null}

                    {levelSpells.length === 0 ? (
                      <p className="px-3 py-2 text-xs text-ink-muted">
                        No active spells at this level.
                      </p>
                    ) : (
                      <div
                        className="grid items-center gap-x-2 gap-y-1 px-3 py-2"
                        style={{
                          gridTemplateColumns:
                            'minmax(8rem, 1fr) 5rem 4.5rem 3rem 3rem 1.5rem',
                        }}
                      >
                        <span className="sheet-label pb-1">Spell</span>
                        <span className="sheet-label pb-1">School</span>
                        <span className="sheet-label pb-1 text-center">Details</span>
                        <span className="sheet-label pb-1 text-center">Ready</span>
                        <span className="sheet-label pb-1 text-center">Cast</span>
                        <span className="sheet-label pb-1" />

                        {levelSpells.map((spell) => (
                          <SpellRow
                            key={spell.id}
                            spell={spell}
                            onChange={(patch) => updateSpell(spell.id, patch)}
                            onDetails={() => setDetailSpell(spell)}
                            onRemove={() => removeSpell(spell.id)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      </section>

      {detailSpell ? (
        <SpellDetailModal spell={detailSpell} onClose={() => setDetailSpell(null)} />
      ) : null}
    </div>
  )
}

const compactNumberInput =
  'w-12 rounded-sm border border-rule bg-panel px-1 py-1 text-center text-sm font-semibold tabular-nums text-ink focus:border-forest-mid'

function SpellRow({
  spell,
  onChange,
  onDetails,
  onRemove,
}: {
  spell: Spell
  onChange: (patch: Partial<Spell>) => void
  onDetails: () => void
  onRemove: () => void
}) {
  return (
    <div className="contents">
      <span className="truncate text-sm font-semibold text-ink" title={spell.name}>
        {spell.name}
      </span>
      <span className="truncate text-xs capitalize text-ink-muted" title={spell.school}>
        {spell.school || '—'}
      </span>
      <button
        type="button"
        onClick={onDetails}
        className="rounded-sm border border-rule px-1.5 py-1 text-[0.65rem] font-semibold uppercase tracking-wide text-forest hover:bg-forest/10"
      >
        Details
      </button>
      <input
        type="number"
        className={compactNumberInput}
        aria-label={`${spell.name} ready`}
        min={0}
        value={spell.prepared}
        onChange={(event) =>
          onChange({ prepared: Math.max(0, Number(event.target.value) || 0) })
        }
      />
      <input
        type="number"
        className={compactNumberInput}
        aria-label={`${spell.name} cast`}
        min={0}
        value={spell.cast}
        onChange={(event) =>
          onChange({ cast: Math.max(0, Number(event.target.value) || 0) })
        }
      />
      <button
        type="button"
        aria-label={`Remove ${spell.name}`}
        onClick={onRemove}
        className="rounded-sm px-1 py-1 text-sm text-blood/70 transition hover:bg-blood/10 hover:text-blood"
      >
        ×
      </button>
    </div>
  )
}

function SpellPicker({
  level,
  spells,
  search,
  loading,
  error,
  onSearch,
  onSelect,
  onClose,
}: {
  level: number
  spells: CompendiumSpellSummary[]
  search: string
  loading: boolean
  error: string | null
  onSearch: (value: string) => void
  onSelect: (spell: CompendiumSpellSummary) => void
  onClose: () => void
}) {
  return (
    <div className="border-b border-rule bg-parchment/50 p-2">
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            className="w-full rounded-sm border border-rule bg-panel py-1 pr-2 pl-7 text-sm text-ink focus:border-forest-mid"
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder={`Search level ${level} spells…`}
            autoFocus
          />
        </div>
        <button
          type="button"
          aria-label="Close spell selector"
          onClick={onClose}
          className="rounded-sm p-1 text-ink-muted hover:bg-panel hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {loading ? <p className="px-1 pt-2 text-xs text-ink-muted">Loading spells…</p> : null}
      {error ? (
        <p className="px-1 pt-2 text-xs text-blood">
          {error}. Start the compendium API on port 3001 and try again.
        </p>
      ) : null}
      {!loading && !error ? (
        <div className="mt-2 max-h-48 overflow-y-auto rounded-sm border border-rule bg-panel">
          {spells.length === 0 ? (
            <p className="px-2 py-2 text-xs text-ink-muted">No matching spells.</p>
          ) : (
            spells.map((spell) => (
              <button
                key={spell.id}
                type="button"
                onClick={() => onSelect(spell)}
                className="flex w-full items-center justify-between gap-3 border-b border-rule/60 px-2 py-1.5 text-left last:border-b-0 hover:bg-parchment-light"
              >
                <span className="truncate text-sm font-semibold text-ink">{spell.name}</span>
                <span className="shrink-0 text-[0.65rem] capitalize text-ink-muted">
                  {spell.school}
                </span>
              </button>
            ))
          )}
        </div>
      ) : null}
    </div>
  )
}

function SpellDetailModal({
  spell,
  onClose,
}: {
  spell: Spell
  onClose: () => void
}) {
  const [detail, setDetail] = useState<CompendiumSpellDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    let cancelled = false
    const id = spell.compendiumId

    setLoading(true)
    setDetail(null)
    setUnavailable(false)

    if (!id) {
      setLoading(false)
      setUnavailable(true)
      return
    }

    void getSpellDetail(id).then((data) => {
      if (cancelled) return
      if (data) {
        setDetail(data)
        setUnavailable(false)
      } else {
        setDetail(null)
        setUnavailable(true)
      }
      setLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [spell.compendiumId])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="sheet-panel flex max-h-[min(85vh,40rem)] w-full max-w-xl flex-col shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="spell-detail-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-rule px-4 py-3">
          <div className="min-w-0">
            <p className="sheet-label">Spell Details</p>
            <h2
              id="spell-detail-title"
              className="mt-0.5 truncate font-display text-xl font-bold text-forest"
            >
              {detail?.name ?? spell.name}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close spell details"
            onClick={onClose}
            className="rounded-sm p-1 text-ink-muted hover:bg-parchment hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          {loading ? <p className="text-sm text-ink-muted">Loading details…</p> : null}
          {!loading && unavailable ? (
            <p className="text-sm text-ink-muted">Content not available.</p>
          ) : null}
          {detail && !loading ? <SpellDetailBody detail={detail} /> : null}
        </div>
      </div>
    </div>
  )
}

function SpellDetailBody({ detail }: { detail: CompendiumSpellDetail }) {
  const descriptors = detail.descriptors ?? []
  const levelsList = detail.levels ?? []

  const schoolLine = [
    detail.school,
    detail.subschool ? `(${detail.subschool})` : null,
    descriptors.length > 0 ? `[${descriptors.join(', ')}]` : null,
  ]
    .filter(Boolean)
    .join(' ')

  const levels = levelsList
    .map((entry) => `${capitalize(entry.class)} ${entry.level}`)
    .join(', ')

  const fields: { label: string; value: string | null | undefined }[] = [
    { label: 'School', value: schoolLine || null },
    { label: 'Level', value: levels || null },
    { label: 'Casting Time', value: detail.castingTime },
    { label: 'Components', value: detail.components },
    { label: 'Range', value: detail.range },
    { label: 'Target', value: detail.target },
    { label: 'Area', value: detail.area },
    { label: 'Effect', value: detail.effect },
    { label: 'Duration', value: detail.duration },
    { label: 'Saving Throw', value: detail.savingThrow },
    { label: 'Spell Resistance', value: detail.spellResistance },
    { label: 'Source', value: detail.source },
  ]

  return (
    <div className="space-y-3">
      <dl className="space-y-1.5">
        {fields.map((field) =>
          field.value ? (
            <div key={field.label} className="grid grid-cols-[7.5rem_1fr] gap-x-3 text-sm">
              <dt className="sheet-label pt-0.5">{field.label}</dt>
              <dd className="text-ink">{field.value}</dd>
            </div>
          ) : null,
        )}
      </dl>

      <div>
        <p className="sheet-label mb-1">Description</p>
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">
          {detail.description}
        </p>
      </div>

      {detail.url ? (
        <p className="text-xs text-ink-muted">
          Reference:{' '}
          <a
            href={detail.url}
            target="_blank"
            rel="noreferrer"
            className="text-forest underline underline-offset-2"
          >
            {detail.url}
          </a>
        </p>
      ) : null}
    </div>
  )
}

function capitalize(value: string): string {
  if (!value) return value
  return value.charAt(0).toUpperCase() + value.slice(1)
}
