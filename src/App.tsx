import { useEffect, useRef, useState } from 'react'
import Fridge from './Fridge'
import AddFood from './AddFood'
import FridgeScan from './FridgeScan'
import Account from './Account'
import { useFridge } from './useFridge'
import ItemList from './ItemList'
import Leaderboard from './Leaderboard'
import { Decor } from './Decor'
import { daysLabel, daysLeft } from './dates'
import { sampleItems } from './sample'

export default function App() {
  const fridge = useFridge()
  const { session, items, catalog, error } = fridge
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<'food' | 'friends'>('food')
  const panel = useRef<HTMLElement>(null)

  // On phones the list sits below the fridge, so bring it into view after opening.
  useEffect(() => {
    if (open && window.matchMedia('(max-width: 900px)').matches) {
      const timer = setTimeout(() => panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 650)
      return () => clearTimeout(timer)
    }
  }, [open])

  const sorted = [...items].sort((a, b) => a.expires_on.localeCompare(b.expires_on))
  const urgent = items.filter((i) => daysLeft(i.expires_on) <= 2).length

  // Starter food for a brand new fridge, linked to the catalog by name.
  const fillSample = () => fridge.add(sampleItems().map(({ id, expires_on, ...item }) => ({
    ...item, food_id: catalog.find((f) => f.name === item.name)?.id ?? null,
  })))

  return (
    <>
    <Decor />
    <main>
      <header>
        <span className="eyebrow typed">Your virtual fridge</span>
        <h1>
          {['Eat', 'it', 'before', 'it'].map((w, n) => <span key={n}><span className="word" style={{ animationDelay: `${n * 110}ms` }}>{w}</span> </span>)}
          <em className="word" style={{ animationDelay: '440ms' }}>goes bad.</em>
        </h1>
        <p>{urgent > 0 ? `${urgent} thing${urgent > 1 ? 's' : ''} to use up now.` : 'Everything is looking fresh.'}</p>
      </header>

      <div className="layout">
        <div className="stage">
          <svg className="ribbon" viewBox="0 0 400 90" aria-hidden="true">
            <path d="M16 62C70 20 130 20 190 50s130 36 194-22" pathLength={1} />
          </svg>
          <Fridge open={open} onToggle={() => setOpen(!open)} items={sorted} />
        </div>

        <section className="panel" ref={panel}>
          {error && <p className="error" role="alert">{error}</p>}

          {!open ? (
            <div className="closed">
              <h2>What's in there?</h2>
              <p>Open the fridge to see everything you have and how many days each thing has left.</p>
              <ul className="alerts">
                {sorted.slice(0, 3).map((item, n) => (
                  <li key={item.id} style={{ animationDelay: `${600 + n * 250}ms` }}>
                    <span className="emoji">{item.emoji}</span>
                    <span><strong>{item.name}</strong><small>{daysLabel(daysLeft(item.expires_on))}</small></span>
                  </li>
                ))}
              </ul>
              <button className="primary" onClick={() => setOpen(true)}>Open the fridge</button>
            </div>
          ) : (
            <>
              <div className="tabs" role="tablist">
                <button role="tab" aria-selected={tab === 'food'} onClick={() => setTab('food')}>Fridge</button>
                <button role="tab" aria-selected={tab === 'friends'} onClick={() => setTab('friends')}>Leaderboard</button>
              </div>

              {tab === 'friends' ? (
                <>
                  <div className="panel-head">
                    <h2>Streaks</h2>
                    {!session && <button className="primary" onClick={fridge.start}>Start my own fridge</button>}
                  </div>
                  {!session && <p>Start your fridge to compete with friends on who goes longest without wasting food.</p>}
                  <Leaderboard key={session?.user.id ?? 'guest'} signedIn={Boolean(session)} version={items.map((i) => i.id).join()} />
                </>
              ) : (
              <>
              <div className="panel-head">
                <h2>{session ? 'Your fridge' : 'Sample fridge'}</h2>
                {!session && <button className="primary" onClick={fridge.start}>Start my own fridge</button>}
              </div>

              {session && <FridgeScan key={session.user.id} catalog={catalog} empty={sorted.length === 0} onAdd={fridge.addMany} onRemove={fridge.remove} />}

              {session && <AddFood catalog={catalog} onAdd={(item) => fridge.add([item])} />}

              {sorted.length === 0 && (
                <div className="empty">
                  <p>Nothing in here yet.</p>
                  <button onClick={fillSample}>Fill it with sample food</button>
                </div>
              )}

              <ItemList items={sorted} onResolve={fridge.resolve} />
              <p className="note">Dates are rough estimates. Check smell and packaging before you eat.</p>
              </>
              )}
              <Account fridge={fridge} />
            </>
          )}
        </section>
      </div>
    </main>
    </>
  )
}
