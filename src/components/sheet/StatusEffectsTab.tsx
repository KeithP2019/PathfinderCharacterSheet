import { useEffect, useState } from 'react'
import { CircleHelp, ExternalLink, X } from 'lucide-react'
import type { Character } from '../../types/character'
import {
  CIRCUMSTANCE_CONDITIONS,
  CONDITION_DESCRIPTIONS,
  CONDITIONS_SOURCE_URL,
  PRIMARY_CONDITIONS,
  conditionKey,
} from '../../lib/conditions'
import type { ConditionName } from '../../lib/conditions'
import { SectionTitle } from '../ui/Form'

interface Props {
  character: Character
  onChange: (patch: Partial<Character>) => void
}

export function StatusEffectsTab({ character, onChange }: Props) {
  const status = character.status ?? { conditions: [], circumstances: [] }
  const [selectedCondition, setSelectedCondition] = useState<ConditionName | null>(null)

  useEffect(() => {
    if (!selectedCondition) return

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setSelectedCondition(null)
    }

    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [selectedCondition])

  function toggleCondition(name: string) {
    const key = conditionKey(name)
    const active = status.conditions.includes(key)
    onChange({
      status: {
        ...status,
        conditions: active
          ? status.conditions.filter((item) => item !== key)
          : [...status.conditions, key],
      },
    })
  }

  function toggleCircumstance(name: string) {
    const key = conditionKey(name)
    const active = status.circumstances.includes(key)
    onChange({
      status: {
        ...status,
        circumstances: active
          ? status.circumstances.filter((item) => item !== key)
          : [...status.circumstances, key],
      },
    })
  }

  return (
    <div className="grid min-h-[28rem] gap-4 lg:grid-cols-2 lg:gap-5">
      <section className="flex min-h-0 flex-col rounded-sm border border-rule-dark/40 bg-parchment-light">
        <div className="border-b border-rule px-3 py-2">
          <SectionTitle>Conditions</SectionTitle>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3">
          <ToggleGroup
            title="Conditions"
            items={[...PRIMARY_CONDITIONS]}
            activeKeys={status.conditions}
            onToggle={toggleCondition}
            onShowDetails={setSelectedCondition}
            columns={3}
          />
          <ToggleGroup
            title="Circumstance Conditions"
            items={[...CIRCUMSTANCE_CONDITIONS]}
            activeKeys={status.circumstances}
            onToggle={toggleCircumstance}
            onShowDetails={setSelectedCondition}
            columns={3}
          />
        </div>
      </section>

      <section className="flex min-h-0 flex-col rounded-sm border border-rule-dark/40 bg-parchment-light">
        <div className="border-b border-rule px-3 py-2">
          <SectionTitle>Adjustments</SectionTitle>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
          <PlaceholderGroup title="Spell Adjustments" />
          <PlaceholderGroup title="Conferred Adjustments" />
          <PlaceholderGroup title="Other Adjustments" />
        </div>
      </section>

      {selectedCondition && (
        <ConditionDetailsDialog
          condition={selectedCondition}
          onClose={() => setSelectedCondition(null)}
        />
      )}
    </div>
  )
}

function ToggleGroup({
  title,
  items,
  activeKeys,
  onToggle,
  onShowDetails,
  columns = 1,
}: {
  title: string
  items: ConditionName[]
  activeKeys: string[]
  onToggle: (name: string) => void
  onShowDetails: (name: ConditionName) => void
  columns?: 1 | 2 | 3
}) {
  const columnClass =
    columns === 3
      ? 'grid grid-cols-1 gap-x-2 gap-y-0.5 sm:grid-cols-2 lg:grid-cols-3'
      : columns === 2
        ? 'grid grid-cols-1 gap-x-2 gap-y-0.5 sm:grid-cols-2'
        : 'flex flex-col'

  return (
    <div>
      <p className="sheet-label mb-1.5">{title}</p>
      <div className={`rounded-sm border border-rule bg-panel/70 p-1.5 ${columnClass}`}>
        {items.map((name) => {
          const key = conditionKey(name)
          const active = activeKeys.includes(key)
          return (
            <div
              key={key}
              className="flex items-center gap-1 rounded-sm px-1.5 py-1 text-xs hover:bg-parchment-light/80 sm:text-sm"
            >
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  className="h-3.5 w-3.5 shrink-0 accent-forest"
                  checked={active}
                  onChange={() => onToggle(name)}
                />
                <span
                  className={`min-w-0 truncate ${active ? 'font-semibold text-ink' : 'text-ink'}`}
                >
                  {name}
                </span>
              </label>
              <button
                type="button"
                className="shrink-0 rounded-full p-0.5 text-ink-muted transition-colors hover:bg-panel hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-forest"
                aria-label={`Learn about ${name}`}
                title={`What does ${name} mean?`}
                onClick={() => onShowDetails(name)}
              >
                <CircleHelp aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function ConditionDetailsDialog({
  condition,
  onClose,
}: {
  condition: ConditionName
  onClose: () => void
}) {
  const description = CONDITION_DESCRIPTIONS[condition]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.currentTarget === event.target) onClose()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="condition-dialog-title"
        className="max-h-[min(36rem,90vh)] w-full max-w-xl overflow-y-auto rounded-sm border border-rule-dark bg-parchment-light shadow-2xl"
      >
        <header className="sticky top-0 flex items-center justify-between gap-3 border-b border-rule bg-parchment-light px-4 py-3">
          <div className="flex items-center gap-2">
            <CircleHelp aria-hidden="true" className="h-5 w-5 text-forest" />
            <h2 id="condition-dialog-title" className="font-display text-lg font-semibold text-ink">
              {condition}
            </h2>
          </div>
          <button
            type="button"
            autoFocus
            className="rounded-sm p-1 text-ink-muted hover:bg-panel hover:text-ink focus-visible:outline-2 focus-visible:outline-forest"
            aria-label="Close condition details"
            onClick={onClose}
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </header>

        <div className="space-y-3 px-4 py-4 text-sm leading-6 text-ink">
          {description.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>

        <footer className="border-t border-rule bg-panel/50 px-4 py-3 text-xs text-ink-muted">
          <a
            className="inline-flex items-center gap-1 font-semibold text-forest hover:underline"
            href={CONDITIONS_SOURCE_URL}
            target="_blank"
            rel="noreferrer"
          >
            View condition rules on d20PFSRD
            <ExternalLink aria-hidden="true" className="h-3 w-3" />
          </a>
        </footer>
      </section>
    </div>
  )
}

function PlaceholderGroup({ title }: { title: string }) {
  return (
    <div>
      <p className="sheet-label mb-1.5">{title}</p>
      <div className="rounded-sm border border-dashed border-rule-dark/40 bg-panel/40 px-3 py-4 text-xs text-ink-muted">
        Placeholder — selections from the compendium API will appear here.
      </div>
    </div>
  )
}
