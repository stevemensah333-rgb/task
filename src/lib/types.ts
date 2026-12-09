// Shapes of the rows we read from Supabase. Kept in one place so every file agrees.

export type List = {
  id: string
  user_id: string // owner of the list
  name: string
  created_at: string
}

export type Item = {
  id: string
  list_id: string
  text: string
  done: boolean
  due_date: string | null // 'YYYY-MM-DD' or null
  position: number // manual sort order (smaller = higher up)
  created_at: string
}

/** The few item fields the sidebar and overview need to show counts and due items. */
export type ItemSummary = Pick<Item, 'id' | 'text' | 'done' | 'due_date'>

/** A list together with a summary of its items. */
export type ListWithItems = List & { items: ItemSummary[] }

/** Someone a list has been shared with. */
export type Share = { user_id: string; email: string }

export type ItemChanges = Partial<Pick<Item, 'text' | 'done' | 'due_date' | 'position'>>
