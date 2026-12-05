import { useState } from 'react'
import Endless from './components/Endless.jsx'
import Predict from './components/Predict.jsx'
import { DEFAULT_SETTINGS } from './lib/game.js'
import { load } from './lib/storage.js'
import { ENEMIES } from './data/enemies.js'

function loadSettings() {
  // Drop the old relics setting from saves made before relics were removed.
  const { relics: _relics, ...s } = load('endless-settings', DEFAULT_SETTINGS)
  // Merge nested objects so new settings keys get their defaults.
  return {
    ...s,
    acts: { ...DEFAULT_SETTINGS.acts, ...s.acts },
    types: { ...DEFAULT_SETTINGS.types, ...s.types },
  }
}

function Home({ onPlay }) {
  return (
    <div className="home">
      <section className="panel hero">
        <h2>Learn every Slay the Spire 2 enemy pattern.</h2>
        <p className="muted">
          See what an enemy is doing now and call what it does next. Random branches show their odds, and the full intent graph is there when you
          finish, so you learn the cycles before they cost you HP.
        </p>
      </section>
      <div className="modes">
        <button className="panel mode" onClick={() => onPlay('predict')}>
          <span className="mode-title">Predict</span>
          <span className="muted">Drop into a real fight at a random turn, read every enemy's intent, and call what each one does next. Flag random turns and list every option.</span>
          <span className="btn primary">Play</span>
        </button>
        <button className="panel mode" onClick={() => onPlay('guess')}>
          <span className="mode-title">Guess the enemy</span>
          <span className="muted">See only the intents, turn by turn, and name the enemy. Each wrong guess shows one more turn and gives you hints.</span>
          <span className="btn">Play</span>
        </button>
        <div className="panel mode disabled" aria-disabled>
          <span className="mode-title">Daily</span>
          <span className="muted">One enemy a day, the same for everyone.</span>
          <span className="tag">Coming soon</span>
        </div>
      </div>
      <p className="muted small center">{ENEMIES.filter((e) => e.type !== 'Minion' && !e.variant).length} enemies from Overgrowth, Underdocks, Hive and Glory. Every mode uses your act and ascension settings.</p>
    </div>
  )
}

const MODE_NAMES = { predict: 'Predict', guess: 'Guess the enemy' }

export default function App() {
  const [view, setView] = useState('home')
  return (
    <div className="app">
      <header className="topbar">
        <button className="logo" onClick={() => setView('home')}>
          Spire<span>dle</span>
        </button>
        {view !== 'home' && <span className="mode-name">{MODE_NAMES[view]}</span>}
      </header>
      {view === 'home' && <Home onPlay={setView} />}
      {view === 'predict' && <Predict initialSettings={loadSettings()} />}
      {view === 'guess' && <Endless initialSettings={loadSettings()} />}
      <footer className="footer muted small">
        Fan-made. Enemy data and art from the{' '}
        <a href="https://slaythespire.wiki.gg/" target="_blank" rel="noreferrer">
          Slay the Spire Wiki
        </a>
        . Slay the Spire 2 belongs to Mega Crit.
      </footer>
    </div>
  )
}
