const DAY = 86_400_000

/** Today in the visitor's own time zone, as YYYY-MM-DD. */
export function today(offsetDays = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10)
}

export function daysLeft(expiresOn: string): number {
  return Math.round((Date.parse(expiresOn) - Date.parse(today())) / DAY)
}

/** "Dec 4" */
export function shortDate(date: string): string {
  return new Date(date).toLocaleDateString('en-CA', { month: 'short', day: 'numeric', timeZone: 'UTC' })
}

export type Freshness = 'expired' | 'urgent' | 'soon' | 'fresh'

export function freshness(days: number): Freshness {
  if (days < 0) return 'expired'
  if (days <= 2) return 'urgent'
  if (days <= 5) return 'soon'
  return 'fresh'
}

export function daysLabel(days: number): string {
  if (days < -1) return `${-days} days past`
  if (days === -1) return '1 day past'
  if (days === 0) return 'today'
  if (days === 1) return '1 day left'
  return `${days} days left`
}
