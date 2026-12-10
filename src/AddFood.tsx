import { useState, type FormEvent } from 'react'
import { today } from './dates'
import type { Food, Location, NewItem } from './types'

const daysFor = (food: Food | undefined, location: Location) => food?.[`${location}_days`] ?? null

export default function AddFood({ catalog, onAdd }: { catalog: Food[]; onAdd: (item: NewItem) => Promise<void> }) {
  const [name, setName] = useState('')
  const [location, setLocation] = useState<Location>('fridge')
  const [boughtOn, setBoughtOn] = useState(today())
  const [custom, setCustom] = useState('')
  const [busy, setBusy] = useState(false)

  const food = catalog.find((f) => f.name.toLowerCase() === name.trim().toLowerCase())
  const suggested = daysFor(food, location) ?? 7

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    await onAdd({
      food_id: food?.id ?? null,
      name: food?.name ?? name.trim(),
      emoji: food?.emoji ?? '🍽️',
      location,
      purchased_on: boughtOn,
      shelf_life_days: custom === '' ? suggested : Number(custom),
    })
    setName('')
    setCustom('')
    setBusy(false)
  }

  return (
    <form className="add" onSubmit={submit}>
      <label className="grow">What did you buy?
        <input list="foods" value={name} onChange={(e) => setName(e.target.value)} placeholder="Milk, spinach…" maxLength={60} required />
      </label>
      <datalist id="foods">{catalog.map((f) => <option key={f.id} value={f.name} />)}</datalist>
      <label>Where
        <select value={location} onChange={(e) => setLocation(e.target.value as Location)}>
          <option value="fridge">Fridge</option>
          <option value="freezer">Freezer</option>
          <option value="pantry">Pantry</option>
        </select>
      </label>
      <label>Bought
        <input type="date" value={boughtOn} max={today()} onChange={(e) => setBoughtOn(e.target.value)} required />
      </label>
      <label>Good for (days)
        <input type="number" min="0" max="3650" value={custom} placeholder={String(suggested)} onChange={(e) => setCustom(e.target.value)} />
      </label>
      <button className="primary" disabled={busy || !name.trim()}>Add</button>
    </form>
  )
}
