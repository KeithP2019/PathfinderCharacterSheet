import { useEffect, useState } from 'react'
import { ChevronDown, ChevronRight, Plus, Search, X } from 'lucide-react'
import {
  getEquipmentDetail,
  listEquipment,
  parseEquipmentWeight,
  type CompendiumEquipmentDetail,
  type CompendiumEquipmentSummary,
  type EquipmentKind,
} from '../../api/equipmentCompendium'
import type { Character, EquipmentItem } from '../../types/character'
import { SectionTitle } from '../ui/Form'

interface Props {
  character: Character
  onChange: (patch: Partial<Character>) => void
}

const textInputClass =
  'w-full min-w-0 rounded-sm border border-rule bg-panel px-1.5 py-1 text-sm text-ink focus:border-forest-mid'
const numInputClass =
  'w-12 rounded-sm border border-rule bg-panel px-1 py-1 text-center text-sm font-semibold tabular-nums text-ink focus:border-forest-mid'

export function EquipmentTab({ character, onChange }: Props) {
  const items = character.equipment
  const totalWeight = items.reduce((sum, i) => sum + i.weight * i.quantity, 0)
  const [expanded, setExpanded] = useState<Set<EquipmentKind>>(
    () =>
      new Set(
        items
          .map((item) => item.kind)
          .filter((kind): kind is EquipmentKind => Boolean(kind)),
      ),
  )
  const [pickerKind, setPickerKind] = useState<EquipmentKind | null>(null)
  const [detailItem, setDetailItem] = useState<EquipmentItem | null>(null)

  function updateItem(id: string, patch: Partial<EquipmentItem>) {
    onChange({
      equipment: items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    })
  }

  function removeItem(id: string) {
    onChange({ equipment: items.filter((item) => item.id !== id) })
  }

  function addItem(selected: CompendiumEquipmentSummary) {
    const item: EquipmentItem = {
      id: crypto.randomUUID(),
      compendiumId: selected.id,
      kind: selected.kind,
      name: selected.name,
      cost: selected.cost,
      source: selected.source,
      quantity: 1,
      weight: parseEquipmentWeight(selected.weight),
      equipped: false,
      notes: '',
    }
    onChange({ equipment: [...items, item] })
    setPickerKind(null)
  }

  function toggleSection(kind: EquipmentKind) {
    setExpanded((current) => {
      const next = new Set(current)
      if (next.has(kind)) next.delete(kind)
      else next.add(kind)
      return next
    })
  }

  function openPicker(kind: EquipmentKind) {
    setExpanded((current) => new Set(current).add(kind))
    setPickerKind(kind)
  }

  return (
    <div className="space-y-4">
      <div>
        <SectionTitle>Equipment</SectionTitle>
        <p className="mt-1 text-sm text-ink-muted">
          Add items from the Pathfinder compendium. Total weight:{' '}
          <strong className="text-ink tabular-nums">{totalWeight}</strong> lbs
        </p>
      </div>

      <div className="space-y-1.5">
        {EQUIPMENT_SECTIONS.map(({ kind, label }) => {
          const sectionItems = items
            .filter((item) => item.kind === kind)
            .sort((a, b) => a.name.localeCompare(b.name))
          const isExpanded = expanded.has(kind)

          return (
            <section
              key={kind}
              className="overflow-hidden rounded-sm border border-rule-dark/40 bg-parchment-light"
            >
              <div className="flex min-h-9 items-center gap-2 px-2">
                <button
                  type="button"
                  className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-left"
                  onClick={() => toggleSection(kind)}
                  aria-expanded={isExpanded}
                >
                  {isExpanded ? (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                  )}
                  <span className="font-display text-xs font-bold tracking-wider text-forest uppercase">
                    {label}
                  </span>
                  <span className="text-xs text-ink-muted">
                    {sectionItems.length} {sectionItems.length === 1 ? 'item' : 'items'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => openPicker(kind)}
                  className="inline-flex items-center gap-1 rounded-sm px-1.5 py-1 text-[0.65rem] font-semibold uppercase tracking-wide text-forest hover:bg-forest/10"
                >
                  <Plus className="h-3 w-3" />
                  Add
                </button>
              </div>

              {isExpanded ? (
                <div className="border-t border-rule">
                  {pickerKind === kind ? (
                    <EquipmentPicker
                      kind={kind}
                      onSelect={addItem}
                      onClose={() => setPickerKind(null)}
                    />
                  ) : null}

                  {sectionItems.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-ink-muted">
                      No {label.toLowerCase()} added.
                    </p>
                  ) : (
                    <EquipmentGrid
                      items={sectionItems}
                      onChange={updateItem}
                      onDetails={setDetailItem}
                      onRemove={removeItem}
                    />
                  )}
                </div>
              ) : null}
            </section>
          )
        })}
      </div>

      {detailItem ? (
        <EquipmentDetailModal
          item={detailItem}
          onClose={() => setDetailItem(null)}
        />
      ) : null}
    </div>
  )
}

const EQUIPMENT_SECTIONS: { kind: EquipmentKind; label: string }[] = [
  { kind: 'weapon', label: 'Weapons' },
  { kind: 'armor', label: 'Armor & Shields' },
  { kind: 'gear', label: 'Gear' },
]

function EquipmentGrid({
  items,
  onChange,
  onDetails,
  onRemove,
}: {
  items: EquipmentItem[]
  onChange: (id: string, patch: Partial<EquipmentItem>) => void
  onDetails: (item: EquipmentItem) => void
  onRemove: (id: string) => void
}) {
  return (
    <div className="max-w-full overflow-x-auto">
      <div
        className="grid items-center gap-x-2 gap-y-1 px-3 py-2"
        style={{
          gridTemplateColumns:
            'minmax(8rem,1fr) 2.75rem 2.75rem 4.5rem minmax(6rem,1fr) 4.5rem 2.5rem 1.5rem',
        }}
      >
        <span className="sheet-label pb-1">Name</span>
        <span className="sheet-label pb-1 text-center">Qty</span>
        <span className="sheet-label pb-1 text-center">Wt</span>
        <span className="sheet-label pb-1">Cost</span>
        <span className="sheet-label pb-1">Notes</span>
        <span className="sheet-label pb-1 text-center">Details</span>
        <span className="sheet-label pb-1 text-center">Eq</span>
        <span className="sheet-label pb-1" />

        {items.map((item) => (
          <div key={item.id} className="contents">
            <span className="truncate text-sm font-semibold text-ink" title={item.name}>
              {item.name}
            </span>
            <input
              type="number"
              className={numInputClass}
              aria-label={`${item.name} quantity`}
              min={0}
              value={item.quantity}
              onChange={(event) =>
                onChange(item.id, {
                  quantity: Math.max(0, Number(event.target.value) || 0),
                })
              }
            />
            <input
              type="number"
              className={numInputClass}
              aria-label={`${item.name} weight`}
              min={0}
              step={0.1}
              value={item.weight}
              onChange={(event) =>
                onChange(item.id, {
                  weight: Math.max(0, Number(event.target.value) || 0),
                })
              }
            />
            <span className="truncate text-xs text-ink-muted" title={item.cost ?? undefined}>
              {item.cost || '—'}
            </span>
            <input
              type="text"
              className={textInputClass}
              aria-label={`${item.name} notes`}
              value={item.notes}
              onChange={(event) => onChange(item.id, { notes: event.target.value })}
              placeholder="Custom notes…"
            />
            <button
              type="button"
              onClick={() => onDetails(item)}
              className="rounded-sm border border-rule px-1.5 py-1 text-[0.65rem] font-semibold uppercase tracking-wide text-forest hover:bg-forest/10"
            >
              Details
            </button>
            <button
              type="button"
              title={item.equipped ? 'Equipped' : 'Carried'}
              aria-label={item.equipped ? 'Mark as carried' : 'Mark as equipped'}
              aria-pressed={item.equipped}
              onClick={() => onChange(item.id, { equipped: !item.equipped })}
              className={`rounded-sm border px-1 py-1 text-center text-[0.65rem] font-semibold uppercase tracking-wide transition ${
                item.equipped
                  ? 'border-forest bg-forest/10 text-forest'
                  : 'border-rule text-ink-muted hover:border-forest-mid hover:text-ink'
              }`}
            >
              {item.equipped ? 'Yes' : 'No'}
            </button>
            <button
              type="button"
              aria-label={`Remove ${item.name}`}
              onClick={() => onRemove(item.id)}
              className="rounded-sm px-1 py-1 text-sm text-blood/70 transition hover:bg-blood/10 hover:text-blood"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

function EquipmentPicker({
  kind,
  onSelect,
  onClose,
}: {
  kind: EquipmentKind
  onSelect: (item: CompendiumEquipmentSummary) => void
  onClose: () => void
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<CompendiumEquipmentSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    const timer = window.setTimeout(() => {
      setLoading(true)
      setError(false)
      void listEquipment(kind, query)
        .then((items) => {
          if (!cancelled) setResults(items)
        })
        .catch(() => {
          if (!cancelled) {
            setResults([])
            setError(true)
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }, 250)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [kind, query])

  return (
    <div className="border-b border-rule bg-parchment/50 p-2">
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            className="w-full rounded-sm border border-rule bg-panel py-1 pr-2 pl-7 text-sm text-ink focus:border-forest-mid"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={`Search ${kind === 'armor' ? 'armor and shields' : `${kind}s`}…`}
            autoFocus
          />
        </div>
        <button
          type="button"
          aria-label="Close equipment selector"
          onClick={onClose}
          className="rounded-sm p-1 text-ink-muted hover:bg-panel hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {loading ? <p className="px-1 pt-2 text-xs text-ink-muted">Loading equipment…</p> : null}
      {error ? (
        <p className="px-1 pt-2 text-xs text-blood">
          Content not available. Ensure the equipment API is running on port 3002.
        </p>
      ) : null}
      {!loading && !error ? (
        <div className="mt-2 max-h-56 overflow-y-auto rounded-sm border border-rule bg-panel">
          {results.length === 0 ? (
            <p className="px-2 py-2 text-xs text-ink-muted">No matching equipment.</p>
          ) : (
            results.map((item) => (
              <button
                key={`${item.kind}:${item.id}`}
                type="button"
                onClick={() => onSelect(item)}
                className="grid w-full grid-cols-[minmax(8rem,1fr)_5rem_4.5rem] items-center gap-2 border-b border-rule/60 px-2 py-1.5 text-left last:border-b-0 hover:bg-parchment-light"
              >
                <span className="truncate text-sm font-semibold text-ink">{item.name}</span>
                <span className="truncate text-xs text-ink-muted">{item.cost || '—'}</span>
                <span className="truncate text-right text-xs text-ink-muted">
                  {item.weight || '—'}
                </span>
              </button>
            ))
          )}
        </div>
      ) : null}
    </div>
  )
}

function EquipmentDetailModal({
  item,
  onClose,
}: {
  item: EquipmentItem
  onClose: () => void
}) {
  const [detail, setDetail] = useState<CompendiumEquipmentDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setDetail(null)
    setUnavailable(false)

    if (!item.compendiumId) {
      setLoading(false)
      setUnavailable(true)
      return
    }

    void getEquipmentDetail(item.compendiumId).then((data) => {
      if (cancelled) return
      setDetail(data)
      setUnavailable(!data)
      setLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [item.compendiumId])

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
        aria-labelledby="equipment-detail-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-rule px-4 py-3">
          <div className="min-w-0">
            <p className="sheet-label">Equipment Details</p>
            <h2
              id="equipment-detail-title"
              className="mt-0.5 truncate font-display text-xl font-bold text-forest"
            >
              {detail?.name ?? item.name}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close equipment details"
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
          {detail && !loading ? <EquipmentDetailBody detail={detail} /> : null}
        </div>
      </div>
    </div>
  )
}

function EquipmentDetailBody({ detail }: { detail: CompendiumEquipmentDetail }) {
  const fields: { label: string; value: string | null | undefined }[] = [
    { label: 'Category', value: capitalize(detail.kind) },
    { label: 'Section', value: detail.section },
    { label: 'Subcategory', value: detail.subcategory },
    { label: 'Cost', value: detail.cost },
    { label: 'Weight', value: detail.weight },
    { label: 'Proficiency', value: detail.proficiency },
    { label: 'Weapon Group', value: detail.weaponGroup },
    { label: 'Damage (Small)', value: detail.damageSmall },
    { label: 'Damage (Medium)', value: detail.damageMedium },
    { label: 'Critical', value: detail.critical },
    { label: 'Range', value: detail.range },
    { label: 'Damage Type', value: detail.damageType },
    { label: 'Special', value: detail.special },
    { label: 'Armor Type', value: detail.armorKind },
    { label: 'Armor Bonus', value: detail.armorBonus },
    { label: 'Max Dex', value: detail.maxDex },
    { label: 'Armor Check', value: detail.armorCheckPenalty },
    { label: 'Spell Failure', value: detail.spellFailure },
    { label: 'Speed (30 ft.)', value: detail.speed30 },
    { label: 'Speed (20 ft.)', value: detail.speed20 },
    { label: 'Source', value: detail.source },
  ]

  const properties = detail.properties ? Object.entries(detail.properties) : []

  return (
    <div className="space-y-3">
      <dl className="space-y-1.5">
        {fields.map((field) =>
          field.value ? (
            <div key={field.label} className="grid grid-cols-[8rem_1fr] gap-x-3 text-sm">
              <dt className="sheet-label pt-0.5">{field.label}</dt>
              <dd className="text-ink">{field.value}</dd>
            </div>
          ) : null,
        )}
        {properties.map(([key, value]) => (
          <div key={key} className="grid grid-cols-[8rem_1fr] gap-x-3 text-sm">
            <dt className="sheet-label pt-0.5">{humanize(key)}</dt>
            <dd className="break-words text-ink">{formatProperty(value)}</dd>
          </div>
        ))}
      </dl>

      {detail.description ? (
        <div>
          <p className="sheet-label mb-1">Description</p>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">
            {detail.description}
          </p>
        </div>
      ) : null}

      {detail.url ? (
        <p className="text-xs text-ink-muted">
          Reference:{' '}
          <a
            href={detail.url}
            target="_blank"
            rel="noreferrer"
            className="break-all text-forest underline underline-offset-2"
          >
            {detail.url}
          </a>
        </p>
      ) : null}
    </div>
  )
}

function formatProperty(value: unknown): string {
  if (value == null) return '—'
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value)
  }
  if (Array.isArray(value)) return value.map(formatProperty).join(', ')
  return JSON.stringify(value)
}

function humanize(value: string): string {
  return value
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function capitalize(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value
}
