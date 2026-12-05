import { ACTS } from '../data/enemies.js'
import { describeMove, moveIcons, ICONS } from '../lib/intents.js'
import IntentGlyph from './IntentGlyph.jsx'
import MoveGraph from './MoveGraph.jsx'

const hpRange = ([lo, hi]) => (lo === hi ? `${lo}` : `${lo}–${hi}`)

export default function Reveal({ round, won, guessCount, asc, onNext }) {
  const e = round.enemy
  return (
    <section className={`panel reveal ${won ? 'won' : 'lost'}`}>
      <div className="reveal-head">
        <img className="reveal-img" src={e.image} alt={e.name} onError={(ev) => (ev.currentTarget.style.display = 'none')} />
        <div>
          <p className="reveal-result">{won ? `Got it in ${guessCount} ${guessCount === 1 ? 'guess' : 'guesses'}!` : 'Out of guesses. It was…'}</p>
          <h2>{e.name}</h2>
          <p className="muted">
            {e.type} · {e.acts.map((a) => `${ACTS[a].name} (Act ${ACTS[a].act})`).join(', ')} · HP {hpRange(asc >= 8 ? e.ahp : e.hp)}
            {e.starts ? ` · Starts with ${e.starts}` : ''}
          </p>
          <div className="reveal-actions">
            <button className="btn primary" onClick={onNext} autoFocus>
              Next encounter ⏎
            </button>
            <a className="btn" href={e.wiki} target="_blank" rel="noreferrer">
              Wiki page ↗
            </a>
          </div>
        </div>
      </div>

      <div className="reveal-body">
        <div>
          <h3>Moves</h3>
          <ul className="move-list">
            {Object.entries(e.moves).map(([name, move]) => (
              <li key={name}>
                <span className="move-icons">
                  {moveIcons(move).map((c, i) => (
                    <IntentGlyph key={i} code={c} kind={ICONS[c].kind} size={28} />
                  ))}
                </span>
                <span>
                  <strong>{name}</strong> <span className="muted">{describeMove(move, asc)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Intent graph</h3>
          <MoveGraph enemy={e} />
        </div>
      </div>
    </section>
  )
}
