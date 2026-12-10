import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { supabase } from './supabase'

type Row = { nickname: string; code: string; is_me: boolean; streak: number | null; added_days_ago: number | null; sample?: boolean }

// Made-up people so a new board is not empty. Shown with a "sample" tag, never stored.
const SAMPLES: Row[] = ([['Maya', 12, 0], ['Jordan', 8, 1], ['Priya', 5, 0], ['Sam', 2, 3]] as const).map(
  ([nickname, streak, added_days_ago]) => ({ nickname, code: `sample-${nickname}`, is_me: false, streak, added_days_ago, sample: true }),
)

function added(days: number | null) {
  if (days === null) return 'nothing added yet'
  if (days <= 0) return 'added something today'
  return days === 1 ? 'added something yesterday' : `added something ${days} days ago`
}

/** `version` changes when your own food changes. */
export default function Leaderboard({ signedIn, version }: { signedIn: boolean; version: string }) {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [nickname, setNickname] = useState('')
  const [friend, setFriend] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const me = rows?.find((r) => r.is_me)

  const load = useCallback(async () => {
    if (!supabase || !signedIn) return
    const { data, error } = await supabase.rpc('leaderboard', { p_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone })
    if (error) setError(error.code === 'PGRST202' ? 'The leaderboard is not switched on yet.' : error.message)
    else setRows(data as Row[])
  }, [signedIn])

  // Friends' food is private, so there is nothing to subscribe to: check again every 20 seconds.
  useEffect(() => {
    load()
    const timer = setInterval(load, 20_000)
    return () => clearInterval(timer)
  }, [load, version])

  async function call(name: string, args: Record<string, string>) {
    const { error } = await supabase!.rpc(name, args)
    setError(error?.message ?? '')
    await load()
    return !error
  }

  async function join(e: FormEvent) {
    e.preventDefault()
    await call('set_nickname', { p_nickname: nickname })
  }

  async function add(e: FormEvent) {
    e.preventDefault()
    if (await call('add_friend', { p_code: friend })) setFriend('')
  }

  async function copy(code: string) {
    await navigator.clipboard?.writeText(code).then(() => setCopied(true), () => {})
  }

  return (
    <div className="board">
      {error && <p className="error" role="alert">{error}</p>}

      {signedIn && rows && !me && (
        <form className="inline" onSubmit={join}>
          <label>Pick a nickname your friends will see
            <input value={nickname} onChange={(e) => setNickname(e.target.value)} minLength={2} maxLength={20} required autoComplete="nickname" />
          </label>
          <button className="primary">Join</button>
        </form>
      )}

      {me && (
        <>
          <button className="code" onClick={() => copy(me.code)}>
            <small>Your friend code</small>
            <b>{me.code}</b>
            <small>{copied ? 'Copied!' : 'Tap to copy'}</small>
          </button>
          <form className="inline" onSubmit={add}>
            <label>Add a friend by their code
              <input value={friend} onChange={(e) => setFriend(e.target.value)} placeholder="A1B2C3" maxLength={6} required autoCapitalize="characters" autoCorrect="off" spellCheck={false} />
            </label>
            <button className="primary">Add</button>
          </form>

          <p className="note">Your streak counts days since you last threw food out or let it pass its date. Friends never see what is in your fridge.</p>
        </>
      )}

      <ol>
        {[...(rows ?? []), ...SAMPLES]
          .sort((x, y) => (y.streak ?? -1) - (x.streak ?? -1))
          .map((row, n) => (
            <li key={row.code} className={row.is_me ? 'me' : ''} style={{ animationDelay: `${n * 60}ms` }}>
              <span className="rank">{n + 1}</span>
              <span className="what">
                <strong>{row.nickname}{row.is_me && ' (you)'}{row.sample && <em className="tag">sample</em>}</strong>
                <small>{added(row.added_days_ago)}</small>
              </span>
              <span className="streak">
                <b>{row.streak ?? '–'}</b>
                <small>{row.streak === null ? 'no food yet' : `day${row.streak === 1 ? '' : 's'}${row.streak > 0 ? ' 🔥' : ''}`}</small>
              </span>
              {!row.is_me && !row.sample ? (
                <button className="link" aria-label={`Remove ${row.nickname}`} onClick={() => call('remove_friend', { p_code: row.code })}>✕</button>
              ) : <span className="spacer" />}
            </li>
          ))}
      </ol>
    </div>
  )
}
