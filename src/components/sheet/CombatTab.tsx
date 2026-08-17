import type { Character } from '../../types/character'
import { useClassRules } from '../../hooks/useClassRules'
import {
  cmbTotal,
  cmdTotal,
  effectiveAbilityModifier,
  flatFootedArmorClass,
  formatModifier,
  fortitudeTotal,
  initiativeTotal,
  reflexTotal,
  totalArmorClass,
  touchArmorClass,
  willTotal,
} from '../../lib/pathfinder'
import { NumberInput, SectionTitle } from '../ui/Form'

interface Props {
  character: Character
  onChange: (patch: Partial<Character>) => void
}

export function CombatTab({ character, onChange }: Props) {
  const ac = character.armorClass
  const hp = character.hitPoints
  const { rules } = useClassRules(character)
  const derived = rules.definitionsAvailable

  const displayBab = derived ? rules.bab : character.baseAttackBonus
  const displaySaves = {
    fortitude: derived ? rules.saves.fortitude : character.saves.fortitude.base,
    reflex: derived ? rules.saves.reflex : character.saves.reflex.base,
    will: derived ? rules.saves.will : character.saves.will.base,
  }

  function fortTotal() {
    return (
      displaySaves.fortitude +
      effectiveAbilityModifier(character, 'constitution') +
      character.saves.fortitude.misc
    )
  }
  function refTotal() {
    return (
      displaySaves.reflex +
      effectiveAbilityModifier(character, 'dexterity') +
      character.saves.reflex.misc
    )
  }
  function willSaveTotal() {
    return (
      displaySaves.will +
      effectiveAbilityModifier(character, 'wisdom') +
      character.saves.will.misc
    )
  }

  const cmb =
    displayBab +
    effectiveAbilityModifier(character, 'strength') +
    character.cmbMisc
  const cmd =
    10 +
    displayBab +
    effectiveAbilityModifier(character, 'strength') +
    effectiveAbilityModifier(character, 'dexterity') +
    character.cmdMisc

  return (
    <div className="space-y-8">
      <section>
        <SectionTitle>Hit Points</SectionTitle>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <NumberInput
            label="Current"
            value={hp.current}
            onChange={(e) =>
              onChange({
                hitPoints: { ...hp, current: Number(e.target.value) || 0 },
              })
            }
          />
          <div>
            <p className="sheet-label mb-1">Maximum</p>
            <p
              className="rounded-sm border border-rule bg-panel/60 px-2 py-1.5 text-center text-sm font-semibold tabular-nums text-ink"
              title="Derived from Classes tab (HD + CON + favored class)"
            >
              {hp.max}
            </p>
          </div>
          <NumberInput
            label="Temporary"
            value={hp.temporary}
            onChange={(e) =>
              onChange({
                hitPoints: { ...hp, temporary: Math.max(0, Number(e.target.value) || 0) },
              })
            }
          />
          <NumberInput
            label="Nonlethal"
            value={hp.nonlethal}
            onChange={(e) =>
              onChange({
                hitPoints: { ...hp, nonlethal: Math.max(0, Number(e.target.value) || 0) },
              })
            }
          />
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <SectionTitle>Armor Class</SectionTitle>
          <div className="flex gap-4 text-sm">
            <span>
              <span className="sheet-label mr-1">Total</span>
              <strong className="font-display text-lg">{totalArmorClass(ac)}</strong>
            </span>
            <span>
              <span className="sheet-label mr-1">Touch</span>
              <strong>{touchArmorClass(ac)}</strong>
            </span>
            <span>
              <span className="sheet-label mr-1">FF</span>
              <strong>{flatFootedArmorClass(ac)}</strong>
            </span>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {(
            [
              ['armor', 'Armor'],
              ['shield', 'Shield'],
              ['dex', 'Dex'],
              ['natural', 'Natural'],
              ['deflection', 'Deflect'],
              ['dodge', 'Dodge'],
              ['misc', 'Misc'],
            ] as const
          ).map(([key, label]) => (
            <NumberInput
              key={key}
              label={label}
              value={ac[key]}
              disabled={key === 'dex'}
              title={key === 'dex' ? 'Synced from Dexterity' : undefined}
              onChange={(e) =>
                onChange({
                  armorClass: { ...ac, [key]: Number(e.target.value) || 0 },
                })
              }
            />
          ))}
        </div>
        <p className="mt-2 text-xs text-ink-muted">
          Total AC = 10 + Armor + Shield + Dex + Natural + Deflection + Dodge + Misc. Dex is
          auto-synced from ability scores.
        </p>
      </section>

      <section>
        <SectionTitle>Attack & Defense</SectionTitle>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="stat-box">
            <p className="sheet-label">Base Attack Bonus</p>
            <p className="font-display text-2xl font-bold tabular-nums">
              {formatModifier(displayBab)}
            </p>
            <p className="text-[0.65rem] text-ink-muted">
              {derived ? 'Derived from class tables' : 'Stored (classes API offline)'}
            </p>
          </div>
          {!derived ? (
            <NumberInput
              label="BAB (manual)"
              value={character.baseAttackBonus}
              onChange={(e) =>
                onChange({ baseAttackBonus: Math.max(0, Number(e.target.value) || 0) })
              }
            />
          ) : null}
          <div className="stat-box">
            <p className="sheet-label">CMB</p>
            <p className="font-display text-2xl font-bold">
              {formatModifier(derived ? cmb : cmbTotal(character))}
            </p>
          </div>
          <div className="stat-box">
            <p className="sheet-label">CMD</p>
            <p className="font-display text-2xl font-bold">
              {derived ? cmd : cmdTotal(character)}
            </p>
          </div>
          <NumberInput
            label="CMB Misc"
            value={character.cmbMisc}
            onChange={(e) => onChange({ cmbMisc: Number(e.target.value) || 0 })}
          />
          <NumberInput
            label="CMD Misc"
            value={character.cmdMisc}
            onChange={(e) => onChange({ cmdMisc: Number(e.target.value) || 0 })}
          />
          <NumberInput
            label="Init Misc"
            value={character.initiativeMisc}
            onChange={(e) => onChange({ initiativeMisc: Number(e.target.value) || 0 })}
          />
          <div className="stat-box">
            <p className="sheet-label">Initiative</p>
            <p className="font-display text-2xl font-bold">
              {formatModifier(initiativeTotal(character))}
            </p>
          </div>
        </div>
      </section>

      {rules.passiveBonuses.length > 0 ? (
        <section>
          <SectionTitle>Class Bonuses</SectionTitle>
          <ul className="mt-2 space-y-1 text-sm text-ink">
            {rules.passiveBonuses.map((bonus) => (
              <li key={bonus.id} className="rounded-sm border border-rule/60 bg-parchment-light px-3 py-2">
                <strong>{bonus.name}</strong>
                {': '}
                {bonus.stat === 'willSavesVsFear'
                  ? `${formatModifier(bonus.value)} Will vs fear`
                  : `${bonus.stat} ${formatModifier(bonus.value)}`}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section>
        <SectionTitle>Saving Throws</SectionTitle>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="border-b border-rule text-left">
                <th className="sheet-label py-2 pr-2">Save</th>
                <th className="sheet-label py-2 px-2">Base</th>
                <th className="sheet-label py-2 px-2">Ability</th>
                <th className="sheet-label py-2 px-2">Misc</th>
                <th className="sheet-label py-2 pl-2">Total</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  {
                    key: 'fortitude' as const,
                    label: 'Fortitude',
                    ability: 'CON',
                    abilityMod: effectiveAbilityModifier(character, 'constitution'),
                    base: displaySaves.fortitude,
                    total: derived ? fortTotal() : fortitudeTotal(character),
                  },
                  {
                    key: 'reflex' as const,
                    label: 'Reflex',
                    ability: 'DEX',
                    abilityMod: effectiveAbilityModifier(character, 'dexterity'),
                    base: displaySaves.reflex,
                    total: derived ? refTotal() : reflexTotal(character),
                  },
                  {
                    key: 'will' as const,
                    label: 'Will',
                    ability: 'WIS',
                    abilityMod: effectiveAbilityModifier(character, 'wisdom'),
                    base: displaySaves.will,
                    total: derived ? willSaveTotal() : willTotal(character),
                  },
                ]
              ).map((row) => (
                <tr key={row.key} className="border-b border-rule/60">
                  <td className="py-2 pr-2 font-semibold">{row.label}</td>
                  <td className="px-2 py-2">
                    {derived ? (
                      <span
                        className="inline-block w-16 rounded-sm border border-rule bg-panel/60 px-2 py-1 text-center tabular-nums"
                        title="Derived from class progression tables"
                      >
                        {row.base}
                      </span>
                    ) : (
                      <input
                        type="number"
                        className="w-16 rounded-sm border border-rule bg-parchment-light px-2 py-1 text-center tabular-nums"
                        value={character.saves[row.key].base}
                        onChange={(e) =>
                          onChange({
                            saves: {
                              ...character.saves,
                              [row.key]: {
                                ...character.saves[row.key],
                                base: Number(e.target.value) || 0,
                              },
                            },
                          })
                        }
                      />
                    )}
                  </td>
                  <td className="px-2 py-2 tabular-nums text-ink-muted">
                    {formatModifier(row.abilityMod)} ({row.ability})
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      className="w-16 rounded-sm border border-rule bg-parchment-light px-2 py-1 text-center tabular-nums"
                      value={character.saves[row.key].misc}
                      onChange={(e) =>
                        onChange({
                          saves: {
                            ...character.saves,
                            [row.key]: {
                              ...character.saves[row.key],
                              misc: Number(e.target.value) || 0,
                            },
                          },
                        })
                      }
                    />
                  </td>
                  <td className="py-2 pl-2 font-display text-lg font-bold tabular-nums">
                    {formatModifier(row.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
