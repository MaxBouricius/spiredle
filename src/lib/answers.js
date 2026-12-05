// What a player has to name for each difficulty: Easy names the move, Medium names the intent types,
// Hard names the intent types plus the damage and the buffs/debuffs involved.
import { moveIcons, val } from './intents.js'

export const CHIPS = [
  { id: 'attack', label: 'Attack', icon: 'A2' },
  { id: 'multi', label: 'Multi-attack', icon: 'A3' },
  { id: 'block', label: 'Block', icon: 'D' },
  { id: 'buff', label: 'Buff self', icon: 'B' },
  { id: 'buffAlly', label: 'Buff allies', icon: 'B' },
  { id: 'debuff', label: 'Debuff', icon: 'Db' },
  { id: 'status', label: 'Status cards', icon: 'S' },
  { id: 'summon', label: 'Summon', icon: 'Su' },
  { id: 'heal', label: 'Heal', icon: 'H' },
  { id: 'nothing', label: 'Stunned / asleep', icon: 'St' },
  { id: 'escape', label: 'Escape', icon: 'E' },
]
const CHIP_ORDER = CHIPS.map((c) => c.id)

const ALLY = /all enemies gain|gives .* to the|to all allies/i

/** The intent-type chips a move shows. */
export function moveChips(move, asc = 0) {
  const p = move[1] || {}
  const out = new Set()
  for (const ic of moveIcons(move)) {
    if (ic.startsWith('A') || ic === 'DB') out.add(val(p.h, asc) > 1 ? 'multi' : 'attack')
    else if (ic === 'D') out.add('block')
    else if (ic === 'B') out.add(ALLY.test(p.fx || '') && p.s == null && p.r == null && p.v == null ? 'buffAlly' : 'buff')
    else if (ic === 'Db' || ic === 'DbS' || ic === 'CD') out.add('debuff')
    else if (ic === 'S') out.add('status')
    else if (ic === 'Su') out.add('summon')
    else if (ic === 'H') out.add('heal')
    else if (ic === 'St' || ic === 'Sl') out.add('nothing')
    else if (ic === 'E') out.add('escape')
  }
  return CHIP_ORDER.filter((c) => out.has(c))
}

const VERB = /^(Applies|Gains|Shuffles|Adds|Removes|Loses|Gives)\s+/
const TAIL = /\s+(into|to|from|on|when|while|each|equal)\b.*$/i

/** Names of the buffs, debuffs and status cards a move involves (no numbers), e.g. ['Strength', 'Weak']. */
export function moveEffects(move) {
  const p = move[1] || {}
  const out = new Set()
  if (p.s != null) out.add('Strength')
  if (p.r != null) out.add('Ritual')
  if (p.v != null) out.add('Vigor')
  if (p.dex != null || p.pd != null) out.add('Dexterity')
  for (const sentence of (p.fx || '').split(/\.\s*/)) {
    const m = sentence.match(VERB)
    if (!m) continue
    for (let part of sentence.slice(m[0].length).split(/,\s*|\s+and\s+/)) {
      part = part.replace(TAIL, '').replace(/^\d+\s*(\(A\d+:\s*\d+\)\s*)?/, '').replace(/^(a|an|the)\s+/i, '').trim()
      part = part.replace(/^(Strength|Dexterity)( and \d+ Dexterity)?$/, '$1')
      if (/^[A-Z][\w'’ -]*$/.test(part) && !/^(HP|Block|Strength gain|its|card|damage)/i.test(part)) out.add(part.replace(/s$/, (s) => (/(Eggs|bots)$/.test(part) ? '' : s)))
    }
  }
  return [...out].sort()
}

/**
 * Damage tiers for Medium: when an enemy has several moves with the same chips but different damage
 * (Phantasmal Gardener's Bite 5 and Lash 7), each such move gets a tier label like 'Low' or 'High'.
 * Returns { [move]: label }.
 */
export function damageTiers(enemy, asc = 0) {
  const groups = {}
  for (const [name, move] of Object.entries(enemy.moves)) {
    const chips = moveChips(move, asc)
    if (!chips.includes('attack') && !chips.includes('multi')) continue
    const p = move[1]
    const total = val(p.d, asc) * (val(p.h, asc) || 1)
    ;(groups[chips.join('+')] ??= []).push([name, total])
  }
  const tiers = {}
  for (const list of Object.values(groups)) {
    const levels = [...new Set(list.map(([, t]) => t))].sort((a, b) => a - b)
    if (levels.length < 2) continue
    const names = levels.length === 2 ? ['Low', 'High'] : levels.length === 3 ? ['Low', 'Mid', 'High'] : levels.map((_, i) => `Level ${i + 1}`)
    for (const [name, t] of list) tiers[name] = names[levels.indexOf(t)]
  }
  return tiers
}

/** The levels a player can pick for one enemy's attacks with these chips (empty when there's only one). */
export function tierChoices(enemy, chips, asc = 0) {
  const tiers = damageTiers(enemy, asc)
  const key = chips.join('+')
  const used = Object.entries(tiers).filter(([m]) => moveChips(enemy.moves[m], asc).join('+') === key).map(([, t]) => t)
  const order = ['Low', 'Mid', 'High']
  return [...new Set(used)].sort((a, b) => (order.indexOf(a) + 1 || 9) - (order.indexOf(b) + 1 || 9) || a.localeCompare(b))
}

/** The answer a perfect player gives for one move, as a comparable key. */
export function answerKey(level, enemy, moveName, intent, asc = 0) {
  if (level === 'easy') return moveName
  const move = enemy.moves[moveName]
  const chips = moveChips(move, asc)
  if (level === 'medium') {
    const tier = damageTiers(enemy, asc)[moveName]
    return chips.join('+') + (tier ? `@${tier}` : '')
  }
  const dmg = intent && intent.dmg != null ? `${intent.dmg}x${intent.hits || 1}` : '-'
  return `${chips.join('+')}|${dmg}|${moveEffects(move).join(',')}`
}

/** Key for what the player entered: { move } (easy), { chips, tier } (medium), { chips, dmg, hits, effects } (hard). */
export function entryKey(level, e) {
  if (level === 'easy') return e.move
  const chips = CHIP_ORDER.filter((c) => e.chips?.includes(c))
  if (level === 'medium') return chips.join('+') + (e.tier ? `@${e.tier}` : '')
  const attacks = chips.includes('attack') || chips.includes('multi')
  const dmg = attacks && e.dmg !== '' && e.dmg != null ? `${Number(e.dmg)}x${chips.includes('multi') ? Number(e.hits) || 1 : 1}` : '-'
  return `${chips.join('+')}|${dmg}|${[...(e.effects || [])].sort().join(',')}`
}

/** Every buff, debuff and status-card name in the data, for Hard mode's picker. */
export function allEffects(enemies) {
  const s = new Set()
  for (const e of enemies) for (const m of Object.values(e.moves)) moveEffects(m).forEach((x) => s.add(x))
  return [...s].sort()
}
