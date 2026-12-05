import { ACTS } from '../data/enemies.js'

const ARROW = { higher: '▲', lower: '▼' }

function Cell({ state, children, title }) {
  const cls = state === 'higher' || state === 'lower' ? 'miss' : state
  return (
    <td className={`cell ${cls}`} title={title}>
      <div className="cell-inner">
        {children}
        {ARROW[state] && <span className="arrow">{ARROW[state]}</span>}
      </div>
    </td>
  )
}

const hpText = ([lo, hi]) => (lo === hi ? `${lo}` : `${lo}–${hi}`)

export default function GuessTable({ guesses }) {
  if (!guesses.length) return null
  return (
    <>
    <p className="swipe-hint muted small">Swipe the table sideways to see every column →</p>
    <div className="table-wrap">
      <table className="guess-table">
        <thead>
          <tr>
            <th>Enemy</th>
            <th>Act</th>
            <th>Type</th>
            <th title="Base HP range. Arrows point toward the answer.">HP</th>
            <th title="Number of different moves">Moves</th>
            <th title="Kinds of intent the enemy can show">Intents</th>
            <th title="Fixed: no randomness after the first move">Pattern</th>
            <th title="Strongest single move's total base damage">Top hit</th>
          </tr>
        </thead>
        <tbody>
          {[...guesses].reverse().map(({ enemy, fb }) => (
            <tr key={enemy.id} className={fb.correct ? 'correct-row' : ''}>
              <td className={`cell name ${fb.correct ? 'match' : ''}`}>
                <div className="cell-inner name-inner">
                  <img src={enemy.image} alt="" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} />
                  <span>{enemy.name}</span>
                </div>
              </td>
              <Cell state={fb.act} title="Green: same act. Yellow: same act number or a shared act.">
                {fb.attrs.acts.map((a) => ACTS[a].name).join(', ')}
              </Cell>
              <Cell state={fb.type}>{fb.attrs.type}</Cell>
              <Cell state={fb.hp}>{hpText(fb.attrs.hp)}</Cell>
              <Cell state={fb.moveCount}>{fb.attrs.moveCount}</Cell>
              <Cell state={fb.kinds} title="Green: same set. Yellow: some in common.">
                <span className="kinds">{fb.attrs.kinds.join(', ')}</span>
              </Cell>
              <Cell state={fb.fixed}>{fb.attrs.fixed ? 'Fixed' : 'Random'}</Cell>
              <Cell state={fb.topHit}>{fb.attrs.topHit || '—'}</Cell>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  )
}
