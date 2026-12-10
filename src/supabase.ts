import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

/** null until the project URL and key are configured (the sample fridge still works). */
export const supabase = url && key ? createClient(url, key) : null
