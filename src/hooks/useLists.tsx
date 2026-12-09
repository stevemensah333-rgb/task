// Shared state for "all my lists", used by the sidebar, the overview page and
// the list page (so counts stay in sync everywhere).
//
// <ListsProvider> loads the lists once; any component can then call useLists().
// After changing items, call reload() to refresh the counts.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as api from '../lib/api'
import type { ListWithItems } from '../lib/types'

type ListsContextValue = {
  lists: ListWithItems[]
  loading: boolean
  error: string | null
  reload: () => Promise<void>
  createList: (name: string) => Promise<ListWithItems>
  renameList: (id: string, name: string) => Promise<void>
  deleteList: (id: string) => Promise<void>
}

const ListsContext = createContext<ListsContextValue | null>(null)

export function ListsProvider({ children }: { children: ReactNode }) {
  const [lists, setLists] = useState<ListWithItems[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      setLists(await api.fetchListsWithItems())
      setError(null)
    } catch {
      setError('Could not load your lists. Check your connection and refresh.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

  const createList = useCallback(async (name: string) => {
    const list = await api.createList(name)
    const withItems = { ...list, items: [] }
    setLists((prev) => [...prev, withItems])
    return withItems
  }, [])

  const renameList = useCallback(async (id: string, name: string) => {
    await api.renameList(id, name)
    setLists((prev) => prev.map((list) => (list.id === id ? { ...list, name } : list)))
  }, [])

  const deleteList = useCallback(async (id: string) => {
    await api.deleteList(id)
    setLists((prev) => prev.filter((list) => list.id !== id))
  }, [])

  const value = useMemo(
    () => ({ lists, loading, error, reload, createList, renameList, deleteList }),
    [lists, loading, error, reload, createList, renameList, deleteList],
  )
  return <ListsContext.Provider value={value}>{children}</ListsContext.Provider>
}

export function useLists(): ListsContextValue {
  const value = useContext(ListsContext)
  if (!value) throw new Error('useLists() must be used inside <ListsProvider>')
  return value
}
