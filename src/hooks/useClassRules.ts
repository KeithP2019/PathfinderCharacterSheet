import { useEffect, useMemo, useState } from 'react'
import {
  getClassDefinitions,
  getLastKnownClassCatalog,
  listClasses,
} from '../api/classesCompendium'
import type { Character } from '../types/character'
import type { ClassDefinition, ClassSummary } from '../types/compendium/classes'
import { computeClassRules, type ClassRulesSnapshot } from '../lib/classRules'

export type UseClassRulesResult = {
  catalog: ClassSummary[]
  catalogError: string | null
  catalogLoading: boolean
  definitions: Map<string, ClassDefinition>
  definitionsLoading: boolean
  rules: ClassRulesSnapshot
}

/**
 * Loads the classes catalog + definitions for the character's class ids,
 * and exposes a computed rules snapshot.
 */
export function useClassRules(character: Character): UseClassRulesResult {
  const [catalog, setCatalog] = useState<ClassSummary[]>(
    () => getLastKnownClassCatalog() ?? [],
  )
  const [catalogError, setCatalogError] = useState<string | null>(null)
  const [catalogLoading, setCatalogLoading] = useState(true)
  const [definitions, setDefinitions] = useState<Map<string, ClassDefinition>>(
    () => new Map(),
  )
  const [definitionsLoading, setDefinitionsLoading] = useState(false)

  useEffect(() => {
    let cancelled = false
    setCatalogLoading(true)
    setCatalogError(null)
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
      .finally(() => {
        if (!cancelled) setCatalogLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const classIdsKey = useMemo(() => {
    const ids = [
      ...new Set(
        character.classLevels.map(
          (entry) => entry.classId || entry.className.toLowerCase(),
        ),
      ),
    ]
    return ids.sort().join(',')
  }, [character.classLevels])

  useEffect(() => {
    let cancelled = false
    const ids = classIdsKey ? classIdsKey.split(',').filter(Boolean) : []
    if (ids.length === 0) {
      setDefinitions(new Map())
      return
    }
    setDefinitionsLoading(true)
    void getClassDefinitions(ids)
      .then((map) => {
        if (!cancelled) setDefinitions(map)
      })
      .finally(() => {
        if (!cancelled) setDefinitionsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [classIdsKey])

  const rules = useMemo(
    () => computeClassRules({ character, definitions }),
    [character, definitions],
  )

  return {
    catalog,
    catalogError,
    catalogLoading,
    definitions,
    definitionsLoading,
    rules,
  }
}
