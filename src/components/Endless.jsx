import { useCallback, useEffect, useMemo, useState } from 'react'
import { createRound, compare, enemyPool, turnsShown, MAX_TURNS, sceneFor } from '../lib/game.js'
import Scene from './Scene.jsx'
import { HEROES } from './SceneArt.jsx'
import { randomSeed } from '../lib/rng.js'
import { load, save } from '../lib/storage.js'
import Intent from './Intent.jsx'
import GuessInput from './GuessInput.jsx'
import GuessTable from './GuessTable.jsx'
import Reveal from './Reveal.jsx'
import Settings from './Settings.jsx'

export default function Endless({ initialSettings }) {
  const [settings, setSettings] = useState(initialSettings)
  const [draft, setDraft] = useState(initialSettings)
  const pool = useMemo(() => enemyPool(settings), [settings])
  const [round, setRound] = useState(() => createRound(randomSeed(), settings, pool))
  const [guesses, setGuesses] = useState([])
  const [stats, setStats] = useState(() => load('endless-stats', { streak: 0, best: 0, played: 0, won: 0 }))
  const [showSettings, setShowSettings] = useState(false)

  const won = guesses.some((g) => g.fb.correct)
  const wrong = guesses.filter((g) => !g.fb.correct).length
  const over = won || guesses.length >= settings.maxGuesses
  const shown = over ? MAX_TURNS : turnsShown(settings, wrong)

  useEffect(() => save('endless-stats', stats), [stats])

  const finish = useCallback((didWin) => {
    setStats((s) => {
      const streak = didWin ? s.streak + 1 : 0
      return { streak, best: Math.max(s.best, streak), played: s.played + 1, won: s.won + (didWin ? 1 : 0) }
    })
  }, [])

  const onGuess = (enemy) => {
    if (over) return
    const fb = compare(enemy, round.enemy)
    const next = [...guesses, { enemy, fb }]
    setGuesses(next)
    if (fb.correct) finish(true)
    else if (next.length >= settings.maxGuesses) finish(false)
  }

  const nextRound = useCallback(
    (s = settings, p = pool) => {
      setRound(createRound(randomSeed(), s, p))
      setGuesses([])
    },
    [settings, pool],
  )

  // Enter moves on to the next encounter once a round is over.
  useEffect(() => {
    if (!over) return
    const onKey = (e) => {
      if (e.key === 'Enter' && !['BUTTON', 'INPUT', 'A', 'SELECT'].includes(e.target.tagName)) nextRound()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [over, nextRound])

  const applySettings = () => {
    const p = enemyPool(draft)
    if (!p.length) return
    setSettings(draft)
    save('endless-settings', draft)
    setStats((s) => ({ ...s, streak: 0 }))
    nextRound(draft, p)
    setShowSettings(false)
  }

  const scene = sceneFor(round, settings)
  const hero = HEROES[scene.heroIndex]
  const dirty = JSON.stringify(draft) !== JSON.stringify(settings)

  return (
    <div className="endless">
      <div className="endless-bar">
        <div className="stats">
          <span>
            Streak <strong>{stats.streak}</strong>
          </span>
          <span>
            Best <strong>{stats.best}</strong>
          </span>
          <span>
            Solved <strong>{stats.won}</strong>/{stats.played}
          </span>
        </div>
        <div className="run-tags">
          <span className="tag">A{settings.asc}</span>
          <button className="btn small" onClick={() => setShowSettings((v) => !v)}>
            {showSettings ? 'Hide settings' : 'Settings'}
          </button>
        </div>
      </div>

      <div className={`endless-layout ${showSettings ? 'with-settings' : ''}`}>
        {showSettings && <Settings value={draft} onChange={setDraft} onApply={applySettings} dirty={dirty} />}

        <main className="board">
          <section className="panel encounter">
            <Scene
              key={round.seed}
              hero={hero}
              turn={shown}
              enemy={round.enemy}
              enemyHp={round.hp}
              enemyMaxHp={round.hp}
              showHp={settings.showHp || over}
              silhouette={!over}
              intent={round.intents[shown - 1]}
              hideNumbers={settings.hideNumbers && !over}
            />
            <div className="scene-caption">
              <h2>{over ? round.enemy.name : 'Who is this?'}</h2>
              <p className="muted">
                {over
                  ? 'Round over: every turn and move name is shown below.'
                  : `Guess ${guesses.length + 1} of ${settings.maxGuesses} · each wrong guess reveals another turn`}
              </p>
            </div>

            <ol className="intent-track">
              {round.intents.map((intent, i) => (
                <li key={i} className={i < shown ? 'turn shown' : 'turn hidden'}>
                  <span className="turn-label">T{i + 1}</span>
                  {i < shown ? <Intent intent={intent} hideNumbers={settings.hideNumbers && !over} showMoveName={over} /> : <div className="intent locked">?</div>}
                </li>
              ))}
            </ol>

            {!over && <GuessInput pool={pool} guessedIds={guesses.map((g) => g.enemy.id)} onGuess={onGuess} />}
          </section>

          {over && <Reveal round={round} won={won} guessCount={guesses.length} asc={settings.asc} onNext={() => nextRound()} />}

          <GuessTable guesses={guesses} />
        </main>
      </div>
    </div>
  )
}
