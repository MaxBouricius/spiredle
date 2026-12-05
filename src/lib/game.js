import { ENEMIES, ACTS } from '../data/enemies.js'
import { ENCOUNTERS, STAGGER } from '../data/encounters.js'
import { answerKey, entryKey } from './answers.js'
import { createRng } from './rng.js'
import { runPattern, runPatternDetailed, isFixedPattern, buildGraph, possibleNext, withStart } from './pattern.js'
import { computeIntents, rollHp, moveKinds, val, INTENT_KINDS } from './intents.js'

export const MAX_TURNS = 10

export const DEFAULT_SETTINGS = {
  acts: { OG: true, UD: true, HV: true, GL: true },
  types: { Normal: true, Elite: true, Boss: true },
  asc: 0,
  startTurns: 3,
  maxGuesses: 6,
  showHp: true,
  hideNumbers: false,
  predictTurns: 6,
  showGraph: false,
  predictLevel: 'easy',
  phases: true,
}

export function enemyPool(settings) {
  return ENEMIES.filter((e) => !e.variant && settings.types[e.type] && e.acts.some((a) => settings.acts[a]))
}

/** Everything a round needs, derived only from (seed, settings), so a daily mode can share one seed. */
export function createRound(seed, settings, pool = enemyPool(settings)) {
  const rng = createRng(seed)
  const enemy = rng.pick(pool)
  const seq = runPattern(enemy, rng, MAX_TURNS)
  const intents = computeIntents(enemy, seq, settings)
  const hp = rollHp(enemy, settings.asc, rng)
  return { seed, enemyId: enemy.id, enemy, hp, intents }
}

export function attributes(enemy) {
  const kinds = new Set()
  let topHit = 0
  for (const move of Object.values(enemy.moves)) {
    moveKinds(move).forEach((k) => kinds.add(k))
    const p = move[1]
    if (p.d != null) topHit = Math.max(topHit, val(p.d, 0) * (val(p.h, 0) || 1))
  }
  return {
    acts: enemy.acts,
    actNums: [...new Set(enemy.acts.map((a) => ACTS[a].act))],
    type: enemy.type,
    hp: enemy.hp,
    moveCount: Object.keys(enemy.moves).length,
    kinds: INTENT_KINDS.filter((k) => kinds.has(k)),
    fixed: isFixedPattern(enemy),
    topHit,
  }
}

const cmpNum = (guess, answer) => (guess === answer ? 'match' : guess < answer ? 'higher' : 'lower')

/** Per-column feedback: 'match' | 'partial' | 'miss' | 'higher' | 'lower'. */
export function compare(guessEnemy, answerEnemy) {
  const g = attributes(guessEnemy)
  const a = attributes(answerEnemy)
  const sameActs = g.acts.length === a.acts.length && g.acts.every((x) => a.acts.includes(x))
  const shareAct = g.acts.some((x) => a.acts.includes(x)) || g.actNums.some((n) => a.actNums.includes(n))
  const gHp = (g.hp[0] + g.hp[1]) / 2
  const aHp = (a.hp[0] + a.hp[1]) / 2
  const hpOverlap = g.hp[0] <= a.hp[1] && a.hp[0] <= g.hp[1]
  const sameKinds = g.kinds.length === a.kinds.length && g.kinds.every((k) => a.kinds.includes(k))
  const shareKinds = g.kinds.some((k) => a.kinds.includes(k))
  return {
    correct: guessEnemy.id === answerEnemy.id,
    attrs: g,
    act: sameActs ? 'match' : shareAct ? 'partial' : 'miss',
    type: g.type === a.type ? 'match' : 'miss',
    hp: hpOverlap ? 'match' : cmpNum(gHp, aHp),
    moveCount: cmpNum(g.moveCount, a.moveCount),
    kinds: sameKinds ? 'match' : shareKinds ? 'partial' : 'miss',
    fixed: g.fixed === a.fixed ? 'match' : 'miss',
    topHit: cmpNum(g.topHit, a.topHit),
  }
}

export function turnsShown(settings, wrongGuesses) {
  return Math.min(MAX_TURNS, settings.startTurns + wrongGuesses)
}

/** A Predict round: the enemy is known, turn 1 is shown, the player calls turns 2..predictTurns+1. */
const BY_NAME = Object.fromEntries(ENEMIES.map((e) => [e.key, e]))
const MAX_START = 7 // the fight is shown at a turn from 1 to this

export function encounterPool(settings) {
  return ENCOUNTERS.filter((x) => settings.acts[x.act] && settings.types[x.type] && (settings.phases !== false || !x.phase))
}

/**
 * Picks the enemies for one fight: one line-up, random slots filled without repeating a pick, and each enemy's
 * opening move fixed where the wiki gives it (or staggered so copies open differently).
 */
export function lineUp(encounter, rng) {
  const option = rng.pick(encounter.options)
  const taken = new Set()
  const order = STAGGER[encounter.name]
  let k = order ? rng.int(0, order.length - 1) : 0
  return option.map((slot) => {
    if (slot.e) return { ...withStart(BY_NAME[slot.e], slot.start), ...(slot.hurt && { hurt: slot.hurt }) }
    let enemy
    if (typeof slot === 'string') enemy = BY_NAME[slot]
    else {
      const free = slot.any.filter((n) => !taken.has(n))
      const name = rng.pick(free.length ? free : slot.any)
      taken.add(name)
      enemy = BY_NAME[name]
    }
    if (!order) return enemy
    return withStart(enemy, order[k++ % order.length])
  })
}

/**
 * A Predict round: a whole fight caught at a random turn. Each enemy shows its intent for that turn; the player
 * names the move each one uses next. Derived only from (seed, settings), so a daily mode can share a seed.
 */
export function createPredictRound(seed, settings, pool = encounterPool(settings)) {
  const rng = createRng(seed)
  const encounter = rng.pick(pool)
  const enemies = lineUp(encounter, rng)
  // Simulate every enemy far enough, then pick a turn where all of them still have a next move.
  const runs = enemies.map((enemy, i) => {
    const r = createRng(`${seed}:${i}`)
    const steps = runPatternDetailed(enemy, r, MAX_START + 1)
    const maxHp = rollHp(enemy, settings.asc, r)
    const hp = enemy.hurt ? maxHp - r.int(...enemy.hurt) : enemy.hpNow ? currentHp(enemy.hpNow, maxHp, settings.asc, r) : maxHp
    return { enemy, steps, hp, maxHp, join: 1 }
  })
  // Minions summoned during the fight join from the turn after they're summoned.
  for (const [i, run] of [...runs.entries()]) {
    const summon = SUMMONERS[run.enemy.summons]
    if (!summon) continue
    for (const [k, { key, join }] of summon(run.steps, createRng(`${seed}:summons:${i}`)).entries()) {
      if (join > MAX_START + 1) continue
      const enemy = BY_NAME[key]
      const r = createRng(`${seed}:${i}:${k}`)
      const gap = Array.from({ length: join - 1 }, () => ({ move: null, odds: {} }))
      const hp = rollHp(enemy, settings.asc, r)
      runs.push({ enemy, steps: [...gap, ...runPatternDetailed(enemy, r, MAX_START + 2 - join)], hp, maxHp: hp, join })
    }
  }
  // A turn works when everyone on the field that turn still has a next move.
  const ok = (t) => runs.some((x) => x.join === 1) && runs.every((x) => x.join > t || (x.steps[t - 1]?.move && x.steps[t]?.move))
  const turns = Array.from({ length: MAX_START }, (_, i) => i + 1).filter(ok)
  const turn = turns.length ? rng.pick(turns) : 1
  const foes = runs.filter((x) => x.join <= turn).map((run, i) => {
    const { steps, join } = run
    let { enemy, hp, maxHp } = run
    const intents = computeIntents(enemy, steps.slice(0, turn + 1).map((s) => s.move), settings)
    // A minion that has turned into something else (a Tough Egg that hatched) is shown as that.
    if (enemy.morph && intents[turn - 1]?.move === enemy.morph.move) {
      enemy = BY_NAME[enemy.morph.into]
      hp = maxHp = rollHp(enemy, settings.asc, createRng(`${seed}:morph:${i}`))
    }
    const next = steps[turn]
    const seen = possibleNext(run.enemy, turn - join + 1, steps[turn - 1].move)
    const possible = seen?.length ? seen : Object.entries(next.odds).filter(([m, p]) => m && p > 0).map(([m]) => m)
    if (!possible.includes(next.move)) possible.push(next.move)
    // Buttons in a shuffled order, so the list doesn't give the cycle away.
    const o = createRng(`${seed}:options:${i}`)
    const options = patternMoves(enemy)
    for (let k = options.length - 1; k > 0; k--) {
      const j = o.int(0, k)
      ;[options[k], options[j]] = [options[j], options[k]]
    }
    // The intent each possible next move would show, for Hard mode's damage check.
    const before = steps.slice(0, turn).map((s) => s.move)
    const alt = Object.fromEntries(possible.map((m) => [m, computeIntents(run.enemy, [...before, m], settings)[turn]]))
    return { enemy, hp, maxHp, intents, options, current: intents[turn - 1], next: { ...next, intent: intents[turn], possible, alt } }
  })
  // Phase fights happen later in a fight: show their turns from a believable fight turn on.
  const turnOffset = encounter.fromTurn ? createRng(`${seed}:from`).int(...encounter.fromTurn) - 1 : 0
  return { seed, encounter, turn, turnOffset, foes }
}

/** HP for a phase that needs damage: { cap: threshold spec } (at or a bit under it), { frac: [lo, hi] } of max, or { fixed }. */
function currentHp(spec, maxHp, asc, rng) {
  if (spec.fixed != null) return spec.fixed
  if (spec.cap) {
    const cap = val(spec.cap, asc)
    return cap - rng.int(0, Math.floor(cap * 0.2))
  }
  const [lo, hi] = spec.frac
  return Math.round(maxHp * (lo + rng.next() * (hi - lo)))
}

/**
 * Who a summoner brings in, from its own moves: [{ key, join }] where join is the first turn the minion acts.
 * Fabricate brings a defensive and an aggressive bot, Fabricating Strike an aggressive one; it never picks the same
 * bot type twice in a row (STS2 Reference spreadsheet). Lay Eggs brings 3 Tough Eggs.
 */
const SUMMONERS = {
  fabricator(steps, rng) {
    const last = {}
    const bot = (kind, options) => (last[kind] = rng.pick(options.filter((b) => b !== last[kind])))
    return steps.flatMap(({ move }, i) => {
      const join = i + 2
      if (move === 'Fabricate') return [{ key: bot('def', ['Guardbot', 'Noisebot']), join }, { key: bot('agg', ['Stabbot', 'Zapbot']), join }]
      if (move === 'Fabricating Strike') return [{ key: bot('agg', ['Stabbot', 'Zapbot']), join }]
      return []
    })
  },
  ovicopter(steps) {
    return steps.flatMap(({ move }, i) => (move === 'Lay Eggs' ? [1, 2, 3].map(() => ({ key: 'Tough Egg', join: i + 2 })) : []))
  },
}

/** The distinct answers that are right for this enemy's next turn at a difficulty (several means it's random). */
export function wantedKeys(foe, level = 'easy', asc = 0) {
  return [...new Set(foe.next.possible.map((m) => answerKey(level, foe.enemy, m, foe.next.alt?.[m], asc)))]
}

/**
 * An answer is { random, picks: [move] } on Easy or { random, entries: [entry] } on Medium/Hard (see answers.js).
 * Right when it gives the one next answer, or flags a random turn and lists exactly its options.
 */
export function gradeAnswer(foe, answer, level = 'easy', asc = 0) {
  if (!answer) return false
  const want = wantedKeys(foe, level, asc)
  const got = level === 'easy' ? answer.picks || [] : [...new Set((answer.entries || []).map((e) => entryKey(level, e)))]
  if (want.length === 1) return !answer.random && got.length === 1 && got[0] === want[0]
  return !!answer.random && got.length === want.length && want.every((k) => got.includes(k))
}

/** Moves the enemy can actually use in its pattern, in the order the data lists them. */
export function patternMoves(enemy) {
  if (enemy.pattern.custom) return Object.keys(enemy.moves)
  const used = new Set(Object.values(buildGraph(enemy).nodes).map((n) => n.m))
  return Object.keys(enemy.moves).filter((m) => used.has(m))
}

/** Battle-scene details shared by both modes: which backdrop, and which adventurer. */
export function sceneFor(round, settings) {
  const e = round.enemy
  const act = round.encounter ? round.encounter.act : e.acts.find((a) => settings.acts[a]) || e.acts[0]
  const heroIndex = createRng(`${round.seed}:hero`).int(0, 4)
  return { act, heroIndex }
}

export function damageOf(intent) {
  return intent && intent.dmg != null ? intent.dmg * (intent.hits || 1) : 0
}

/** Player HP at the start of `turn` (turns before it have resolved). Unused for now: the player's HP stays full. */
export function playerHpAt(intents, turn, maxHp) {
  let hp = maxHp
  for (let i = 0; i < turn - 1 && i < intents.length; i++) hp -= damageOf(intents[i])
  return Math.max(0, hp)
}
