import { daysLeft, freshness } from './dates'
import type { Item } from './types'

const INK = '#2c3a4a'

/** Emojis sitting on shelves inside one compartment, soonest-to-expire first. */
function Shelves({ items, top, rows }: { items: Item[]; top: number; rows: number }) {
  const perRow = 4
  return (
    <g>
      {Array.from({ length: rows }, (_, row) => (
        <path key={row} d={`M78 ${top + 46 + row * 58}H262`} stroke="#9bbcc6" strokeWidth="5" strokeLinecap="round" />
      ))}
      {items.slice(0, rows * perRow).map((item, i) => {
        const x = 100 + (i % perRow) * 46
        const y = top + 32 + Math.floor(i / perRow) * 58
        return (
          <g key={item.id}>
            <text x={x} y={y} fontSize="28" textAnchor="middle">{item.emoji}</text>
            <circle className={`dot ${freshness(daysLeft(item.expires_on))}`} cx={x + 15} cy={y - 22} r="6" />
            <title>{item.name}</title>
          </g>
        )
      })}
    </g>
  )
}

export default function Fridge({ open, onToggle, items }: { open: boolean; onToggle: () => void; items: Item[] }) {
  const frozen = items.filter((i) => i.location === 'freezer')
  const chilled = items.filter((i) => i.location === 'fridge')

  return (
    <button className={`fridge ${open ? 'is-open' : ''}`} onClick={onToggle} aria-expanded={open}
      aria-label={open ? 'Close the fridge' : 'Open the fridge'}>
      <svg viewBox="0 0 330 520" role="img" aria-hidden="true">
        <ellipse cx="160" cy="497" rx="150" ry="12" fill="#d8cbb2" />
        {/* side panel and body */}
        <path d="M30 56Q30 30 62 24L80 20V488L38 478Q30 476 30 466Z" fill="#8fadbc" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        <rect x="62" y="20" width="218" height="468" rx="26" fill="#b9d3dc" stroke={INK} strokeWidth="4" />
        <path d="M80 484v10h22v-8M240 486v8h22v-10" fill="none" stroke={INK} strokeWidth="6" />

        {/* inside */}
        <g className="inside">
          <rect x="72" y="30" width="198" height="152" rx="16" fill="#e8f6fb" stroke={INK} strokeWidth="3" />
          <rect x="72" y="192" width="198" height="286" rx="16" fill="#fdfaf0" stroke={INK} strokeWidth="3" />
          <text x="256" y="52" fontSize="16" textAnchor="middle">❄️</text>
          <Shelves items={frozen} top={42} rows={2} />
          <Shelves items={chilled} top={212} rows={4} />
        </g>

        {/* doors, hinged on the right */}
        <g className="door door-top">
          <rect x="64" y="22" width="214" height="162" rx="24" fill="#dcf0f4" stroke={INK} strokeWidth="4" />
          <path d="M250 44q18 6 18 28v84" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".8" />
          <rect x="164" y="52" width="26" height="15" rx="3" fill="#fff" stroke={INK} strokeWidth="3" />
          <rect x="88" y="66" width="13" height="94" rx="6.5" fill="#a9c4d0" stroke={INK} strokeWidth="3.5" />
        </g>
        <g className="door door-bottom">
          <rect x="64" y="192" width="214" height="294" rx="24" fill="#dcf0f4" stroke={INK} strokeWidth="4" />
          <path d="M250 214q18 6 18 28v200" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".8" />
          <rect x="88" y="216" width="13" height="118" rx="6.5" fill="#a9c4d0" stroke={INK} strokeWidth="3.5" />
        </g>
      </svg>
      <span className="fridge-hint">{open ? 'Click to close' : 'Click to open'}</span>
    </button>
  )
}
