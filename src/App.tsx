import { useState, type FormEvent } from 'react'
import Fridge from './Fridge'
import AddFood from './AddFood'
import { useFridge } from './useFridge'
import ItemList from './ItemList'
import { Decor, Ticker } from './Decor'
import { daysLabel, daysLeft } from './dates'
import { sampleItems } from './sample'

export default function App() {
  const fridge = useFridge()
  const { session, items, catalog, error } = fridge
  const [open, setOpen] = useState(false)

  const sorted = [...items].sort((a, b) => a.expires_on.localeCompare(b.expires_on))
  const urgent = items.filter((i) => daysLeft(i.expires_on) <= 2).length

  // Starter food for a brand new fridge, linked to the catalog by name.
  const fillSample = () => fridge.add(sampleItems().map(({ id, expires_on, ...item }) => ({
    ...item, food_id: catalog.find((f) => f.name === item.name)?.id ?? null,
  })))

  return (
    <>
    <Ticker items={sorted} />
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
          <svg className="ribbon" viewBox="0 0 400 260" aria-hidden="true">
            <path d="M30 240C30 90 130 30 210 50s50 130 100 150 60-10 70-10" pathLength={1} />
          </svg>
          <Fridge open={open} onToggle={() => setOpen(!open)} items={sorted} />
        </div>

        <section className="panel">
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
              <div className="panel-head">
                <h2>{session ? 'Your fridge' : 'Sample fridge'}</h2>
                {!session && <button className="primary" onClick={fridge.start}>Start my own fridge</button>}
              </div>

              {session && <AddFood catalog={catalog} onAdd={(item) => fridge.add([item])} />}

              {sorted.length === 0 && (
                <div className="empty">
                  <p>Nothing in here yet.</p>
                  <button onClick={fillSample}>Fill it with sample food</button>
                </div>
              )}

              <ItemList items={sorted} onResolve={fridge.resolve} />
              <p className="note">Dates are rough estimates. Check smell and packaging before you eat.</p>
              <Account fridge={fridge} />
            </>
          )}
        </section>
      </div>
    </main>
    </>
  )
}

function Account({ fridge }: { fridge: ReturnType<typeof useFridge> }) {
  const { session } = fridge
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const guest = !session || session.user.is_anonymous

  async function submit(e: FormEvent) {
    e.preventDefault()
    setSent(await fridge.emailLink(email))
  }

  if (!guest) {
    return <p className="account">Signed in as {session.user.email} · <button className="link" onClick={fridge.signOut}>Sign out</button></p>
  }
  if (sent) return <p className="account">Check your email for the link.</p>
  return (
    <form className="account" onSubmit={submit}>
      <label>{session ? 'Keep this fridge on any device' : 'Already have a fridge?'}
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
      </label>
      <button>Email me a link</button>
    </form>
  )
}
