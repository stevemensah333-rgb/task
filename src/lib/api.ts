// Every database call the app makes lives in this file.
//
// Each function either returns data or throws an Error, so callers can use
// plain try/catch. Row-level security in the database decides what each user
// may see or change; these functions never need to filter by user themselves.

import { supabase } from './supabase'
import type { Item, ItemChanges, List, ListWithItems, Share } from './types'

const LIST_COLUMNS = 'id, user_id, name, created_at'
const ITEM_COLUMNS = 'id, list_id, text, done, due_date, position, created_at'

type Result<T> = { data: T | null; error: { message: string } | null }

/** For calls that only change data: throw if Supabase reported an error. */
function check(result: Result<unknown>): void {
  if (result.error) throw new Error(result.error.message)
}

/** For calls that read data: throw on error, otherwise return the rows. */
function unwrap<T>(result: Result<T>): T {
  check(result)
  if (result.data === null) throw new Error('No data returned')
  return result.data
}

// ── Lists ────────────────────────────────────────────────────────────────────

/** All lists the user can see (own + shared), each with a light summary of its items. */
export async function fetchListsWithItems(): Promise<ListWithItems[]> {
  const result = await supabase
    .from('lists')
    .select(`${LIST_COLUMNS}, items(id, text, done, due_date)`)
    .order('created_at')
  return unwrap(result)
}

/** One list, or null if it doesn't exist or the user has no access. */
export async function fetchList(id: string): Promise<List | null> {
  const { data, error } = await supabase.from('lists').select(LIST_COLUMNS).eq('id', id).maybeSingle()
  // 22P02 = the id in the URL isn't a valid UUID; treat it like "not found".
  if (error?.code === '22P02') return null
  if (error) throw new Error(error.message)
  return data
}

export async function createList(name: string): Promise<List> {
  return unwrap(await supabase.from('lists').insert({ name }).select(LIST_COLUMNS).single())
}

export async function renameList(id: string, name: string): Promise<void> {
  check(await supabase.from('lists').update({ name }).eq('id', id))
}

export async function deleteList(id: string): Promise<void> {
  check(await supabase.from('lists').delete().eq('id', id))
}

// ── Items ────────────────────────────────────────────────────────────────────

export async function fetchItems(listId: string): Promise<Item[]> {
  return unwrap(await supabase.from('items').select(ITEM_COLUMNS).eq('list_id', listId).order('position'))
}

export async function addItem(listId: string, text: string, dueDate: string | null): Promise<Item> {
  return unwrap(
    await supabase.from('items').insert({ list_id: listId, text, due_date: dueDate }).select(ITEM_COLUMNS).single(),
  )
}

export async function updateItem(id: string, changes: ItemChanges): Promise<void> {
  check(await supabase.from('items').update(changes).eq('id', id))
}

export async function deleteItem(id: string): Promise<void> {
  check(await supabase.from('items').delete().eq('id', id))
}

export async function deleteCompletedItems(listId: string): Promise<void> {
  check(await supabase.from('items').delete().eq('list_id', listId).eq('done', true))
}

// ── Sharing ──────────────────────────────────────────────────────────────────

export async function fetchShares(listId: string): Promise<Share[]> {
  return unwrap(await supabase.from('list_shares').select('user_id, email').eq('list_id', listId).order('created_at'))
}

/**
 * Share a list by email. The database function checks that the caller owns
 * the list and that the email belongs to a registered user.
 * Returns the (normalised) email it was shared with.
 */
export async function shareList(listId: string, email: string): Promise<string> {
  return unwrap<string>(await supabase.rpc('share_list', { p_list_id: listId, p_email: email }))
}

/** Remove someone's access (owner), or leave a shared list (pass your own user id). */
export async function removeShare(listId: string, userId: string): Promise<void> {
  check(await supabase.from('list_shares').delete().eq('list_id', listId).eq('user_id', userId))
}
