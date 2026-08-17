import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Heart, Save, Shield } from 'lucide-react'
import { useCharacters } from '../context/CharacterContext'
import type { Character } from '../types/character'
import {
  effectiveAbilityModifier,
  formatModifier,
  totalArmorClass,
  xpToNextLevel,
} from '../lib/pathfinder'
import { withSyncedDerivedCombat } from '../lib/classRules'
import { useClassRules } from '../hooks/useClassRules'
import { SecondaryButton } from '../components/ui/Form'
import { OverviewTab } from '../components/sheet/OverviewTab'
import { AbilitiesTab } from '../components/sheet/AbilitiesTab'
import { CombatTab } from '../components/sheet/CombatTab'
import { ClassesTab } from '../components/sheet/ClassesTab'
import { EquipmentTab } from '../components/sheet/EquipmentTab'
import { FeatsTab } from '../components/sheet/FeatsTab'
import { SpellsTab } from '../components/sheet/SpellsTab'
import { StatusEffectsTab } from '../components/sheet/StatusEffectsTab'
import { ClassDetailTab } from '../components/sheet/ClassDetailTab'

const SkillsTab = lazy(() =>
  import('../components/sheet/SkillsTab').then((module) => ({
    default: module.SkillsTab,
  })),
)

const BASE_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'classes', label: 'Classes' },
  { id: 'abilities', label: 'Abilities' },
  { id: 'combat', label: 'Combat' },
  { id: 'feats', label: 'Feats' },
  { id: 'skills', label: 'Skills' },
  { id: 'equipment', label: 'Equipment' },
  { id: 'spells', label: 'Spells' },
  { id: 'status', label: 'Status & Effects' },
] as const

type BaseTabId = (typeof BASE_TABS)[number]['id']
type TabId = BaseTabId | `class:${string}`

export function CharacterPage() {
  const { id } = useParams<{ id: string }>()
  const { getCharacter, saveCharacter } = useCharacters()

  const [character, setCharacter] = useState<Character | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!id) return
      setLoading(true)
      const data = await getCharacter(id)
      if (!cancelled) {
        setCharacter(data)
        setDirty(false)
        setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [id, getCharacter])

  const updateLocal = useCallback((patch: Partial<Character> | ((prev: Character) => Character)) => {
    setCharacter((prev) => {
      if (!prev) return prev
      const next = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch }
      return next
    })
    setDirty(true)
    setStatus(null)
  }, [])

  const persist = useCallback(
    async (next?: Character) => {
      const data = next ?? character
      if (!data || !id) return
      setSaving(true)
      try {
        const { id: _id, createdAt: _c, ...rest } = data
        const saved = await saveCharacter(id, rest)
        setCharacter(saved)
        setDirty(false)
        setStatus('Saved')
      } catch (err) {
        setStatus(err instanceof Error ? err.message : 'Save failed')
      } finally {
        setSaving(false)
      }
    },
    [character, id, saveCharacter],
  )

  useEffect(() => {
    if (!dirty || !character) return
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      void persist(character)
    }, 900)
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current)
    }
  }, [dirty, character, persist])

  if (loading) {
    return <p className="text-ink-muted">Loading character sheet…</p>
  }

  if (!character) {
    return (
      <div className="sheet-panel p-8 text-center">
        <p className="text-ink-muted">Character not found.</p>
        <Link to="/" className="mt-4 inline-block text-forest underline">
          Back to roster
        </Link>
      </div>
    )
  }

  return (
    <CharacterSheetView
      character={character}
      dirty={dirty}
      saving={saving}
      status={status}
      onChange={updateLocal}
      onPersist={() => void persist()}
    />
  )
}

function CharacterSheetView({
  character,
  dirty,
  saving,
  status,
  onChange,
  onPersist,
}: {
  character: Character
  dirty: boolean
  saving: boolean
  status: string | null
  onChange: (patch: Partial<Character> | ((prev: Character) => Character)) => void
  onPersist: () => void
}) {
  const [tab, setTab] = useState<TabId>('overview')
  const lastDerivedKey = useRef('')
  const classRulesState = useClassRules(character)

  useEffect(() => {
    if (!classRulesState.rules.definitionsAvailable) return
    const classKey = character.classLevels.map((e) => `${e.classId}`).join(',')
    const key = [
      classKey,
      character.level,
      classRulesState.rules.bab,
      classRulesState.rules.saves.fortitude,
      classRulesState.rules.saves.reflex,
      classRulesState.rules.saves.will,
    ].join('::')
    if (lastDerivedKey.current === key) return
    const next = withSyncedDerivedCombat(character, classRulesState.definitions)
    if (
      next.baseAttackBonus === character.baseAttackBonus &&
      next.saves.fortitude.base === character.saves.fortitude.base &&
      next.saves.reflex.base === character.saves.reflex.base &&
      next.saves.will.base === character.saves.will.base
    ) {
      lastDerivedKey.current = key
      return
    }
    lastDerivedKey.current = key
    onChange(next)
  }, [character, classRulesState.definitions, classRulesState.rules, onChange])

  const dynamicClassTabs = useMemo(() => {
    const seen = new Set<string>()
    const tabs: Array<{ id: `class:${string}`; label: string; classId: string }> = []
    for (const entry of character.classLevels) {
      const classId = entry.classId || entry.className.toLowerCase()
      if (seen.has(classId)) continue
      seen.add(classId)
      tabs.push({
        id: `class:${classId}`,
        label: entry.className || classId,
        classId,
      })
    }
    return tabs
  }, [character.classLevels])

  const tabs = useMemo(
    () => [...BASE_TABS, ...dynamicClassTabs.map(({ id, label }) => ({ id, label }))],
    [dynamicClassTabs],
  )

  useEffect(() => {
    if (!tab.startsWith('class:')) return
    const stillPresent = dynamicClassTabs.some((entry) => entry.id === tab)
    if (!stillPresent) setTab('classes')
  }, [tab, dynamicClassTabs])

  const xpRemaining = xpToNextLevel(character.level, character.experience)
  const ac = totalArmorClass(character.armorClass)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-ink-muted transition hover:text-forest"
        >
          <ArrowLeft className="h-4 w-4" />
          Roster
        </Link>
        <span className="text-rule-dark">/</span>
        <span className="text-sm text-ink">{character.name}</span>
        <div className="ml-auto flex items-center gap-2 text-xs text-ink-muted">
          {saving ? 'Saving…' : dirty ? 'Unsaved changes' : status}
          <SecondaryButton onClick={onPersist} disabled={saving || !dirty}>
            <Save className="h-3.5 w-3.5" />
            Save
          </SecondaryButton>
        </div>
      </div>

      <header className="sheet-panel overflow-hidden">
        <div className="border-b border-rule bg-forest px-5 py-4 text-parchment-light sm:px-6">
          <div>
            <h1 className="font-display text-2xl font-bold sm:text-3xl">{character.name}</h1>
            <p className="mt-1 text-sm text-parchment-deep">
              {character.race} {character.className}
              {character.alignment ? ` · ${character.alignment}` : ''}
              {character.playerName ? ` · Player: ${character.playerName}` : ''}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-px bg-rule sm:grid-cols-4">
          <StatChip
            icon={<Heart className="h-4 w-4 text-blood" />}
            label="Hit Points"
            value={`${character.hitPoints.current} / ${character.hitPoints.max}`}
            sub={
              character.hitPoints.temporary
                ? `Temp +${character.hitPoints.temporary}`
                : undefined
            }
          />
          <StatChip
            icon={<Shield className="h-4 w-4 text-forest" />}
            label="Armor Class"
            value={String(ac)}
            sub={`Touch ${10 + character.armorClass.dex + character.armorClass.deflection + character.armorClass.dodge + character.armorClass.misc}`}
          />
          <StatChip
            label="Experience"
            value={character.experience.toLocaleString()}
            sub={
              xpRemaining === null
                ? 'Max level'
                : `${xpRemaining.toLocaleString()} to next`
            }
          />
          <StatChip
            label="Initiative"
            value={formatModifier(
              effectiveAbilityModifier(character, 'dexterity') + character.initiativeMisc,
            )}
            sub={`Speed ${character.speed} ft`}
          />
        </div>
      </header>

      {classRulesState.catalogError ? (
        <p className="text-xs text-blood">
          Classes API: {classRulesState.catalogError}. Start the service on port 3004 for live
          catalog and derived progression.
        </p>
      ) : null}

      <nav className="flex flex-wrap gap-1 border-b border-rule-dark/40 pb-px">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as TabId)}
            className={`rounded-t-sm px-4 py-2 font-display text-xs font-semibold tracking-[0.12em] uppercase transition ${
              tab === t.id
                ? 'border border-b-0 border-rule-dark/40 bg-panel text-forest'
                : 'text-ink-muted hover:text-forest'
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <div className="sheet-panel p-4 sm:p-6">
        {tab === 'overview' ? (
          <OverviewTab character={character} onChange={onChange} />
        ) : null}
        {tab === 'classes' ? (
          <ClassesTab character={character} onChange={onChange} />
        ) : null}
        {tab === 'abilities' ? (
          <AbilitiesTab character={character} onChange={onChange} />
        ) : null}
        {tab === 'combat' ? (
          <CombatTab character={character} onChange={onChange} />
        ) : null}
        {tab === 'feats' ? (
          <FeatsTab character={character} onChange={onChange} />
        ) : null}
        {tab === 'skills' ? (
          <Suspense fallback={<p className="text-sm text-ink-muted">Loading skills…</p>}>
            <SkillsTab character={character} onChange={onChange} />
          </Suspense>
        ) : null}
        {tab === 'equipment' ? (
          <EquipmentTab character={character} onChange={onChange} />
        ) : null}
        {tab === 'spells' ? (
          <SpellsTab character={character} onChange={onChange} />
        ) : null}
        {tab === 'status' ? (
          <StatusEffectsTab character={character} onChange={onChange} />
        ) : null}
        {tab.startsWith('class:')
          ? (() => {
              const classId = tab.slice('class:'.length)
              const meta = dynamicClassTabs.find((entry) => entry.classId === classId)
              return (
                <ClassDetailTab
                  character={character}
                  classId={classId}
                  className={meta?.label ?? classId}
                  onChange={onChange}
                />
              )
            })()
          : null}
      </div>
    </div>
  )
}

function StatChip({
  label,
  value,
  sub,
  icon,
}: {
  label: string
  value: string
  sub?: string
  icon?: ReactNode
}) {
  return (
    <div className="bg-panel px-4 py-3">
      <div className="flex items-center gap-1.5">
        {icon}
        <p className="sheet-label">{label}</p>
      </div>
      <p className="mt-1 font-display text-xl font-bold tabular-nums text-ink">{value}</p>
      {sub ? <p className="text-xs text-ink-muted">{sub}</p> : null}
    </div>
  )
}
