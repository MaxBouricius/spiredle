import { useState } from 'react'
import { Blob } from './SceneArt.jsx'
import IntentGlyph from './IntentGlyph.jsx'
import { ICONS } from '../lib/intents.js'

function HpBar({ hp, max, block }) {
  const pctHp = Math.max(0, Math.min(100, (100 * hp) / max))
  return (
    <div className="hpbar">
      {block > 0 && <span className="hp-block">{block}</span>}
      <div className="hp-track">
        <div className="hp-fill" style={{ width: `${pctHp}%` }} />
        <span className="hp-text">
          {hp}/{max}
        </span>
      </div>
    </div>
  )
}

function IntentBubble({ intent, unknown, hideNumbers }) {
  if (unknown) return <div className="intent-bubble unknown">?</div>
  if (!intent) return null
  if (intent.gone) return <div className="intent-bubble">fled</div>
  return (
    <div className="intent-bubble" key={intent.turn}>
      {intent.icons.map((c, i) => (
        <IntentGlyph key={i} code={c} kind={ICONS[c].kind} size={44} />
      ))}
      {intent.dmg != null && !hideNumbers && <span className="bubble-num">{intent.hits > 1 ? `${intent.dmg}×${intent.hits}` : intent.dmg}</span>}
    </div>
  )
}

function Sprite({ src, alt, className, eyes = true }) {
  const [failed, setFailed] = useState(false)
  if (failed || !src) return <Blob eyes={eyes} />
  return <img className={className} src={src} alt={alt} onError={() => setFailed(true)} />
}

function Foe({ enemy, hp, maxHp, showHp = true, silhouette, intent, unknownIntent, hideNumbers, mark, tag, selected, onSelect }) {
  return (
    <div className={`fighter enemy ${selected ? 'selected' : ''} ${onSelect ? 'clickable' : ''}`} onClick={onSelect}>
      <div className="bubble-slot">
        <IntentBubble intent={intent} unknown={unknownIntent} hideNumbers={hideNumbers} />
        {mark && <span className={`foe-mark ${mark}`}>{mark === 'right' ? '✓' : '✗'}</span>}
      </div>
      <div className={`sprite-box ${silhouette ? 'silhouette' : ''}`}>
        <Sprite key={enemy.id} src={enemy.image} alt={silhouette ? 'Mystery enemy' : enemy.name} />
      </div>
      {showHp ? <HpBar hp={hp} max={maxHp} /> : <div className="hpbar hidden-hp">HP hidden</div>}
      <span className="fighter-name">
        {tag && <span className="foe-tag">{tag}</span>}
        {silhouette ? '???' : enemy.name}
      </span>
    </div>
  )
}

/**
 * A plain battle box: the player's character on the left, the enemies on the right with their intents above them.
 * Pass `foes` for a fight with several enemies, or the single-enemy props. Purely presentational.
 */
// The player takes no damage for now: HP stays full. Pass playerHp / hit to show damage (e.g. for a future HP relic).
export default function Scene({ hero, playerHp = hero.hp, foes, enemy, enemyHp, enemyMaxHp, showHp = true, silhouette, intent, unknownIntent, hideNumbers, turn, hit = 0, label }) {
  const list = foes || [{ enemy, hp: enemyHp, maxHp: enemyMaxHp, showHp, silhouette, intent, unknownIntent, hideNumbers }]
  return (
    <div className={`scene foes-${list.length}`}>
      <div className="scene-hud">
        <span className="turn-pill">Turn {turn}</span>
        {label && <span className="scene-label">{label}</span>}
      </div>

      <div className={`fighter player ${hit > 0 ? 'hurt' : ''}`} key={`p-${turn}`}>
        <div className="sprite-box">
          <Sprite key={hero.id} src={hero.image} alt={hero.name} eyes={false} />
        </div>
        {hit > 0 && <span className="dmg-float">-{hit}</span>}
        <HpBar hp={playerHp} max={hero.hp} />
        <span className="fighter-name">{hero.name}</span>
      </div>

      <div className="enemy-row">
        {list.map((f, i) => (
          <Foe key={i} {...f} />
        ))}
      </div>
    </div>
  )
}
