import { useState, type FormEvent } from 'react'
import type { useFridge } from './useFridge'

export default function Account({ fridge }: { fridge: ReturnType<typeof useFridge> }) {
  const { session } = fridge
  const guest = session?.user.is_anonymous
  const [logIn, setLogIn] = useState(false)
  const [nickname, setNickname] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const saving = Boolean(guest) && !logIn

  if (session && !guest) {
    return (
      <p className="account">
        Saved as <strong>{session.user.user_metadata.nickname ?? 'you'}</strong>
        <button className="link" onClick={fridge.signOut}>Sign out</button>
      </p>
    )
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    const ok = saving ? await fridge.saveAs(nickname, password) : await fridge.logIn(nickname, password)
    if (ok) setPassword('')
    setBusy(false)
  }

  return (
    <form className="account" onSubmit={submit}>
      <strong>{saving ? 'Save this fridge' : 'Already saved a fridge?'}</strong>
      <label>Nickname
        <input value={nickname} onChange={(e) => setNickname(e.target.value)} minLength={2} maxLength={20}
          pattern="[A-Za-z0-9_\-]+" title="Letters, numbers, - and _ only" required
          autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
      </label>
      <label>Password
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required
          autoComplete={saving ? 'new-password' : 'current-password'} />
      </label>
      <button disabled={busy}>{saving ? 'Save' : 'Log in'}</button>
      {saving && <small>No email needed, so a forgotten password can't be reset.</small>}
      {guest && (
        <button type="button" className="link" onClick={() => setLogIn(!logIn)}>
          {saving ? 'Log in to a saved fridge instead' : 'Back to saving this fridge'}
        </button>
      )}
    </form>
  )
}
