import type { Alignment, Character } from '../../types/character'
import {
  NumberInput,
  SectionTitle,
  SelectInput,
  TextAreaInput,
  TextInput,
} from '../ui/Form'

const ALIGNMENTS: Alignment[] = ['LG', 'NG', 'CG', 'LN', 'N', 'CN', 'LE', 'NE', 'CE']
const SIZES: Character['size'][] = [
  'Fine',
  'Diminutive',
  'Tiny',
  'Small',
  'Medium',
  'Large',
  'Huge',
  'Gargantuan',
  'Colossal',
]

interface Props {
  character: Character
  onChange: (patch: Partial<Character>) => void
}

export function OverviewTab({ character, onChange }: Props) {
  return (
    <div className="space-y-6">
      <SectionTitle>Identity</SectionTitle>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <TextInput
          label="Name"
          value={character.name}
          onChange={(e) => onChange({ name: e.target.value })}
        />
        <TextInput
          label="Player"
          value={character.playerName}
          onChange={(e) => onChange({ playerName: e.target.value })}
        />
        <TextInput
          label="Race"
          value={character.race}
          onChange={(e) => onChange({ race: e.target.value })}
        />
        <ReadOnlyField label="Class" value={character.className} />
        <SelectInput
          label="Alignment"
          value={character.alignment}
          onChange={(e) => onChange({ alignment: e.target.value as Alignment })}
        >
          {ALIGNMENTS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </SelectInput>
        <SelectInput
          label="Size"
          value={character.size}
          onChange={(e) => onChange({ size: e.target.value as Character['size'] })}
        >
          {SIZES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </SelectInput>
        <TextInput
          label="Deity"
          value={character.deity}
          onChange={(e) => onChange({ deity: e.target.value })}
        />
        <ReadOnlyField label="Level" value={String(character.level)} />
        <ReadOnlyField
          label="Experience"
          value={character.experience.toLocaleString()}
        />
        <NumberInput
          label="Speed (ft)"
          min={0}
          value={character.speed}
          onChange={(e) => onChange({ speed: Math.max(0, Number(e.target.value) || 0) })}
        />
      </div>
      <p className="text-xs text-ink-muted">
        Class, level, and experience are managed on the Classes tab.
      </p>

      <SectionTitle>Notes</SectionTitle>
      <TextAreaInput
        label="Character notes"
        rows={6}
        value={character.notes}
        onChange={(e) => onChange({ notes: e.target.value })}
        placeholder="Background, personality, campaign notes…"
      />
    </div>
  )
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="sheet-label mb-1">{label}</p>
      <p className="rounded-sm border border-rule bg-panel/60 px-2.5 py-1.5 text-sm font-semibold text-ink">
        {value}
      </p>
    </div>
  )
}
