import { useState, type ChangeEvent, type FormEvent } from 'react'
import { daysLeft, today } from './dates'
import { estimateFromPhoto } from './photo'
import type { Food, Location, NewItem } from './types'

const daysFor = (food: Food | undefined, location: Location) => food?.[`${location}_days`] ?? null

export default function AddFood({ catalog, onAdd }: { catalog: Food[]; onAdd: (item: NewItem) => Promise<void> }) {
  const [name, setName] = useState('')
  const [location, setLocation] = useState<Location>('fridge')
  const [boughtOn, setBoughtOn] = useState(today())
  const [custom, setCustom] = useState('')
  const [busy, setBusy] = useState(false)

  const food = catalog.find((f) => f.name.toLowerCase() === name.trim().toLowerCase())
  // Days since it was bought, and how many typical days that leaves.
  const age = Math.max(0, -daysLeft(boughtOn || today()))
  const suggested = Math.max(0, (daysFor(food, location) ?? 7) - age)

  const [looking, setLooking] = useState(false)
  const [verdict, setVerdict] = useState<{ ok: boolean; text: string } | null>(null)

  /** A new food or place makes an earlier photo estimate meaningless. */
  function change(update: () => void) {
    update()
    if (verdict) {
      setVerdict(null)
      setCustom('')
    }
  }

  async function onPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setLooking(true)
    setVerdict(null)
    setCustom('')
    try {
      const result = await estimateFromPhoto(file, food?.name ?? name.trim(), location)
      if (result.possible) {
        setCustom(String(result.days_left))
        setVerdict({ ok: true, text: `About ${result.days_left} day${result.days_left === 1 ? '' : 's'} left. ${result.reason} Check the number, then press Add.` })
      } else {
        setVerdict({ ok: false, text: `Not possible. ${result.reason}` })
      }
    } catch (error) {
      setVerdict({ ok: false, text: (error as Error).message })
    }
    setLooking(false)
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    await onAdd({
      food_id: food?.id ?? null,
      name: food?.name ?? name.trim(),
      emoji: food?.emoji ?? '🍽️',
      location,
      purchased_on: boughtOn,
      shelf_life_days: Math.min(3650, age + (custom === '' ? suggested : Number(custom))),
    })
    setName('')
    setVerdict(null)
    setCustom('')
    setBusy(false)
  }

  return (
    <form className="add" onSubmit={submit}>
      <label className="grow">What did you buy?
        <input list="foods" value={name} onChange={(e) => change(() => setName(e.target.value))} placeholder="Milk, spinach…" maxLength={60} required />
      </label>
      <datalist id="foods">{catalog.map((f) => <option key={f.id} value={f.name} />)}</datalist>
      <label>Where
        <select value={location} onChange={(e) => change(() => setLocation(e.target.value as Location))}>
          <option value="fridge">Fridge</option>
          <option value="freezer">Freezer</option>
          <option value="pantry">Pantry</option>
        </select>
      </label>
      <label>Bought
        <input type="date" value={boughtOn} max={today()} onChange={(e) => setBoughtOn(e.target.value)} required />
      </label>
      <label>Days left
        <input type="number" min="0" max="3650" value={custom} placeholder={String(suggested)} onChange={(e) => setCustom(e.target.value)} />
      </label>
      <button className="primary" disabled={busy || looking || !name.trim()}>Add</button>
      <label className={`photo ${!name.trim() || looking ? 'off' : ''}`}>
        {looking ? 'Looking…' : '📷 Estimate from a photo'}
        <input type="file" accept="image/*" onChange={onPhoto} disabled={!name.trim() || looking} />
      </label>
      <p className={`verdict ${verdict && !verdict.ok ? 'no' : ''}`} role="status">
        {verdict?.text ?? 'Name the food, then add a photo or type the days left. Photos are checked by Claude and not saved.'}
      </p>
    </form>
  )
}
