import { useEffect, useMemo, useState } from 'react'
import { createPredictRound, encounterPool, gradeAnswer, wantedKeys, sceneFor } from '../lib/game.js'
import { CHIPS, tierChoices, allEffects } from '../lib/answers.js'
import { ENEMIES } from '../data/enemies.js'
import Scene from './Scene.jsx'
import { HEROES } from './SceneArt.jsx'
import { randomSeed } from '../lib/rng.js'
import { ACTS } from '../data/enemies.js'
import { describeMove, moveIcons, ICONS } from '../lib/intents.js'
import { load, save } from '../lib/storage.js'
import IntentGlyph from './IntentGlyph.jsx'
import MoveGraph from './MoveGraph.jsx'
import Settings from './Settings.jsx'

const EMPTY = { random: false, picks: [], entries: [{}] }
const EFFECTS = allEffects(ENEMIES)
const poolFor = (base, focus, mastered, review) => (focus ? base.filter((x) => x.id === focus) : review ? base : base.filter((x) => !mastered.has(x.id)))
const newRound = (settings, pool) => (pool.length ? createPredictRound(randomSeed(), settings, pool) : null)
const hasInput = (level, a) => (level === 'easy' ? a.picks.length > 0 : a.entries.some((e) => e.chips?.length))

export default function Predict({ initialSettings }) {
  const [settings, setSettings] = useState(initialSettings)
  const [draft, setDraft] = useState(initialSettings)
  const [focus, setFocus] = useState('')
  // Mastered fights are kept per difficulty: { easy: [ids], medium: [ids], hard: [ids] }.
  const [masteredBy, setMasteredBy] = useState(() => {
    const raw = load('predict-mastered', {})
    const old = Array.isArray(raw) ? raw : null // older saves kept one list; it counts for Easy
    return { easy: old || raw.easy || [], medium: raw.medium || [], hard: raw.hard || [] }
  })
  const [review, setReview] = useState(false) // keep playing fights already marked mastered
  const level = settings.predictLevel || 'easy'
  const mastered = useMemo(() => new Set(masteredBy[level]), [masteredBy, level])
  const basePool = useMemo(() => encounterPool(settings), [settings])
  const pool = poolFor(basePool, focus, mastered, review)
  const [round, setRound] = useState(() => newRound(settings, pool))
  const [answers, setAnswers] = useState([])
  const [checked, setChecked] = useState(false)
  const [stats, setStats] = useState(() => {
    const s = load('predict-stats', {})
    return { streak: s.streak || 0, best: s.best || 0, won: s.won || 0, played: s.played || 0 }
  })
  const [showSettings, setShowSettings] = useState(false)

  useEffect(() => save('predict-stats', stats), [stats])
  useEffect(() => save('predict-mastered', masteredBy), [masteredBy])

  const asc = settings.asc
  const foes = round ? round.foes : []
  const many = foes.length > 1
  const answerOf = (i) => answers[i] || EMPTY
  const results = foes.map((f, i) => gradeAnswer(f, answers[i], level, asc))
  const won = results.every(Boolean)
  const ready = foes.length > 0 && foes.every((_, i) => hasInput(level, answerOf(i)))

  const nextRound = (s = settings, p = pool) => {
    setRound(newRound(s, p))
    setAnswers([])
    setChecked(false)
  }
  const check = () => {
    if (checked || !ready) return
    setChecked(true)
    setStats((s) => {
      const streak = won ? s.streak + 1 : 0
      return { streak, best: Math.max(s.best, streak), won: s.won + (won ? 1 : 0), played: s.played + 1 }
    })
  }
  const setAnswer = (i, fn) => {
    if (checked) return
    setAnswers((a) => {
      const copy = [...a]
      copy[i] = fn(a[i] || EMPTY)
      return copy
    })
  }
  const toggleRandom = (i) =>
    setAnswer(i, (a) => ({ ...a, random: !a.random, picks: a.random ? a.picks.slice(0, 1) : a.picks, entries: a.random ? a.entries.slice(0, 1) : a.entries }))
  const setEntries = (i, fn) => setAnswer(i, (a) => ({ ...a, entries: fn(a.entries) }))
  const pickMove = (i, m) =>
    setAnswer(i, (a) => (a.random ? { ...a, picks: a.picks.includes(m) ? a.picks.filter((x) => x !== m) : [...a.picks, m] } : { ...a, picks: [m] }))

  // Enter checks the answer, then moves on. On Easy with one enemy, number keys pick moves and R flags a random turn.
  useEffect(() => {
    const onKey = (ev) => {
      if (!round || ['INPUT', 'SELECT', 'TEXTAREA'].includes(ev.target.tagName)) return
      if (ev.key === 'Enter' && ev.target.tagName !== 'BUTTON') {
        if (checked) nextRound()
        else check()
        return
      }
      if (checked || foes.length !== 1 || level !== 'easy') return
      const opts = foes[0].options
      const n = Number(ev.key)
      if (n >= 1 && n <= opts.length) pickMove(0, opts[n - 1])
      else if (ev.key.toLowerCase() === 'r') toggleRandom(0)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const setMastered = (ids) => setMasteredBy((m) => ({ ...m, [level]: [...ids] }))
  const toggleMastered = (id) => setMastered(mastered.has(id) ? [...mastered].filter((x) => x !== id) : [...mastered, id])
  const masteredHere = basePool.filter((x) => mastered.has(x.id)).length

  const setLevel = (lv) => {
    const s = { ...settings, predictLevel: lv }
    setSettings(s)
    setDraft(s)
    save('endless-settings', s)
    const p = poolFor(basePool, focus, new Set(masteredBy[lv]), review)
    if (!round || checked || !p.some((x) => x.id === round.encounter.id)) nextRound(s, p)
    else {
      setAnswers([])
      setChecked(false)
    }
  }
  const applySettings = () => {
    setSettings(draft)
    save('endless-settings', draft)
    setFocus('')
    nextRound(draft, poolFor(encounterPool(draft), '', mastered, review))
    setShowSettings(false)
  }
  const chooseFocus = (id) => {
    setFocus(id)
    nextRound(settings, poolFor(basePool, id, mastered, review))
  }
  const resetHere = () => {
    const n = new Set([...mastered].filter((id) => !basePool.some((x) => x.id === id)))
    setMastered(n)
    nextRound(settings, poolFor(basePool, '', n, review))
  }
  const keepGoing = () => {
    setReview(true)
    nextRound(settings, poolFor(basePool, '', mastered, true))
  }

  const bar = (
    <div className="endless-bar">
      <div className="stats">
        <span title="Fights in a row read correctly">
          Streak <strong>{stats.streak}</strong>
        </span>
        <span>
          Best <strong>{stats.best}</strong>
        </span>
        <span>
          Won <strong>{stats.won}</strong>/{stats.played}
        </span>
        <span title="Fights you marked as mastered on this difficulty, out of those your settings allow">
          Mastered ({level}) <strong>{masteredHere}</strong>/{basePool.length}
        </span>
      </div>
      <div className="run-tags">
        <div className="level-switch" role="radiogroup" aria-label="Difficulty">
          {['easy', 'medium', 'hard'].map((lv) => (
            <button key={lv} role="radio" aria-checked={level === lv} className={level === lv ? 'on' : ''} onClick={() => setLevel(lv)}>
              {lv[0].toUpperCase() + lv.slice(1)}
            </button>
          ))}
        </div>
        <select className="focus-select" value={focus} onChange={(ev) => chooseFocus(ev.target.value)} aria-label="Practice one fight">
          <option value="">{review ? 'Random fights (incl. mastered)' : 'Random fights'}</option>
          {Object.keys(ACTS).map((a) => (
            <optgroup key={a} label={ACTS[a].name}>
              {basePool
                .filter((x) => x.act === a)
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {mastered.has(x.id) ? '✓ ' : ''}Drill: {x.name}
                    {x.kind === 'Elite' || x.kind === 'Boss' ? ` (${x.kind})` : ''}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        <span className="tag">A{settings.asc}</span>
        <button className="btn small" onClick={() => setShowSettings((v) => !v)}>
          {showSettings ? 'Hide settings' : 'Settings'}
        </button>
      </div>
    </div>
  )
  const settingsPanel = showSettings && (
    <Settings mode="predict" value={draft} onChange={setDraft} onApply={applySettings} dirty={JSON.stringify(draft) !== JSON.stringify(settings)} />
  )

  if (!round) {
    return (
      <div className="endless">
        {bar}
        <div className={`endless-layout ${showSettings ? 'with-settings' : ''}`}>
          {settingsPanel}
          <main className="board">
            <section className="panel all-mastered">
              <h2>{basePool.length ? `Every fight mastered on ${level[0].toUpperCase() + level.slice(1)}!` : 'No fights match these settings'}</h2>
              {basePool.length ? (
                <>
                  <p className="muted">
                    You've marked all {basePool.length} fights that match your settings as mastered on this difficulty. Try a harder level, keep practising these,
                    start over, or change the acts and fight types in Settings.
                  </p>
                  <div className="reveal-actions centered">
                    <button className="btn primary" onClick={keepGoing}>
                      Keep playing mastered fights
                    </button>
                    <button className="btn" onClick={resetHere}>
                      Reset mastery for these fights
                    </button>
                  </div>
                </>
              ) : (
                <p className="muted">Turn on at least one act and fight type in Settings.</p>
              )}
            </section>
          </main>
        </div>
      </div>
    )
  }

  const { encounter } = round
  // Phase fights start later in the fight, so their turn numbers are shifted.
  const turn = round.turn + (round.turnOffset || 0)
  const scene = sceneFor(round, settings)
  const hero = HEROES[scene.heroIndex]
  const shownTurn = checked ? turn + 1 : turn

  // One chart per enemy and opener: copies that open differently get their own chart.
  const chartKey = (e) => `${e.id}:${[].concat(e.start || []).join('/')}`
  const byChart = new Map()
  foes.forEach((f, i) => {
    const k = chartKey(f.enemy)
    if (!byChart.has(k)) byChart.set(k, { enemy: f.enemy, tags: [] })
    byChart.get(k).tags.push(i + 1)
  })
  const charts = [...byChart.values()]

  return (
    <div className="endless">
      {bar}
      <div className={`endless-layout ${showSettings ? 'with-settings' : ''}`}>
        {settingsPanel}

        <main className="board">
          <section className="panel encounter">
            <Scene
              key={round.seed}
              hero={hero}
              turn={shownTurn}
              foes={foes.map((f, i) => ({
                enemy: f.enemy,
                hp: f.hp,
                maxHp: f.maxHp,
                intent: checked ? f.next.intent : f.current,
                mark: checked ? (results[i] ? 'right' : 'wrong') : null,
                tag: many ? i + 1 : null,
              }))}
              label={foes.length === 1 ? foes[0].enemy.state || (foes[0].enemy.starts ? `Starts with ${foes[0].enemy.starts}` : null) : null}
            />
            <div className="scene-caption">
              <div>
                <h2>{encounter.name}</h2>
                <p className="muted">
                  {encounter.kind === 'Easy' ? 'Early fight' : encounter.kind} · {ACTS[encounter.act].name}
                </p>
              </div>
              <p className="prompt">
                {checked ? (
                  won ? (
                    <strong className="win-text">You read the fight!</strong>
                  ) : (
                    <strong className="lose-text">Not quite.</strong>
                  )
                ) : (
                  <>
                    Turn {turn}. What {many ? 'does each enemy' : 'does it'} do on <strong>turn {turn + 1}</strong>?
                  </>
                )}
              </p>
            </div>

            <div className={`answers ${many ? 'many' : ''}`}>
              {foes.map((f, i) => (
                <AnswerCard
                  key={i}
                  foe={f}
                  tag={many ? i + 1 : null}
                  answer={answerOf(i)}
                  checked={checked}
                  right={results[i]}
                  asc={asc}
                  level={level}
                  numbered={!many && level === 'easy'}
                  onRandom={() => toggleRandom(i)}
                  onPick={(m) => pickMove(i, m)}
                  onEntries={(fn) => setEntries(i, fn)}
                />
              ))}
            </div>

            <div className="reveal-actions">
              {!checked ? (
                <button className="btn primary" onClick={check} disabled={!ready}>
                  Check ⏎
                </button>
              ) : (
                <button className="btn primary" onClick={() => nextRound()} autoFocus>
                  {focus ? 'Drill again' : 'Next fight'} ⏎
                </button>
              )}
              <button className={`btn ${mastered.has(encounter.id) ? 'mastered-on' : ''}`} onClick={() => toggleMastered(encounter.id)} title="Mastered fights stop coming up at random">
                {mastered.has(encounter.id) ? '✓ Mastered (undo)' : 'Mark fight as mastered'}
              </button>
            </div>
          </section>

          {(checked || settings.showGraph) && (
            <section className="panel">
              <h3>Intent graph{charts.length > 1 ? 's' : ''}</h3>
              {charts.map(({ enemy: e, tags }) => (
                <div key={`${e.id}:${e.start || ''}`} className="graph-block">
                  {charts.length > 1 && (
                    <h4>
                      {many && tags.map((t) => <span key={t} className="foe-tag">{t}</span>)}
                      {e.name}
                      {e.start && <span className="muted small"> · opens with {e.start.join(' or ')}</span>}{' '}
                      <a className="muted small" href={e.wiki} target="_blank" rel="noreferrer">
                        wiki ↗
                      </a>
                    </h4>
                  )}
                  <MoveGraph enemy={e} />
                </div>
              ))}
            </section>
          )}
        </main>
      </div>
    </div>
  )
}

const chipLabel = (id) => CHIPS.find((c) => c.id === id)?.label || id

/** Readable text for an answer key from answers.js. */
function describeKey(level, key) {
  if (level === 'easy') return key
  if (level === 'medium') {
    const [chips, tier] = key.split('@')
    return chips.split('+').map(chipLabel).join(' + ') + (tier ? ` (${tier} damage)` : '')
  }
  const [chips, dmg, fx] = key.split('|')
  const parts = [chips.split('+').map(chipLabel).join(' + ')]
  if (dmg !== '-') {
    const [d, h] = dmg.split('x')
    parts.push(`${d}${h !== '1' ? `×${h}` : ''} damage`)
  }
  if (fx) parts.push(fx.split(',').join(', '))
  return parts.join(' · ')
}

function AnswerCard({ foe, tag, answer, checked, right, asc, level, numbered, onRandom, onPick, onEntries }) {
  const e = foe.enemy
  const want = foe.next.possible
  const keys = wantedKeys(foe, level, asc)
  const isRandom = keys.length > 1
  return (
    <div className={`answer-card ${checked ? (right ? 'right' : 'wrong') : ''}`}>
      <div className="answer-head">
        <strong>
          {tag && <span className="foe-tag">{tag}</span>}
          {e.name}
        </strong>
        {/* After Check the scene moves on a turn, so the label follows it. */}
        <span className="muted small">
          {checked && foe.next.intent?.move ? `was: ${foe.current.move} → now: ${foe.next.intent.move}` : `now: ${foe.current.move}`}
        </span>
        <button
          className={`random-toggle ${answer.random ? 'on' : ''} ${checked && isRandom ? 'should' : ''}`}
          onClick={onRandom}
          disabled={checked}
          aria-pressed={answer.random}
          title="The next turn is random: give every option it could be"
        >
          🎲 Random{numbered ? ' (R)' : ''}
        </button>
      </div>
      {answer.random && !checked && <p className="muted small hint">{level === 'easy' ? 'Pick every move it could use next.' : 'Add one answer for each thing it could do next.'}</p>}

      {level === 'easy' ? (
        <div className="choices">
          {foe.options.map((m, j) => {
            const picked = answer.picks.includes(m)
            const can = want.includes(m)
            const cls = checked ? `${can ? 'can' : ''} ${picked ? (can ? 'hit' : 'miss') : can ? 'missed' : ''}` : picked ? 'picked' : ''
            return (
              <button key={m} className={`choice ${cls}`} onClick={() => onPick(m)} disabled={checked}>
                {numbered && <span className="choice-key">{j + 1}</span>}
                <span className="move-icons">
                  {moveIcons(e.moves[m]).map((c, k) => (
                    <IntentGlyph key={k} code={c} kind={ICONS[c].kind} size={30} />
                  ))}
                </span>
                <span className="choice-text">
                  <strong>{m}</strong>
                  <span className="muted small">{describeMove(e.moves[m], asc)}</span>
                </span>
                {checked && foe.next.move === m && <span className="used-tag">used</span>}
              </button>
            )
          })}
        </div>
      ) : (
        <div className="entries">
          {answer.entries.map((entry, k) => (
            <EntryEditor
              key={k}
              level={level}
              enemy={e}
              asc={asc}
              entry={entry}
              disabled={checked}
              onChange={(next) => onEntries((list) => list.map((x, j) => (j === k ? next : x)))}
              onRemove={answer.random && answer.entries.length > 1 ? () => onEntries((list) => list.filter((_, j) => j !== k)) : null}
            />
          ))}
          {answer.random && !checked && (
            <button className="btn small" onClick={() => onEntries((list) => [...list, {}])}>
              + Add another option
            </button>
          )}
        </div>
      )}

      {checked && (
        <div className="small answer-note">
          {level !== 'easy' && (
            <p>
              Answer{isRandom ? 's' : ''}: {keys.map((k) => describeKey(level, k)).join('  /  ')}
            </p>
          )}
          <p>
            {isRandom ? (
              <>Random turn: it could use {want.join(' or ')}. This time it used {foe.next.move}.</>
            ) : want.length > 1 ? (
              <>It uses {want.join(' or ')} here, which look the same at this difficulty. This time it was {foe.next.move}.</>
            ) : (
              <>Not random: it always uses {foe.next.move} next here.</>
            )}
          </p>
        </div>
      )}
    </div>
  )
}

/** One Medium/Hard answer: intent-type chips, plus a damage level (Medium) or damage and effects (Hard). */
function EntryEditor({ level, enemy, asc, entry, disabled, onChange, onRemove }) {
  const chips = entry.chips || []
  const set = (patch) => onChange({ ...entry, ...patch })
  const toggleChip = (id) => {
    let next = chips.includes(id) ? chips.filter((c) => c !== id) : [...chips, id]
    if (id === 'attack' && next.includes('attack')) next = next.filter((c) => c !== 'multi')
    if (id === 'multi' && next.includes('multi')) next = next.filter((c) => c !== 'attack')
    set({ chips: next, tier: undefined })
  }
  const ordered = CHIPS.map((c) => c.id).filter((c) => chips.includes(c))
  const attacks = chips.includes('attack') || chips.includes('multi')
  const tiers = level === 'medium' && attacks ? tierChoices(enemy, ordered, asc) : []
  const effects = entry.effects || []
  return (
    <div className="entry">
      {onRemove && !disabled && (
        <button className="entry-remove" onClick={onRemove} aria-label="Remove this option">
          ×
        </button>
      )}
      <div className="chip-row">
        {CHIPS.map((c) => (
          <button key={c.id} className={`intent-chip ${chips.includes(c.id) ? 'on' : ''}`} onClick={() => toggleChip(c.id)} disabled={disabled}>
            <IntentGlyph code={c.icon} kind={ICONS[c.icon].kind} size={22} />
            {c.label}
          </button>
        ))}
      </div>
      {tiers.length > 0 && (
        <div className="chip-row tiers">
          <span className="muted small">Damage:</span>
          {tiers.map((t) => (
            <button key={t} className={`intent-chip ${entry.tier === t ? 'on' : ''}`} onClick={() => set({ tier: entry.tier === t ? undefined : t })} disabled={disabled}>
              {t}
            </button>
          ))}
        </div>
      )}
      {level === 'hard' && (
        <div className="hard-row">
          {attacks && (
            <label className="num">
              Damage
              <input type="number" min="0" value={entry.dmg ?? ''} onChange={(ev) => set({ dmg: ev.target.value })} disabled={disabled} />
            </label>
          )}
          {chips.includes('multi') && (
            <label className="num">
              × hits
              <input type="number" min="2" value={entry.hits ?? ''} onChange={(ev) => set({ hits: ev.target.value })} disabled={disabled} />
            </label>
          )}
          <label className="num">
            Buffs / debuffs
            <select value="" onChange={(ev) => ev.target.value && set({ effects: [...effects, ev.target.value] })} disabled={disabled}>
              <option value="">add…</option>
              {EFFECTS.filter((x) => !effects.includes(x)).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          {effects.map((x) => (
            <button key={x} className="intent-chip on" onClick={() => set({ effects: effects.filter((y) => y !== x) })} disabled={disabled} title="Remove">
              {x} ×
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
