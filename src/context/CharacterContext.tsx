import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { characterApi } from '../api/characters'
import type {
  Character,
  CharacterSummary,
  CreateCharacterInput,
  UpdateCharacterInput,
} from '../types/character'

interface CharacterContextValue {
  summaries: CharacterSummary[]
  loadingList: boolean
  refreshList: () => Promise<void>
  createCharacter: (input: CreateCharacterInput) => Promise<Character>
  deleteCharacter: (id: string) => Promise<void>
  getCharacter: (id: string) => Promise<Character | null>
  saveCharacter: (id: string, patch: UpdateCharacterInput) => Promise<Character>
}

const CharacterContext = createContext<CharacterContextValue | null>(null)

export function CharacterProvider({ children }: { children: ReactNode }) {
  const [summaries, setSummaries] = useState<CharacterSummary[]>([])
  const [loadingList, setLoadingList] = useState(true)

  const refreshList = useCallback(async () => {
    setLoadingList(true)
    try {
      const list = await characterApi.list()
      setSummaries(list)
    } finally {
      setLoadingList(false)
    }
  }, [])

  useEffect(() => {
    void refreshList()
  }, [refreshList])

  const createCharacter = useCallback(
    async (input: CreateCharacterInput) => {
      const created = await characterApi.create(input)
      await refreshList()
      return created
    },
    [refreshList],
  )

  const deleteCharacter = useCallback(
    async (id: string) => {
      await characterApi.remove(id)
      await refreshList()
    },
    [refreshList],
  )

  const getCharacter = useCallback(async (id: string) => characterApi.get(id), [])

  const saveCharacter = useCallback(
    async (id: string, patch: UpdateCharacterInput) => {
      const updated = await characterApi.update(id, patch)
      await refreshList()
      return updated
    },
    [refreshList],
  )

  return (
    <CharacterContext.Provider
      value={{
        summaries,
        loadingList,
        refreshList,
        createCharacter,
        deleteCharacter,
        getCharacter,
        saveCharacter,
      }}
    >
      {children}
    </CharacterContext.Provider>
  )
}

export function useCharacters() {
  const ctx = useContext(CharacterContext)
  if (!ctx) throw new Error('useCharacters must be used within CharacterProvider')
  return ctx
}
