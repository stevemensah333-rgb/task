import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

if (!url || !anonKey) {
  throw new Error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy .env.example to .env.local and fill them in.',
  )
}

// persistSession keeps the user logged in across refreshes (stored in localStorage)
// until they log out or the refresh token expires.
export const supabase = createClient(url, anonKey, {
  auth: { persistSession: true, autoRefreshToken: true },
})

export type List = { id: string; user_id: string; name: string; created_at: string }
export type Item = {
  id: string
  list_id: string
  text: string
  done: boolean
  due_date: string | null
  position: number
  created_at: string
}
export const ITEM_COLUMNS = 'id, list_id, text, done, due_date, position, created_at'
