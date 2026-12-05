import { ICONS } from '../lib/intents.js'
import IntentGlyph from './IntentGlyph.jsx'

/** One turn of an enemy's intent, as shown above its head in game. */
export default function Intent({ intent, hideNumbers, showMoveName }) {
  if (intent.gone) {
    return (
      <div className="intent gone" title="The enemy has left the fight">
        <span className="intent-gone">—</span>
        <span className="intent-num">gone</span>
      </div>
    )
  }
  return (
    <div className="intent" title={intent.kinds.join(' + ')}>
      <div className="intent-icons">
        {intent.icons.map((code, i) => (
          <IntentGlyph key={i} code={code} kind={ICONS[code].kind} />
        ))}
      </div>
      <span className="intent-num">
        {intent.dmg != null && !hideNumbers ? (intent.hits > 1 ? `${intent.dmg}×${intent.hits}` : intent.dmg) : ' '}
      </span>
      {showMoveName && <span className="intent-move">{intent.move}</span>}
    </div>
  )
}
