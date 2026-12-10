import { useCallback, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { sampleItems } from './sample'
import type { Food, Item, NewItem } from './types'

// Supabase signs people in by email, so a nickname becomes an address on this app's own
// domain. Nothing is ever sent to it.
const loginFor = (nickname: string) => `${nickname.trim().toLowerCase()}@virtual-fridge-bice.vercel.app`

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
    /** Turns the guest into a named account; same user, so the food stays. */
    async saveAs(nickname: string, password: string): Promise<boolean> {
      if (!supabase) return false
      const { data, error } = await supabase.auth.updateUser({ email: loginFor(nickname), password, data: { nickname } })
      if (error || !data.user.email) {
        setError(error?.code === 'email_exists' ? 'That nickname is taken.' : error?.message ?? 'Saving is not switched on yet.')
        return false
      }
      setError('')
      await supabase.auth.refreshSession()
      // Use the same name on the leaderboard; harmless if that is not set up.
      await supabase.rpc('set_nickname', { p_nickname: nickname })
      return true
    },
    async logIn(nickname: string, password: string): Promise<boolean> {
      if (!supabase) return false
      const { error } = await supabase.auth.signInWithPassword({ email: loginFor(nickname), password })
      setError(error ? 'Wrong nickname or password.' : '')
      return !error
    },
    async signOut() {
      await supabase?.auth.signOut()
    },
    async add(rows: NewItem[]) {
      if (supabase && userId) await done(supabase.from('fridge_items').insert(rows))
    },
    /** Add several things at once and report which rows were created. */
    async addMany(rows: NewItem[]): Promise<{ id: string; name: string; emoji: string }[]> {
      if (!supabase || !userId) return []
      const { data, error } = await supabase.from('fridge_items').insert(rows).select('id, name, emoji')
      if (error) throw new Error(error.message)
      await load()
      return data
    },
    /** Delete mistakes outright, so they never count as waste. */
    async remove(ids: string[]) {
      if (supabase && userId) await done(supabase.from('fridge_items').delete().in('id', ids))
    },
    async resolve(id: string, status: 'eaten' | 'tossed') {
      if (!supabase || !userId) return setItems((all) => all.filter((i) => i.id !== id))
      await done(supabase.from('fridge_items').update({ status, resolved_at: new Date().toISOString() }).eq('id', id))
    },
  }
}
