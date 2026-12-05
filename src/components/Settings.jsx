import { ACTS } from '../data/enemies.js'
import { enemyPool } from '../lib/game.js'

const ASC_NOTES = {
  8: 'A8: enemies have more HP and some block more.',
  9: 'A9: enemies hit harder.',
}

export default function Settings({ value, onChange, onApply, dirty, mode = 'guess' }) {
  const set = (patch) => onChange({ ...value, ...patch })
  const toggle = (key, id) => set({ [key]: { ...value[key], [id]: !value[key][id] } })
  const poolSize = enemyPool(value).length

  return (
    <aside className="panel settings">
      <h2>Run settings</h2>

      <fieldset>
        <legend>Acts</legend>
        {Object.values(ACTS).map((a) => (
          <label key={a.id} className="check">
            <input type="checkbox" checked={value.acts[a.id]} onChange={() => toggle('acts', a.id)} />
            <span>
              {a.name} <span className="muted">(Act {a.act})</span>
            </span>
          </label>
        ))}
      </fieldset>

      <fieldset>
        <legend>Enemy types</legend>
        {['Normal', 'Elite', 'Boss'].map((t) => (
          <label key={t} className="check">
            <input type="checkbox" checked={value.types[t]} onChange={() => toggle('types', t)} />
            <span>{t}</span>
          </label>
        ))}
      </fieldset>

      <fieldset>
        <legend>
          Ascension <strong className="asc-value">{value.asc}</strong>
        </legend>
        <input type="range" min="0" max="10" value={value.asc} onChange={(e) => set({ asc: Number(e.target.value) })} />
        <p className="muted small">
          {value.asc >= 9 ? `${ASC_NOTES[8]} ${ASC_NOTES[9]}` : value.asc >= 8 ? ASC_NOTES[8] : 'Below A8, enemies use base numbers.'}
        </p>
      </fieldset>


{mode === 'predict' ? (
<>
      <fieldset>
        <legend>Difficulty</legend>
        {[
          ['easy', 'Easy', 'Name the move it uses next.'],
          ['medium', 'Medium', 'Name the intent types (attack, block, buff...). Same-type attacks are told apart by Low / High damage.'],
          ['hard', 'Hard', 'Intent types, the exact damage, and which buffs or debuffs.'],
        ].map(([id, name, text]) => (
          <label key={id} className="check">
            <input type="radio" name="predict-level" checked={(value.predictLevel || 'easy') === id} onChange={() => set({ predictLevel: id })} />
            <span>
              {name}
              <span className="muted small block">{text}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Practice</legend>
        <label className="check">
          <input type="checkbox" checked={value.showGraph} onChange={() => set({ showGraph: !value.showGraph })} />
          <span>
            Show the intent graph while predicting
            <span className="muted small block">Training wheels: see the whole pattern while you play.</span>
          </span>
        </label>
        <label className="check">
          <input type="checkbox" checked={value.phases !== false} onChange={() => set({ phases: value.phases === false })} />
          <span>
            Include phase fights
            <span className="muted small block">Extra fights for states a normal fight never reaches: after a death, a summon, a stun or an HP threshold.</span>
          </span>
        </label>
      </fieldset>

</>
) : (
<>
      <fieldset>
        <legend>Difficulty</legend>
        <label className="row">
          <span>Turns shown at start</span>
          <select value={value.startTurns} onChange={(e) => set({ startTurns: Number(e.target.value) })}>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label className="row">
          <span>Guesses per enemy</span>
          <select value={value.maxGuesses} onChange={(e) => set({ maxGuesses: Number(e.target.value) })}>
            {[3, 4, 5, 6, 8, 10].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={value.showHp} onChange={() => set({ showHp: !value.showHp })} />
          <span>Show enemy HP</span>
        </label>
        <label className="check">
          <input type="checkbox" checked={value.hideNumbers} onChange={() => set({ hideNumbers: !value.hideNumbers })} />
          <span>Hide damage numbers (icons only)</span>
        </label>
      </fieldset>

</>
)}
      <p className="muted small">{poolSize} enemies match these settings.</p>
      <button className="btn primary wide" disabled={!dirty || poolSize === 0} onClick={onApply}>
        {dirty ? 'Start new run with these settings' : 'Settings in use'}
      </button>
    </aside>
  )
}
