import { useEffect, useMemo, useState } from 'react'
import { Plus, Search, X } from 'lucide-react'
import {
  featMatchesType,
  getFeatDetail,
  listFeats,
  uniqueFeatTypes,
  type CompendiumFeatDetail,
  type CompendiumFeatSummary,
} from '../../api/featsCompendium'
import { useClassRules } from '../../hooks/useClassRules'
import type { Character, Feat } from '../../types/character'
import { PrimaryButton, SectionTitle } from '../ui/Form'

interface Props {
  character: Character
  onChange: (patch: Partial<Character>) => void
}

export function FeatsTab({ character, onChange }: Props) {
  const feats = character.feats
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerMode, setPickerMode] = useState<'general' | 'combat'>('general')
  const [detailFeat, setDetailFeat] = useState<Feat | null>(null)
  const { rules } = useClassRules(character)

  const selected = [...feats].sort((a, b) => a.name.localeCompare(b.name))
  const bonusFeatIds = new Set(
    Object.values(character.classChoices ?? {}).flatMap(
      (choices) => choices.bonusFeatIds ?? [],
    ),
  )
  const generalFeatCount = feats.filter(
    (feat) => !bonusFeatIds.has(feat.compendiumId),
  ).length
  const combatFeatCount = feats.filter((feat) =>
    feat.type
      .split(',')
      .map((token) => token.trim().toLowerCase())
      .includes('combat'),
  ).length

  const overGeneral = generalFeatCount > rules.featBudget.generalSlots
  const overBonus =
    bonusFeatIds.size > rules.featBudget.bonusFeatSlots ||
    (rules.featBudget.combatBonusFeatSlots > 0 &&
      combatFeatCount > rules.featBudget.generalSlots + rules.featBudget.combatBonusFeatSlots)

  function addFeat(selectedFeat: CompendiumFeatSummary) {
    const feat: Feat = {
      id: crypto.randomUUID(),
      compendiumId: selectedFeat.id,
      name: selectedFeat.name,
      type: selectedFeat.type,
      source: selectedFeat.source,
    }
    onChange({ feats: [...feats, feat] })
    setPickerOpen(false)
  }

  function removeFeat(id: string) {
    onChange({ feats: feats.filter((feat) => feat.id !== id) })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <SectionTitle>Feats</SectionTitle>
          <p className="mt-1 text-sm text-ink-muted">
            Chosen feats for this character. Use ? to review the full write-up.
            Class bonus feats (e.g. Fighter combat feats) can also be assigned on
            the class tab; both surfaces share the character’s feat list and
            `classChoices` picks.
          </p>
          <div className="mt-2 space-y-1 text-sm">
            <p className={overGeneral ? 'font-semibold text-blood' : 'text-ink'}>
              General feat slots: {generalFeatCount} / {rules.featBudget.generalSlots}
              {overGeneral ? ' — over entitlement' : ''}
            </p>
            {rules.featBudget.bonusFeatSlots > 0 ? (
              <p className={overBonus ? 'font-semibold text-blood' : 'text-ink'}>
                Class bonus feat slots: {bonusFeatIds.size} /{' '}
                {rules.featBudget.bonusFeatSlots}
                {rules.featBudget.combatBonusFeatSlots > 0
                  ? ` (${rules.featBudget.combatBonusFeatSlots} combat-tagged)`
                  : ''}
              </p>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {rules.featBudget.combatBonusFeatSlots > 0 ? (
            <button
              type="button"
              onClick={() => {
                setPickerMode('combat')
                setPickerOpen(true)
              }}
              className="inline-flex items-center gap-1.5 rounded-sm border border-rule-dark/50 bg-parchment-light px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-forest transition hover:border-forest-mid hover:bg-parchment"
            >
              <Plus className="h-3.5 w-3.5" />
              Add combat bonus
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => {
              setPickerMode('general')
              setPickerOpen(true)
            }}
            className="inline-flex items-center gap-1.5 rounded-sm border border-rule-dark/50 bg-parchment-light px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-forest transition hover:border-forest-mid hover:bg-parchment"
          >
            <Plus className="h-3.5 w-3.5" />
            Add a new feat
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-sm border border-rule-dark/40 bg-parchment-light">
        {selected.length === 0 ? (
          <p className="px-3 py-4 text-sm text-ink-muted">No feats selected yet.</p>
        ) : (
          <ul className="divide-y divide-rule/70">
            {selected.map((feat) => (
              <li key={feat.id} className="flex items-center gap-2 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink" title={feat.name}>
                    {feat.name}
                    {bonusFeatIds.has(feat.compendiumId) ? (
                      <span className="ml-2 text-[0.65rem] font-bold tracking-wide text-forest uppercase">
                        Bonus
                      </span>
                    ) : null}
                  </p>
                  <p className="truncate text-xs text-ink-muted">{feat.type || '—'}</p>
                </div>
                <HelpIconButton
                  label={`Details for ${feat.name}`}
                  onClick={() => setDetailFeat(feat)}
                />
                <button
                  type="button"
                  aria-label={`Remove ${feat.name}`}
                  onClick={() => removeFeat(feat.id)}
                  className="rounded-sm px-1 py-1 text-sm text-blood/70 transition hover:bg-blood/10 hover:text-blood"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {pickerOpen ? (
        <FeatPickerDialog
          alreadySelectedIds={new Set(feats.map((feat) => feat.compendiumId))}
          initialTypeFilter={pickerMode === 'combat' ? 'Combat' : ''}
          onAdd={addFeat}
          onClose={() => setPickerOpen(false)}
        />
      ) : null}

      {detailFeat ? (
        <FeatDetailModal feat={detailFeat} onClose={() => setDetailFeat(null)} />
      ) : null}
    </div>
  )
}

function HelpIconButton({
  label,
  onClick,
}: {
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-forest/50 text-[0.7rem] font-bold leading-none text-forest transition hover:bg-forest/10"
    >
      ?
    </button>
  )
}

function FeatPickerDialog({
  alreadySelectedIds,
  onAdd,
  onClose,
  initialTypeFilter = '',
}: {
  alreadySelectedIds: Set<string>
  onAdd: (feat: CompendiumFeatSummary) => void
  onClose: () => void
  initialTypeFilter?: string
}) {
  const [feats, setFeats] = useState<CompendiumFeatSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [typeFilter, setTypeFilter] = useState(initialTypeFilter)
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [detail, setDetail] = useState<CompendiumFeatDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailUnavailable, setDetailUnavailable] = useState(false)

  const types = useMemo(() => uniqueFeatTypes(feats), [feats])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return feats.filter((feat) => {
      if (!featMatchesType(feat, typeFilter)) return false
      if (!query) return true
      return (
        feat.name.toLowerCase().includes(query) ||
        feat.type.toLowerCase().includes(query) ||
        (feat.source ?? '').toLowerCase().includes(query)
      )
    })
  }, [feats, search, typeFilter])

  const selectedSummary = filtered.find((feat) => feat.id === selectedId) ?? null
  const alreadyAdded = selectedSummary
    ? alreadySelectedIds.has(selectedSummary.id)
    : false
  const canAddMultiple = detail?.multiples === true
  const addDisabled = !selectedSummary || (alreadyAdded && !canAddMultiple)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    void listFeats()
      .then((items) => {
        if (!cancelled) setFeats(items)
      })
      .catch((err) => {
        if (!cancelled) {
          setFeats([])
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load feats from the compendium.',
          )
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (selectedId && !filtered.some((feat) => feat.id === selectedId)) {
      setSelectedId(null)
    }
  }, [filtered, selectedId])

  useEffect(() => {
    if (!selectedId) {
      setDetail(null)
      setDetailLoading(false)
      setDetailUnavailable(false)
      return
    }

    let cancelled = false
    setDetailLoading(true)
    setDetail(null)
    setDetailUnavailable(false)
    void getFeatDetail(selectedId).then((data) => {
      if (cancelled) return
      setDetail(data)
      setDetailUnavailable(!data)
      setDetailLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [selectedId])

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
        className="sheet-panel flex h-[min(90vh,44rem)] w-full max-w-5xl flex-col overflow-hidden shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="feat-picker-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-rule px-4 py-3">
          <div>
            <p className="sheet-label">Compendium</p>
            <h2
              id="feat-picker-title"
              className="mt-0.5 font-display text-xl font-bold text-forest"
            >
              Add a new feat
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close feat picker"
            onClick={onClose}
            className="rounded-sm p-1 text-ink-muted hover:bg-parchment hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[minmax(16rem,20rem)_1fr]">
          <div className="flex min-h-0 max-h-[40%] flex-col border-b border-rule md:max-h-none md:border-r md:border-b-0">
            <div className="space-y-2 border-b border-rule px-3 py-2">
              <label className="block">
                <span className="sheet-label mb-1 block">Feat type</span>
                <select
                  className="w-full rounded-sm border border-rule bg-panel px-2 py-1.5 text-sm text-ink focus:border-forest-mid"
                  value={typeFilter}
                  onChange={(event) => setTypeFilter(event.target.value)}
                >
                  <option value="">All types</option>
                  {types.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                <input
                  type="search"
                  className="w-full rounded-sm border border-rule bg-panel py-1.5 pr-2 pl-7 text-sm text-ink focus:border-forest-mid"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search feats…"
                  autoFocus
                />
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {loading ? (
                <p className="px-3 py-3 text-sm text-ink-muted">Loading feats…</p>
              ) : null}
              {error ? (
                <p className="px-3 py-3 text-sm text-blood">
                  {error}. Start the feats API on port 3003 and try again.
                </p>
              ) : null}
              {!loading && !error && filtered.length === 0 ? (
                <p className="px-3 py-3 text-sm text-ink-muted">No matching feats.</p>
              ) : null}
              {!loading && !error
                ? filtered.map((feat) => {
                    const isSelected = feat.id === selectedId
                    const isAdded = alreadySelectedIds.has(feat.id)
                    return (
                      <button
                        key={feat.id}
                        type="button"
                        onClick={() => setSelectedId(feat.id)}
                        className={`flex w-full items-start justify-between gap-2 border-b border-rule/60 px-3 py-1.5 text-left last:border-b-0 ${
                          isSelected
                            ? 'bg-forest/10'
                            : 'hover:bg-parchment-light'
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-ink">
                            {feat.name}
                          </span>
                          <span className="block truncate text-[0.65rem] text-ink-muted">
                            {feat.type}
                          </span>
                        </span>
                        {isAdded ? (
                          <span className="shrink-0 pt-0.5 text-[0.6rem] font-semibold tracking-wide text-forest uppercase">
                            Added
                          </span>
                        ) : null}
                      </button>
                    )
                  })
                : null}
            </div>
          </div>

          <div className="flex min-h-0 flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
              {!selectedSummary ? (
                <p className="text-sm text-ink-muted">Select a feat to see its details.</p>
              ) : null}
              {selectedSummary && detailLoading ? (
                <p className="text-sm text-ink-muted">Loading details…</p>
              ) : null}
              {selectedSummary && !detailLoading && detailUnavailable ? (
                <p className="text-sm text-ink-muted">Content not available.</p>
              ) : null}
              {detail && !detailLoading ? <FeatDetailBody detail={detail} /> : null}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-rule px-4 py-3">
          {alreadyAdded && !canAddMultiple ? (
            <p className="mr-auto text-xs text-ink-muted">This feat is already on the sheet.</p>
          ) : null}
          <PrimaryButton
            disabled={addDisabled}
            onClick={() => {
              if (selectedSummary) onAdd(selectedSummary)
            }}
          >
            Add
          </PrimaryButton>
        </div>
      </div>
    </div>
  )
}

function FeatDetailModal({
  feat,
  onClose,
}: {
  feat: Feat
  onClose: () => void
}) {
  const [detail, setDetail] = useState<CompendiumFeatDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setDetail(null)
    setUnavailable(false)

    if (!feat.compendiumId) {
      setLoading(false)
      setUnavailable(true)
      return
    }

    void getFeatDetail(feat.compendiumId).then((data) => {
      if (cancelled) return
      setDetail(data)
      setUnavailable(!data)
      setLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [feat.compendiumId])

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
        className="sheet-panel flex max-h-[min(85vh,42rem)] w-full max-w-xl flex-col shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="feat-detail-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-rule px-4 py-3">
          <div className="min-w-0">
            <p className="sheet-label">Feat Details</p>
            <h2
              id="feat-detail-title"
              className="mt-0.5 truncate font-display text-xl font-bold text-forest"
            >
              {detail?.name ?? feat.name}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close feat details"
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
          {detail && !loading ? <FeatDetailBody detail={detail} /> : null}
        </div>
      </div>
    </div>
  )
}

function FeatDetailBody({ detail }: { detail: CompendiumFeatDetail }) {
  const tags = detail.tags ?? []
  const fields: { label: string; value: string | null | undefined }[] = [
    { label: 'Type', value: detail.type },
    { label: 'Prerequisites', value: detail.prerequisites },
    { label: 'Prerequisite Feats', value: detail.prerequisiteFeats },
    { label: 'Prerequisite Skills', value: detail.prerequisiteSkills },
    { label: 'Race', value: detail.raceName },
    { label: 'Goal', value: detail.goal },
    { label: 'Source', value: detail.source },
    { label: 'Suggested Traits', value: detail.suggestedTraits },
    { label: 'Note', value: detail.note },
    { label: 'Tags', value: tags.length > 0 ? tags.join(', ') : null },
    { label: 'Taken Multiple Times', value: detail.multiples ? 'Yes' : null },
  ]

  return (
    <div className="space-y-3">
      <h3 className="font-display text-lg font-bold text-forest">{detail.name}</h3>
      <dl className="space-y-1.5">
        {fields.map((field) =>
          field.value ? (
            <div key={field.label} className="grid grid-cols-[8.5rem_1fr] gap-x-3 text-sm">
              <dt className="sheet-label pt-0.5">{field.label}</dt>
              <dd className="text-ink">{field.value}</dd>
            </div>
          ) : null,
        )}
      </dl>

      {detail.description ? (
        <DetailBlock title="Description" text={detail.description} />
      ) : null}
      {detail.benefit ? <DetailBlock title="Benefit" text={detail.benefit} /> : null}
      {detail.normal ? <DetailBlock title="Normal" text={detail.normal} /> : null}
      {detail.special ? <DetailBlock title="Special" text={detail.special} /> : null}
      {detail.completionBenefit ? (
        <DetailBlock title="Completion Benefit" text={detail.completionBenefit} />
      ) : null}
    </div>
  )
}

function DetailBlock({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <p className="sheet-label mb-1">{title}</p>
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">{text}</p>
    </div>
  )
}
