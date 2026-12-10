import { useEffect, useState, type ChangeEvent } from 'react'
import { today } from './dates'
import { canScan, scanFridge } from './photo'
import type { Food, NewItem } from './types'

type Added = { id: string; name: string; emoji: string }
type Props = {
  catalog: Food[]
  empty: boolean
  onAdd: (items: NewItem[]) => Promise<Added[]>
  onRemove: (ids: string[]) => Promise<void>
}

const plain = (name: string) => name.toLowerCase().trim().replace(/e?s$/, '')

/** One photo of the whole fridge adds everything in it. Mistakes can be taken back out. */
export default function FridgeScan({ catalog, empty, onAdd, onRemove }: Props) {
  const [ready, setReady] = useState(false)
  const [looking, setLooking] = useState(false)
  const [added, setAdded] = useState<Added[]>([])
  const [message, setMessage] = useState('')

  useEffect(() => {
    canScan().then(setReady)
  }, [])

  async function onPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setLooking(true)
    setAdded([])
    setMessage('')
    try {
      const { items, reason } = await scanFridge(file)
      if (items.length === 0) {
        setMessage(`No food found. ${reason}`)
      } else {
        const rows = items.map((found): NewItem => {
          const food = catalog.find((f) => plain(f.name) === plain(found.name))
          return {
            food_id: food?.id ?? null,
            name: (food?.name ?? found.name).trim().slice(0, 60) || 'Food',
            emoji: food?.emoji ?? (/\p{Extended_Pictographic}/u.test(found.emoji) && found.emoji.length <= 8 ? found.emoji : '🍽️'),
            location: found.location,
            purchased_on: today(),
            shelf_life_days: found.days_left,
          }
        })
        setAdded(await onAdd(rows))
      }
    } catch (error) {
      setMessage((error as Error).message)
    }
    setLooking(false)
  }

  if (!ready) return null
  return (
    <div className={`scan ${empty ? 'big' : ''}`}>
      <label className={`photo ${looking ? 'off' : ''}`}>
        {looking ? 'Looking through your fridge…' : '📸 Snap your fridge to add everything'}
        <input type="file" accept="image/*" onChange={onPhoto} disabled={looking} />
      </label>
      <div role="status">
        {message && <p className="verdict no">{message}</p>}
        {added.length > 0 && (
          <>
            <p>Added {added.length} thing{added.length > 1 ? 's' : ''}. Tap any that are wrong to remove them. Days left are estimates.</p>
            <div className="chips">
              {added.map((item) => (
                <button key={item.id} type="button" aria-label={`Remove ${item.name}`}
                  onClick={() => { setAdded((all) => all.filter((a) => a.id !== item.id)); onRemove([item.id]) }}>
                  {item.emoji} {item.name} ✕
                </button>
              ))}
              <button type="button" className="link" onClick={() => { onRemove(added.map((a) => a.id)); setAdded([]) }}>Undo all</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
