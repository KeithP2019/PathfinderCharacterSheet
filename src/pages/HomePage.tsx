import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Trash2 } from 'lucide-react'
import { useCharacters } from '../context/CharacterContext'
import type { Alignment } from '../types/character'
import { LEGACY_PLAYABLE_CLASSES } from '../types/character'
import {
  CLASS_CATEGORY_LABELS,
  CLASS_CATEGORY_ORDER,
  type ClassCategory,
  type ClassSummary,
} from '../types/compendium/classes'
import {
  getLastKnownClassCatalog,
  listClasses,
} from '../api/classesCompendium'
import {
  DangerButton,
  PrimaryButton,
  SecondaryButton,
  SelectInput,
  TextInput,
} from '../components/ui/Form'

const ALIGNMENTS: Alignment[] = ['LG', 'NG', 'CG', 'LN', 'N', 'CN', 'LE', 'NE', 'CE']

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

export function HomePage() {
  const { summaries, loadingList, createCharacter, deleteCharacter } = useCharacters()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const showCreate = searchParams.get('new') === '1'

  const [name, setName] = useState('')
  const [playerName, setPlayerName] = useState('')
  const [race, setRace] = useState('Human')
  const [classId, setClassId] = useState('fighter')
  const [alignment, setAlignment] = useState<Alignment>('N')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [catalog, setCatalog] = useState<ClassSummary[]>(
    () => getLastKnownClassCatalog() ?? [],
  )
  const [catalogError, setCatalogError] = useState<string | null>(null)

  useEffect(() => {
    if (!showCreate) {
      setName('')
      setPlayerName('')
      setRace('Human')
      setClassId('fighter')
      setAlignment('N')
      setError(null)
    }
  }, [showCreate])

  useEffect(() => {
    let cancelled = false
    void listClasses()
      .then((items) => {
        if (!cancelled) setCatalog(items)
      })
      .catch((err) => {
        if (cancelled) return
        const cached = getLastKnownClassCatalog()
        if (cached?.length) setCatalog(cached)
        setCatalogError(
          err instanceof Error ? err.message : 'Classes API unavailable',
        )
      })
    return () => {
      cancelled = true
    }
  }, [])

  const grouped = useMemo(() => groupCatalog(catalog), [catalog])

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      setError('Character name is required.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const selected = catalog.find((entry) => entry.id === classId)
      const created = await createCharacter({
        name,
        playerName,
        race,
        classId,
        className: selected?.name ?? classId,
        alignment,
      })
      setSearchParams({})
      navigate(`/characters/${created.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create character')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string, charName: string) {
    if (!confirm(`Delete ${charName}? This cannot be undone.`)) return
    await deleteCharacter(id)
  }

  return (
    <div className="space-y-6">
      <header className="sheet-panel px-6 py-8">
        <p className="sheet-label">Campaign Roster</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-forest sm:text-4xl">
          Your Characters
        </h1>
        <p className="mt-3 max-w-2xl text-ink-muted">
          Track ability scores, combat stats, equipment, and spells in a HeroLab-style sheet.
          Data is stored locally for now; the API layer is ready to swap to AWS later.
        </p>
        <div className="mt-6">
          <PrimaryButton onClick={() => setSearchParams({ new: '1' })}>
            <Plus className="h-4 w-4" />
            Create Character
          </PrimaryButton>
        </div>
      </header>

      {showCreate ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
          <form
            onSubmit={handleCreate}
            className="sheet-panel w-full max-w-lg space-y-4 p-6 shadow-xl"
          >
            <h2 className="font-display text-xl font-bold text-forest">New Character</h2>
            <TextInput
              label="Character Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              required
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <TextInput
                label="Player"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
              />
              <SelectInput
                label="Alignment"
                value={alignment}
                onChange={(e) => setAlignment(e.target.value as Alignment)}
              >
                {ALIGNMENTS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </SelectInput>
              <TextInput label="Race" value={race} onChange={(e) => setRace(e.target.value)} />
              <SelectInput
                label="Starting Class"
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
              >
                {grouped.length === 0
                  ? LEGACY_PLAYABLE_CLASSES.map((name) => (
                      <option key={name} value={name.toLowerCase()}>
                        {name}
                      </option>
                    ))
                  : grouped.map((group) => (
                      <optgroup key={group.category} label={group.label}>
                        {group.items.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                          </option>
                        ))}
                      </optgroup>
                    ))}
              </SelectInput>
            </div>
            {catalogError ? (
              <p className="text-xs text-blood">
                {catalogError}. Start the classes API on port 3004
                {catalog.length ? ' — using cached/fallback classes.' : ' — showing legacy fallbacks.'}
              </p>
            ) : null}
            {error ? <p className="text-sm text-blood">{error}</p> : null}
            <div className="flex justify-end gap-2 pt-2">
              <SecondaryButton type="button" onClick={() => setSearchParams({})}>
                Cancel
              </SecondaryButton>
              <PrimaryButton type="submit" disabled={saving}>
                {saving ? 'Creating…' : 'Create'}
              </PrimaryButton>
            </div>
          </form>
        </div>
      ) : null}

      <section className="sheet-panel overflow-hidden">
        <div className="border-b border-rule px-5 py-3">
          <h2 className="font-display text-sm font-bold tracking-[0.14em] text-forest uppercase">
            Characters
          </h2>
        </div>
        {loadingList ? (
          <p className="p-6 text-ink-muted">Loading roster…</p>
        ) : summaries.length === 0 ? (
          <p className="p-6 text-ink-muted">No characters yet. Create one to begin.</p>
        ) : (
          <ul className="divide-y divide-rule">
            {summaries.map((c) => (
              <li
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition hover:bg-parchment-light/60"
              >
                <button
                  type="button"
                  className="min-w-0 flex-1 text-left"
                  onClick={() => navigate(`/characters/${c.id}`)}
                >
                  <p className="font-display text-lg font-semibold text-ink">{c.name}</p>
                  <p className="text-sm text-ink-muted">
                    {c.race} {c.className}
                  </p>
                </button>
                <div className="flex items-center gap-2">
                  <SecondaryButton onClick={() => navigate(`/characters/${c.id}`)}>
                    Open Sheet
                  </SecondaryButton>
                  <DangerButton
                    aria-label={`Delete ${c.name}`}
                    onClick={() => void handleDelete(c.id, c.name)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </DangerButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
