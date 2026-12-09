// Everything the list page does with items: load, add, edit, tick, delete,
// reorder and clear completed.
//
// Changes are "optimistic": the screen updates immediately, then the change is
// saved. If saving fails, the screen goes back to how it was and `error` is set.

import { useCallback, useEffect, useState } from 'react'
import * as api from '../lib/api'
import { positionBetween, sortItems } from '../lib/items'
import type { Item, ItemChanges, List } from '../lib/types'
import { useLists } from './useLists'

export function useListItems(listId: string) {
  const { reload: reloadLists } = useLists()
  const [list, setList] = useState<List | null>(null)
  const [items, setItems] = useState<Item[]>([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Load the list and its items whenever the list id changes.
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setNotFound(false)
    setError(null)
    Promise.all([api.fetchList(listId), api.fetchItems(listId)])
      .then(([foundList, foundItems]) => {
        if (cancelled) return
        if (!foundList) setNotFound(true)
        setList(foundList)
        setItems(foundItems)
      })
      .catch(() => !cancelled && setError('Could not load this list. Please refresh.'))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [listId])

  /** Run a save; on failure restore `previous` and show `message`. Refresh sidebar counts either way. */
  const save = useCallback(
    async (previous: Item[], task: () => Promise<void>, message: string) => {
      try {
        await task()
        setError(null)
      } catch {
        setItems(previous)
        setError(message)
      }
      reloadLists()
    },
    [reloadLists],
  )

  async function add(text: string, dueDate: string | null): Promise<Item | null> {
    try {
      const item = await api.addItem(listId, text, dueDate)
      setItems((prev) => [...prev, item])
      setError(null)
      reloadLists()
      return item
    } catch {
      setError('Could not add the item. Please try again.')
      return null
    }
  }

  function update(id: string, changes: ItemChanges) {
    const previous = items
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...changes } : item)))
    return save(previous, () => api.updateItem(id, changes), 'Could not save your change. Please try again.')
  }

  function remove(id: string) {
    const previous = items
    setItems((prev) => prev.filter((item) => item.id !== id))
    return save(previous, () => api.deleteItem(id), 'Could not delete the item. Please try again.')
  }

  function clearCompleted() {
    const previous = items
    setItems((prev) => prev.filter((item) => !item.done))
    return save(previous, () => api.deleteCompletedItems(listId), 'Could not clear completed items. Please try again.')
  }

  /**
   * Move item `movedId` to where `targetId` is, within the same group (open or done).
   * Only the moved item is saved: it gets a position halfway between its new neighbours.
   */
  function reorder(movedId: string, targetId: string) {
    const moved = items.find((item) => item.id === movedId)
    if (!moved || movedId === targetId) return
    const group = sortItems(items).filter((item) => item.done === moved.done)
    const from = group.findIndex((item) => item.id === movedId)
    const to = group.findIndex((item) => item.id === targetId)
    if (to < 0) return
    const reordered = [...group]
    reordered.splice(from, 1)
    reordered.splice(to, 0, moved)
    const position = positionBetween(reordered[to - 1]?.position, reordered[to + 1]?.position)
    return update(movedId, { position })
  }

  return {
    list,
    setList,
    items,
    loading,
    notFound,
    error,
    setError,
    add,
    update,
    remove,
    clearCompleted,
    reorder,
  }
}
