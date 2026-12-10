import { daysLeft, freshness, shortDate } from './dates'
import type { Item } from './types'

const GROUPS = [
  { key: 'now', title: 'Use these first', match: (d: number) => d <= 2 },
  { key: 'week', title: 'This week', match: (d: number) => d > 2 && d <= 7 },
  { key: 'later', title: 'Still good', match: (d: number) => d > 7 },
]

export default function ItemList({ items, onResolve }: { items: Item[]; onResolve: (id: string, status: 'eaten' | 'tossed') => void }) {
  return (
    <>
      {GROUPS.map((group) => {
        const rows = items.filter((i) => group.match(daysLeft(i.expires_on)))
        if (rows.length === 0) return null
        return (
          <section key={group.key} className={`group ${group.key}`}>
            <h3>{group.title}<span>{rows.length}</span></h3>
            <ul className="items">
              {rows.map((item, n) => {
                const days = daysLeft(item.expires_on)
                const unit = Math.abs(days) === 1 ? 'day' : 'days'
                return (
                  <li key={item.id} style={{ animationDelay: `${n * 60}ms` }}>
                    <span className="emoji">{item.emoji}</span>
                    <span className="what">
                      <strong>{item.name}</strong>
                      <small>{item.location} · bought {shortDate(item.purchased_on)}</small>
                    </span>
                    <span className={`badge ${freshness(days)}`}>
                      <b>{Math.abs(days)}</b>
                      <small>{unit} {days < 0 ? 'past' : 'left'}</small>
                    </span>
                    <button title="Used it" aria-label={`Used ${item.name}`} onClick={() => onResolve(item.id, 'eaten')}>✓</button>
                    <button title="Threw it out" aria-label={`Threw out ${item.name}`} onClick={() => onResolve(item.id, 'tossed')}>🗑</button>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </>
  )
}
