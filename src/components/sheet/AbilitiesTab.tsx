import type { AbilityName, Character } from '../../types/character'
import {
  ABILITY_LABELS,
  ABILITY_NAMES,
  effectiveAbilityModifier,
  effectiveAbilityScore,
  formatModifier,
  withSyncedAcDex,
  withSyncedHitPoints,
} from '../../lib/pathfinder'
import { SectionTitle } from '../ui/Form'

interface Props {
  character: Character
  onChange: (patch: Partial<Character> | ((prev: Character) => Character)) => void
}

const inputClass =
  'w-12 rounded-sm border border-rule bg-panel px-1 py-1 text-center text-sm font-semibold tabular-nums text-ink focus:border-forest-mid'

export function AbilitiesTab({ character, onChange }: Props) {
  function setAbility(name: AbilityName, score: number) {
    onChange((prev) => {
      const next = withSyncedAcDex({
        ...prev,
        abilities: {
          ...prev.abilities,
          [name]: Math.min(45, Math.max(1, score)),
        },
      })
      return name === 'constitution' ? withSyncedHitPoints(next) : next
    })
  }

  return (
    <div className="space-y-4">
      <div>
        <SectionTitle>Ability Scores</SectionTitle>
        <p className="mt-1 text-sm text-ink-muted">
          Base scores are editable here. Adjusted values come from equipment, spells, and other
          effects defined elsewhere.
        </p>
      </div>

      <div className="w-fit max-w-full overflow-x-auto rounded-sm border border-rule-dark/40 bg-parchment-light">
        <div
          className="grid items-center gap-x-3 gap-y-1 px-3 py-2"
          style={{ gridTemplateColumns: '2.5rem minmax(5.5rem, auto) 2.75rem' }}
        >
          <span className="sheet-label pb-1" />
          <span className="sheet-label pb-1 text-center">Score</span>
          <span className="sheet-label pb-1 text-center">Bonus</span>

          {ABILITY_NAMES.map((name) => {
            const baseScore = character.abilities[name]
            const adjustment = character.abilityAdjustments?.[name] ?? 0
            const adjustedScore = effectiveAbilityScore(character, name)
            const adjustedMod = effectiveAbilityModifier(character, name)
            const hasAdjustment = adjustment !== 0

            return (
              <div key={name} className="contents">
                <span className="font-display text-xs font-bold tracking-wider text-forest">
                  {ABILITY_LABELS[name]}
                </span>

                <div className="flex items-center justify-center gap-1 tabular-nums">
                  <input
                    type="number"
                    className={inputClass}
                    aria-label={`${ABILITY_LABELS[name]} base score`}
                    min={1}
                    max={45}
                    value={baseScore}
                    onChange={(e) => setAbility(name, Number(e.target.value) || 10)}
                  />
                  <span className="text-ink-muted" aria-hidden>
                    /
                  </span>
                  <span
                    className={`min-w-8 text-center font-display text-sm font-bold ${
                      hasAdjustment ? 'text-forest' : 'text-ink-muted'
                    }`}
                    title={
                      hasAdjustment
                        ? `Base ${baseScore} ${formatModifier(adjustment)}`
                        : 'No active adjustments'
                    }
                  >
                    {adjustedScore}
                  </span>
                </div>

                <span
                  className={`text-center font-display text-sm font-bold tabular-nums ${
                    hasAdjustment ? 'text-forest' : 'text-ink'
                  }`}
                  title={
                    hasAdjustment
                      ? `Adjusted score ${adjustedScore}`
                      : `Score ${baseScore}`
                  }
                >
                  {formatModifier(adjustedMod)}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      <p className="text-xs text-ink-muted">
        Score shows base / adjusted. Bonus is calculated from the adjusted score.
      </p>
    </div>
  )
}
