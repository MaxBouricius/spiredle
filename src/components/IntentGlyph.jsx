// Hand-drawn intent icons, so the game needs no external images to be playable.

const COLORS = {
  Attack: '#ff6b5a',
  Defend: '#6fa8ff',
  Buff: '#8fdc6a',
  Debuff: '#c287ff',
  Status: '#e8c26a',
  Summon: '#5fd6c8',
  Stunned: '#f0e070',
  Asleep: '#9fb0d0',
  Heal: '#ff8fb1',
  Escape: '#d9d9d9',
  'Death Blow': '#ff3b3b',
}

function Sword({ tier }) {
  // Bigger attacks get bigger, redder blades, like the in-game tiers.
  const s = 0.85 + tier * 0.06
  return (
    <g transform={`translate(20 20) scale(${s}) rotate(45) translate(-20 -20)`}>
      <path d="M20 3 L24 8 L24 26 L16 26 L16 8 Z" fill="#e9edf2" stroke="#2a1d1d" strokeWidth="1.5" />
      <path d="M20 5 L20 25" stroke="#9aa4ad" strokeWidth="1.2" />
      <rect x="11" y="26" width="18" height="4" rx="1.5" fill="#c9952f" stroke="#2a1d1d" strokeWidth="1.5" />
      <rect x="18" y="30" width="4" height="7" fill="#7a4b22" stroke="#2a1d1d" strokeWidth="1.5" />
    </g>
  )
}

const SHAPES = {
  Defend: (
    <path d="M20 5 L32 9 L31 21 C30 28 25 33 20 35 C15 33 10 28 9 21 L8 9 Z" fill="#6fa8ff" stroke="#14213a" strokeWidth="2" />
  ),
  Buff: (
    <g fill="#8fdc6a" stroke="#14301a" strokeWidth="2" strokeLinejoin="round">
      <path d="M20 5 L32 19 L25 19 L25 34 L15 34 L15 19 L8 19 Z" />
    </g>
  ),
  Debuff: (
    <g fill="#c287ff" stroke="#24123a" strokeWidth="2" strokeLinejoin="round">
      <path d="M20 35 L32 21 L25 21 L25 6 L15 6 L15 21 L8 21 Z" />
    </g>
  ),
  Status: (
    <g stroke="#3a2a10" strokeWidth="2">
      <rect x="9" y="8" width="16" height="22" rx="2" fill="#b89a5a" transform="rotate(-10 17 19)" />
      <rect x="15" y="10" width="16" height="22" rx="2" fill="#e8c26a" transform="rotate(8 23 21)" />
    </g>
  ),
  Summon: (
    <g fill="#5fd6c8" stroke="#0f2e2a" strokeWidth="2">
      <circle cx="20" cy="20" r="13" fill="none" strokeDasharray="4 3" stroke="#5fd6c8" strokeWidth="3" />
      <path d="M17 11 H23 V17 H29 V23 H23 V29 H17 V23 H11 V17 H17 Z" />
    </g>
  ),
  Stunned: (
    <g fill="#f0e070" stroke="#3a3210" strokeWidth="1.5">
      {[0, 120, 240].map((a) => (
        <path key={a} transform={`rotate(${a} 20 20)`} d="M20 6 L22 11 L27 11 L23 14 L24.5 19 L20 16 L15.5 19 L17 14 L13 11 L18 11 Z" />
      ))}
    </g>
  ),
  Asleep: (
    <g fill="none" stroke="#9fb0d0" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      <path d="M8 14 H17 L8 25 H17" />
      <path d="M21 9 H30 L21 20 H30" strokeWidth="2.4" />
    </g>
  ),
  Heal: (
    <path d="M20 33 C9 25 6 19 8 13 C10 8 17 8 20 13 C23 8 30 8 32 13 C34 19 31 25 20 33 Z" fill="#ff8fb1" stroke="#3a1420" strokeWidth="2" />
  ),
  Escape: (
    <g fill="none" stroke="#d9d9d9" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 20 H30 M23 12 L31 20 L23 28" />
      <path d="M8 12 V28" strokeWidth="2" opacity="0.6" />
    </g>
  ),
  'Death Blow': (
    <g stroke="#2a0a0a" strokeWidth="2">
      <path d="M20 6 C29 6 33 12 32 19 C31 23 29 24 28 26 L28 31 L12 31 L12 26 C11 24 9 23 8 19 C7 12 11 6 20 6 Z" fill="#ff3b3b" />
      <circle cx="15" cy="18" r="3" fill="#2a0a0a" />
      <circle cx="25" cy="18" r="3" fill="#2a0a0a" />
    </g>
  ),
}

export default function IntentGlyph({ code, kind, size = 40 }) {
  const tier = code.startsWith('A') ? Number(code.slice(1)) || 1 : 0
  const strong = code === 'DbS'
  return (
    <svg className="glyph" width={size} height={size} viewBox="0 0 40 40" role="img" aria-label={kind}>
      <title>{strong ? 'Strong debuff' : code === 'CD' ? 'Card debuff' : kind}</title>
      {kind === 'Attack' ? <Sword tier={tier} /> : SHAPES[kind]}
      {strong && <circle cx="31" cy="9" r="5" fill="#ff3b3b" stroke="#24123a" strokeWidth="1.5" />}
      {code === 'CD' && <rect x="26" y="4" width="9" height="12" rx="1.5" fill="#e8c26a" stroke="#24123a" strokeWidth="1.5" />}
    </svg>
  )
}

export { COLORS }
