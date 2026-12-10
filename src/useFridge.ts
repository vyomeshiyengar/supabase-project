import { useCallback, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { sampleItems } from './sample'
import type { Food, Item, NewItem } from './types'

const COLUMNS = 'id, food_id, name, emoji, location, purchased_on, shelf_life_days, expires_on'

/** Signed out: an in-memory sample fridge. Signed in: your rows in Supabase, live. */
export function useFridge() {
  const [session, setSession] = useState<Session | null>(null)
  const [items, setItems] = useState<Item[]>(sampleItems)
  const [catalog, setCatalog] = useState<Food[]>([])
  const [error, setError] = useState('')
  const userId = session?.user.id

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    supabase?.from('food_catalog').select('*').order('name').then(({ data, error }) => {
      if (error) setError(error.message)
      else setCatalog(data)
    })
  }, [])

  const load = useCallback(async () => {
    if (!supabase) return
    const { data, error } = await supabase.from('fridge_items').select(COLUMNS)
      .eq('status', 'active').order('expires_on')
    if (error) setError(error.message)
    else setItems(data as Item[])
  }, [])

  useEffect(() => {
    if (!supabase || !userId) {
      setItems(sampleItems())
      return
    }
    setItems([])
    load()
    const client = supabase
    const channel = client.channel(`fridge-${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'fridge_items', filter: `user_id=eq.${userId}` }, load)
      .subscribe()
    return () => { client.removeChannel(channel) }
  }, [userId, load])

  /** Show a Supabase error if there is one, then refresh. */
  async function done(result: PromiseLike<{ error: { message: string } | null }>) {
    const { error } = await result
    setError(error?.message ?? '')
    await load()
  }

  return {
    session,
    items,
    catalog,
    error,
    async start() {
      if (!supabase) return setError('Supabase is not connected yet.')
      const { error } = await supabase.auth.signInAnonymously()
      setError(error?.message ?? '')
    },
    async emailLink(email: string): Promise<boolean> {
      if (!supabase) return false
      const options = { emailRedirectTo: window.location.href.split('#')[0] }
      // A guest keeps their fridge by attaching an email to the same user.
      const { error } = session?.user.is_anonymous
        ? await supabase.auth.updateUser({ email }, options)
        : await supabase.auth.signInWithOtp({ email, options })
      setError(error?.message ?? '')
      return !error
    },
    async signOut() {
      await supabase?.auth.signOut()
    },
    async add(rows: NewItem[]) {
      if (supabase && userId) await done(supabase.from('fridge_items').insert(rows))
    },
    async resolve(id: string, status: 'eaten' | 'tossed') {
      if (!supabase || !userId) return setItems((all) => all.filter((i) => i.id !== id))
      await done(supabase.from('fridge_items').update({ status, resolved_at: new Date().toISOString() }).eq('id', id))
    },
  }
}
