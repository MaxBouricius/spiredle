// Turns a move sequence into the intents a player would see, applying ascension modifiers.
// Run modifiers (e.g. a future relic system) belong in computeIntents' opts and rollHp.

export const ICONS = {
  A1: { kind: 'Attack', file: 'Attack1' },
  A2: { kind: 'Attack', file: 'Attack2' },
  A3: { kind: 'Attack', file: 'Attack3' },
  A4: { kind: 'Attack', file: 'Attack4' },
  A5: { kind: 'Attack', file: 'Attack5' },
  D: { kind: 'Defend', file: 'Defend' },
  B: { kind: 'Buff', file: 'Buff' },
  Db: { kind: 'Debuff', file: 'Debuff' },
  DbS: { kind: 'Debuff', file: 'Debuff' },
  S: { kind: 'Status', file: 'StatusCard' },
  CD: { kind: 'Debuff', file: 'CardDebuff' },
  Su: { kind: 'Summon', file: 'Summon' },
  St: { kind: 'Stunned', file: 'Stun' },
  Sl: { kind: 'Asleep', file: 'Sleep' },
  E: { kind: 'Escape', file: 'Escape' },
  H: { kind: 'Heal', file: 'Heal' },
  DB: { kind: 'Death Blow', file: 'DeathBlow' },
}

export const INTENT_KINDS = ['Attack', 'Defend', 'Buff', 'Debuff', 'Status', 'Summon', 'Stunned', 'Asleep', 'Heal', 'Escape', 'Death Blow']

/** Reads a value spec: n | [base, asc] | [base, asc, ascLevel] (asc level defaults to 9). */
export function val(spec, asc, defaultLevel = 9) {
  if (spec == null) return 0
  if (typeof spec === 'number') return spec
  const [base, up, level = defaultLevel] = spec
  return asc >= level ? up : base
}

export function moveIcons(move) {
  return move[0].split(' ')
}

export function moveKinds(move) {
  return [...new Set(moveIcons(move).map((i) => ICONS[i].kind))]
}

export function isAttack(move) {
  return moveIcons(move).some((i) => i.startsWith('A'))
}

/** Human-readable text for a move at a given ascension. */
export function describeMove(move, asc) {
  const p = move[1]
  const parts = []
  if (p.d != null) {
    const hits = val(p.h, asc)
    parts.push(`Deals ${val(p.d, asc)}${hits > 1 ? `×${hits}` : ''} damage.`)
  }
  if (p.b != null) parts.push(`Gains ${val(p.b, asc)} Block.`)
  if (p.s != null) parts.push(`Gains ${val(p.s, asc)} Strength.`)
  if (p.r != null) parts.push(`Gains ${val(p.r, asc)} Ritual.`)
  if (p.v != null) parts.push(`Gains ${p.v} Vigor.`)
  if (p.fx) parts.push(p.fx)
  return parts.join(' ')
}

/**
 * @param enemy   enemy from data/enemies.js
 * @param seq     move names per turn (null = gone)
 * @param opts    { asc }
 * @returns per-turn { move, icons, kinds, dmg, hits, gone }
 */
export function computeIntents(enemy, seq, { asc = 0 }) {
  let str = 0
  let dex = 0
  let ritual = 0
  let vigor = 0
  const uses = {}

  return seq.map((name, i) => {
    const turn = i + 1
    if (name == null) return { gone: true, turn }

    const move = enemy.moves[name]
    const p = move[1]
    const used = uses[name] || 0
    uses[name] = used + 1

    const intent = { turn, move: name, icons: moveIcons(move), kinds: moveKinds(move) }
    if (p.d != null) {
      let dmg = val(p.d, asc) + str + (p.inc ? p.inc * used : 0) + (p.pd ? dex : 0) + vigor
      intent.dmg = Math.max(0, dmg)
      intent.hits = (val(p.h, asc) || 1) + (p.incH ? p.incH * used : 0)
      vigor = 0
    }

    // End of the enemy's turn: apply this move's self-buffs, then ritual from earlier turns.
    const ritualBefore = ritual
    if (p.s != null) str += val(p.s, asc) + (p.incS ? p.incS * used : 0)
    if (p.dex) dex += p.dex
    if (p.v) vigor += p.v
    if (p.r != null) ritual += val(p.r, asc)
    str += ritualBefore
    return intent
  })
}

export function rollHp(enemy, asc, rng) {
  const [lo, hi] = asc >= 8 ? enemy.ahp : enemy.hp
  return rng.int(lo, hi)
}
