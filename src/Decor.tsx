import { daysLabel, daysLeft } from './dates'
import type { Item } from './types'

export function Ticker({ items }: { items: Item[] }) {
  if (items.length === 0) return null
  const words = items.slice(0, 8).map((i) => `${i.name}: ${daysLabel(daysLeft(i.expires_on))}`)
  // Listed twice so the loop has no gap.
  return (
    <div className="ticker" aria-hidden="true">
      <div>{[...words, ...words, ...words, ...words].map((w, n) => <span key={n}>{w}</span>)}</div>
    </div>
  )
}

const VINE = [
  'M0 30C60 38 92 78 150 80S240 52 292 96',
  'M62 48c4 30-6 52-30 70',
  'M150 80c-2 30 14 52 40 60',
  'M222 68c8-24 26-36 52-36',
  'M32 118c-18-4-26 8-24 20 14 4 26-4 24-20z',
  'M190 140c18-6 30 4 30 18-14 6-30-2-30-18z',
  'M274 32c2-18 16-24 28-20 0 16-12 24-28 20z',
  'M292 96c18-4 30 8 28 22-16 4-28-6-28-22z',
]

const FOOD: [string, string, string][] = [
  ['🍓', '14%', '150px'], ['🥑', '24%', '40px'], ['🥕', '74%', '44px'], ['🧀', '85%', '160px'],
]

export function Decor() {
  return (
    <div aria-hidden="true">
      {['left', 'right'].map((side) => (
        <svg key={side} className={`vine ${side}`} viewBox="0 0 330 170">
          {VINE.map((d) => <path key={d} d={d} pathLength={1} />)}
        </svg>
      ))}
      <div className="floaters">
        {FOOD.map(([emoji, left, top], n) => (
          <span key={emoji} style={{ left, top, animationDelay: `${-n * 1.4}s` }}>{emoji}</span>
        ))}
      </div>
    </div>
  )
}
