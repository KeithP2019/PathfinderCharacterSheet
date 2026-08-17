import { useEffect, useState } from 'react'
import { Shield, X } from 'lucide-react'
import { SKILLS, type SkillDefinition } from '../../data/skills'
import { useClassRules } from '../../hooks/useClassRules'
import {
  effectiveAbilityModifier,
  formatModifier,
} from '../../lib/pathfinder'
import type { Character } from '../../types/character'
import { SectionTitle } from '../ui/Form'

interface Props {
  character: Character
  onChange: (patch: Partial<Character>) => void
}

const COLUMN_SPLIT = Math.ceil(SKILLS.length / 2)
const SKILL_COLUMNS = [SKILLS.slice(0, COLUMN_SPLIT), SKILLS.slice(COLUMN_SPLIT)] as const

export function SkillsTab({ character, onChange }: Props) {
  const [detailSkill, setDetailSkill] = useState<SkillDefinition | null>(null)
  const { rules } = useClassRules(character)
  const overBudget = rules.skillRanksSpent > rules.skillRankBudget

  function setRanks(skillId: string, ranks: number) {
    onChange({
      skillRanks: {
        ...character.skillRanks,
        [skillId]: Math.max(0, ranks),
      },
    })
  }

  return (
    <div className="space-y-4">
      <div>
        <SectionTitle>Skills</SectionTitle>
        <p className="mt-1 text-sm text-ink-muted">
          Total bonus combines the associated ability modifier with skill points
          {rules.classSkillIds.size > 0
            ? ', plus +3 for trained class skills'
            : ''}
          . Uninvested skills use a −2 skill-point bonus. Class skills from your
          taken classes are highlighted.
        </p>
        <p
          className={`mt-2 text-sm font-semibold tabular-nums ${
            overBudget ? 'text-blood' : 'text-ink'
          }`}
        >
          Skill ranks: {rules.skillRanksSpent} / {rules.skillRankBudget}
          {overBudget ? ' — over budget' : ''}
        </p>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {SKILL_COLUMNS.map((column, columnIndex) => (
          <div
            key={columnIndex}
            className="overflow-hidden rounded-sm border border-rule-dark/40 bg-parchment-light"
          >
            <div className="grid grid-cols-[minmax(7rem,1fr)_3rem_3.5rem_3.5rem_1.75rem] items-center gap-x-1.5 border-b border-rule bg-parchment px-2.5 py-2 sm:gap-x-2 sm:px-3">
              <span className="sheet-label">Skill</span>
              <span className="sheet-label text-center">Ability</span>
              <span className="sheet-label text-center">Points</span>
              <span className="sheet-label text-center">Total</span>
              <span className="sheet-label text-center">Info</span>
            </div>

            <div className="divide-y divide-rule/60">
              {column.map((skill) => {
                const ranks = character.skillRanks[skill.id] ?? 0
                const isClassSkill = rules.classSkillIds.has(skill.id)
                const classSkillBonus = isClassSkill && ranks > 0 ? 3 : 0
                const skillPointBonus = ranks > 0 ? ranks : -2
                const total =
                  effectiveAbilityModifier(character, skill.ability) +
                  skillPointBonus +
                  classSkillBonus

                return (
                  <div
                    key={skill.id}
                    className={`grid grid-cols-[minmax(7rem,1fr)_3rem_3.5rem_3.5rem_1.75rem] items-center gap-x-1.5 px-2.5 py-1.5 sm:gap-x-2 sm:px-3 ${
                      isClassSkill ? 'bg-forest/5' : ''
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-1 text-sm font-semibold text-ink">
                      <span className="truncate" title={skill.name}>
                        {skill.name}
                        {isClassSkill ? (
                          <span className="ml-1 text-[0.65rem] font-bold tracking-wide text-forest uppercase">
                            C
                          </span>
                        ) : null}
                      </span>
                      {skill.armorCheckPenalty ? (
                        <Shield
                          className="h-2.5 w-2.5 shrink-0 text-rule-dark"
                          aria-label="Armor check penalty applies"
                        />
                      ) : null}
                    </span>
                    <span className="text-center text-xs font-semibold text-ink-muted">
                      {skill.abilityLabel}
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      aria-label={`${skill.name} skill points`}
                      className="w-full rounded-sm border border-rule bg-panel px-1 py-1 text-center text-sm font-semibold tabular-nums text-ink focus:border-forest-mid"
                      value={ranks}
                      onChange={(event) =>
                        setRanks(skill.id, Number.parseInt(event.target.value, 10) || 0)
                      }
                    />
                    <span className="text-center font-display text-sm font-bold tabular-nums text-forest">
                      {formatModifier(total)}
                    </span>
                    <HelpIconButton
                      label={`Details for ${skill.name}`}
                      onClick={() => setDetailSkill(skill)}
                    />
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      {detailSkill ? (
        <SkillDetailModal
          skill={detailSkill}
          onClose={() => setDetailSkill(null)}
        />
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

function SkillDetailModal({
  skill,
  onClose,
}: {
  skill: SkillDefinition
  onClose: () => void
}) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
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
        aria-labelledby="skill-detail-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-rule px-4 py-3">
          <div className="min-w-0">
            <p className="sheet-label">Skill Details</p>
            <h2
              id="skill-detail-title"
              className="mt-0.5 truncate font-display text-xl font-bold text-forest"
            >
              {skill.name}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close skill details"
            onClick={onClose}
            className="rounded-sm p-1 text-ink-muted hover:bg-parchment hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div
          className="skill-details min-h-0 flex-1 overflow-y-auto px-4 py-3 text-sm"
          dangerouslySetInnerHTML={{ __html: skill.detailsHtml }}
        />
      </div>
    </div>
  )
}
