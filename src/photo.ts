import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from './supabase'
import type { Location } from './types'

export type Estimate = { possible: boolean; days_left: number; reason: string }

/** Shrink to a small JPEG (also drops location metadata) and return base64. */
async function toJpeg(file: File, max = 1024): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.8).split(',')[1]
}

export async function estimateFromPhoto(file: File, food: string, location: Location): Promise<Estimate> {
  if (!supabase) throw new Error('Supabase is not connected yet.')
  const image = await toJpeg(file).catch(() => {
    throw new Error('That file could not be read as a picture.')
  })
  const { data, error } = await supabase.functions.invoke('estimate-freshness', { body: { food, location, image } })
  if (!error) return data as Estimate
  const body = error instanceof FunctionsHttpError ? await error.context.json().catch(() => null) : null
  throw new Error(body?.error ?? 'Photo estimates are not available right now. Type the days instead.')
}

export type Found = { name: string; emoji: string; location: 'fridge' | 'freezer'; days_left: number }

/** True once the deployed function knows how to scan a whole fridge. */
export async function canScan(): Promise<boolean> {
  if (!supabase) return false
  const { data } = await supabase.functions.invoke('estimate-freshness', { method: 'GET' })
  return data?.scan === true
}

export async function scanFridge(file: File): Promise<{ items: Found[]; reason: string }> {
  if (!supabase) throw new Error('Supabase is not connected yet.')
  const image = await toJpeg(file, 1568).catch(() => {
    throw new Error('That file could not be read as a picture.')
  })
  const { data, error } = await supabase.functions.invoke('estimate-freshness', { body: { mode: 'scan', image } })
  if (!error) return data
  const body = error instanceof FunctionsHttpError ? await error.context.json().catch(() => null) : null
  throw new Error(body?.error ?? 'Fridge scans are not available right now. Add things one by one.')
}
