import { describe, it, expect } from 'vitest'
import { ENEMIES, ENEMY_BY_ID } from '../data/enemies.js'
import { buildGraph, runPattern, isFixedPattern } from './pattern.js'
import { computeIntents } from './intents.js'
import { createRng } from './rng.js'
import { createRound, compare, DEFAULT_SETTINGS, enemyPool } from './game.js'

const run = (id, turns = 8, seed = 'x') => runPattern(ENEMY_BY_ID[id], createRng(seed), turns)

describe('enemy data', () => {
  it('every pattern only uses moves the enemy has', () => {
    for (const e of ENEMIES) {
      for (const node of Object.values(buildGraph(e).nodes)) expect(e.moves[node.m], `${e.name}: ${node.m}`).toBeDefined()
    }
  })
  it('ids are unique', () => {
    expect(new Set(ENEMIES.map((e) => e.id)).size).toBe(ENEMIES.length)
  })
})

describe('patterns', () => {
  it('fixed cycles repeat', () => {
    expect(run('vine-shambler', 4)).toEqual(['Swipe', 'Grasping Vines', 'Chomp', 'Swipe'])
    expect(run('cubex-construct', 5)).toEqual(['Charge Up', 'Repeater Blast', 'Repeater Blast', 'Expel Blast', 'Repeater Blast'])
  })
  it('no-repeat picks never repeat a move', () => {
    for (let s = 0; s < 50; s++) {
      const seq = run('sludge-spinner', 12, s)
      for (let i = 1; i < seq.length; i++) expect(seq[i]).not.toBe(seq[i - 1])
    }
  })
  it('limited moves are used at most their limit', () => {
    for (let s = 0; s < 50; s++) expect(run('mawler', 12, s).filter((m) => m === 'Roar').length).toBeLessThanOrEqual(1)
  })
  it('min-turn moves wait', () => {
    for (let s = 0; s < 50; s++) expect(run('two-tailed-rat', 2, s)).not.toContain('Call for Backup')
  })
  it('Thieving Hopper leaves after escaping', () => {
    expect(run('thieving-hopper', 7)).toEqual(['Thievery', 'Flutter', 'Hat Trick', 'Nab', 'Escape', null, null])
  })
  it('Fabricator stops summoning at 4 allies', () => {
    for (let s = 0; s < 20; s++) expect(run('fabricator', 10, s).slice(-1)[0]).toBe('Disintegrate')
  })
  it('detects fixed vs random patterns', () => {
    expect(isFixedPattern(ENEMY_BY_ID['nibbit'])).toBe(true)
    expect(isFixedPattern(ENEMY_BY_ID['flyconid'])).toBe(false)
  })
})

describe('intents', () => {
  const nibbit = ENEMY_BY_ID['nibbit']
  const seq = ['Butt', 'Hesitant Slice', 'Hiss', 'Butt']
  it('adds strength from buffs', () => {
    expect(computeIntents(nibbit, seq, { asc: 0 }).map((i) => i.dmg)).toEqual([12, 6, undefined, 14])
  })
  it('uses A9 damage', () => {
    expect(computeIntents(nibbit, seq, { asc: 9 }).map((i) => i.dmg)).toEqual([13, 7, undefined, 16])
  })
  it('ritual starts the turn after it is gained', () => {
    const cultist = ENEMY_BY_ID['calcified-cultist']
    const out = computeIntents(cultist, ['Incantation', 'Dark Strike', 'Dark Strike'], { asc: 0 })
    expect(out.map((i) => i.dmg)).toEqual([undefined, 9, 11])
  })
  it('vigor boosts only the next attack', () => {
    const eel = ENEMY_BY_ID['terror-eel']
    expect(computeIntents(eel, ['Crash', 'Thrash', 'Crash', 'Thrash'], { asc: 0 }).map((i) => i.dmg)).toEqual([16, 3, 22, 3])
  })
})

describe('rounds', () => {
  it('are reproducible from a seed', () => {
    const a = createRound('daily-2026-12-05', DEFAULT_SETTINGS)
    const b = createRound('daily-2026-12-05', DEFAULT_SETTINGS)
    expect(a.enemyId).toBe(b.enemyId)
    expect(a.intents).toEqual(b.intents)
    expect(a.hp).toBe(b.hp)
  })
  it('respect act and type filters', () => {
    const settings = { ...DEFAULT_SETTINGS, acts: { OG: false, UD: false, HV: true, GL: false }, types: { Normal: false, Elite: true, Boss: false } }
    const pool = enemyPool(settings)
    expect(pool.length).toBeGreaterThan(0)
    for (const e of pool) expect(e.acts).toContain('HV') && expect(e.type).toBe('Elite')
  })
  it('compare gives full match for the answer', () => {
    const fb = compare(ENEMY_BY_ID['nibbit'], ENEMY_BY_ID['nibbit'])
    expect(fb.correct).toBe(true)
    expect([fb.act, fb.type, fb.hp, fb.moveCount, fb.kinds, fb.fixed, fb.topHit]).toEqual(Array(7).fill('match'))
  })
  it('compare points HP toward the answer', () => {
    expect(compare(ENEMY_BY_ID['twig-slime-s'], ENEMY_BY_ID['queen']).hp).toBe('higher')
    expect(compare(ENEMY_BY_ID['queen'], ENEMY_BY_ID['twig-slime-s']).hp).toBe('lower')
  })
})

import { runPatternDetailed } from './pattern.js'
import { createPredictRound, gradeAnswer, patternMoves, encounterPool, lineUp } from './game.js'
import { possibleNext } from './pattern.js'

describe('predict mode', () => {
  it('reports odds for random turns', () => {
    const steps = runPatternDetailed(ENEMY_BY_ID['hunter-killer'], createRng('a'), 4)
    expect(steps[0].odds).toEqual({ 'Tenderizing Goop': 1 })
    const sum = Object.values(steps[1].odds).reduce((a, b) => a + b, 0)
    expect(sum).toBeCloseTo(1)
    expect(steps[1].odds['Puncture']).toBeCloseTo(2 / 3)
  })
  it('respects no-repeat in the odds', () => {
    for (let s = 0; s < 30; s++) {
      const steps = runPatternDetailed(ENEMY_BY_ID['sludge-spinner'], createRng(s), 6)
      for (let i = 1; i < steps.length; i++) expect(steps[i].odds[steps[i - 1].move]).toBeUndefined()
    }
  })
  it('grades answers', () => {
    const fixed = { next: { possible: ['Bite'] } }
    expect(gradeAnswer(fixed, { random: false, picks: ['Bite'] })).toBe(true)
    expect(gradeAnswer(fixed, { random: true, picks: ['Bite'] })).toBe(false)
    const rnd = { next: { possible: ['Bite', 'Puncture'] } }
    expect(gradeAnswer(rnd, { random: true, picks: ['Puncture', 'Bite'] })).toBe(true)
    expect(gradeAnswer(rnd, { random: true, picks: ['Bite'] })).toBe(false)
    expect(gradeAnswer(rnd, { random: false, picks: ['Bite'] })).toBe(false)
  })
  it('judges the next move from what the player can see', () => {
    // Fogmog's Thwack can be the random one or the one always followed by Headbutt.
    expect(possibleNext(ENEMY_BY_ID['fogmog'], 4, 'Thwack').sort()).toEqual(['Headbutt', 'Thwack'])
    expect(possibleNext(ENEMY_BY_ID['nibbit'], 3, 'Butt')).toEqual(['Hesitant Slice'])
    expect(possibleNext(ENEMY_BY_ID['twig-slime-m'], 3, 'Sticky Shot')).toEqual(['Chomp'])
  })
  it('builds whole fights where every enemy has a next move', () => {
    const pool = encounterPool(DEFAULT_SETTINGS)
    expect(pool.length).toBeGreaterThan(70)
    for (let s = 0; s < 200; s++) {
      const r = createPredictRound(`f${s}`, DEFAULT_SETTINGS, pool)
      expect(r.foes.length).toBeGreaterThan(0)
      for (const f of r.foes) {
        expect(f.next.move).toBeTruthy()
        expect(f.next.possible).toContain(f.next.move)
        expect(f.current.move).toBeTruthy()
      }
    }
    const pair = createPredictRound('n', DEFAULT_SETTINGS, [pool.find((x) => x.name === 'A Pair of Nibbits')])
    expect(pair.foes.map((f) => f.enemy.start[0])).toEqual(['Hesitant Slice', 'Hiss'])
    const lone = pool.find((x) => x.name === 'A Lone Nibbit')
    for (let s = 0; s < 20; s++) {
      const r = createPredictRound(`l${s}`, DEFAULT_SETTINGS, [lone])
      expect(r.foes[0].intents[0].move).toBe('Butt')
    }
    const slugs = createPredictRound('s', DEFAULT_SETTINGS, [pool.find((x) => x.name === 'Many Corpse Slugs')])
    expect(new Set(slugs.foes.map((f) => f.enemy.start[0])).size).toBe(3)
    expect(displayGraph(lineUp(lone, createRng('x'))[0]).start).toHaveLength(1)
    const raiders = pool.find((x) => x.name === 'Ruby Raiders')
    const r = createPredictRound('r', DEFAULT_SETTINGS, [raiders])
    expect(new Set(r.foes.map((f) => f.enemy.name)).size).toBe(3)
  })
  it('only offers moves the pattern can reach', () => {
    expect(patternMoves(ENEMY_BY_ID['ceremonial-beast'])).toEqual(['Stamp', 'Plow'])
  })
})

import { displayGraph } from './pattern.js'
describe('display graph', () => {
  it('applies no-repeat and merges duplicate nodes', () => {
    const g = displayGraph(ENEMY_BY_ID['twig-slime-m'])
    const byMove = Object.fromEntries(Object.values(g.nodes).map((n) => [n.m, n.out.map(([t, p]) => [g.nodes[t].m, Math.round(p * 100)])]))
    expect(Object.keys(g.nodes)).toHaveLength(2)
    expect(byMove['Sticky Shot']).toEqual([['Chomp', 100]])
    expect(byMove['Chomp'].sort()).toEqual([['Chomp', 67], ['Sticky Shot', 33]])
  })
})

import { moveChips, moveEffects, answerKey, entryKey } from './answers.js'
describe('difficulty answers', () => {
  it('maps moves to intent chips and effects', () => {
    expect(moveChips(ENEMY_BY_ID['nibbit'].moves['Hesitant Slice'])).toEqual(['attack', 'block'])
    expect(moveChips(ENEMY_BY_ID['exoskeleton'].moves['Skitter'])).toEqual(['multi'])
    expect(moveEffects(ENEMY_BY_ID['flyconid'].moves['Frail Spores'])).toEqual(['Frail'])
    expect(moveEffects(ENEMY_BY_ID['nibbit'].moves['Hiss'])).toEqual(['Strength'])
  })
  it('splits same-type attacks by damage level on Medium', () => {
    const g = ENEMY_BY_ID['phantasmal-gardener']
    expect(answerKey('medium', g, 'Bite')).toBe('attack@Low')
    expect(answerKey('medium', g, 'Lash')).toBe('attack@High')
    expect(entryKey('medium', { chips: ['attack'], tier: 'High' })).toBe('attack@High')
  })
  it('grades Medium and Hard answers', () => {
    const pool = encounterPool(DEFAULT_SETTINGS)
    const r = createPredictRound('m', DEFAULT_SETTINGS, [pool.find((x) => x.name === 'A Lone Nibbit')])
    const f = r.foes[0]
    const key = answerKey('hard', f.enemy, f.next.move, f.next.intent)
    const [chips, dmg, fx] = key.split('|')
    const [d, h] = dmg === '-' ? ['', ''] : dmg.split('x')
    const entry = { chips: chips.split('+'), dmg: d, hits: h, effects: fx ? fx.split(',') : [] }
    expect(gradeAnswer(f, { random: false, entries: [entry] }, 'hard')).toBe(true)
    expect(gradeAnswer(f, { random: false, entries: [{ ...entry, dmg: '999' }] }, 'hard')).toBe(chips.includes('attack') || chips.includes('multi') ? false : true)
    expect(gradeAnswer(f, { random: false, entries: [{ chips: chips.split('+') }] }, 'medium')).toBe(true)
  })
})

describe('bosses with minions', () => {
  it('The Kin has two followers and the priest; Queen has her Amalgam', async () => {
    const { ENCOUNTERS, slotNames } = await import('../data/encounters.js')
    const names = (id) => ENCOUNTERS.find((x) => x.id === id).options[0].flatMap(slotNames)
    expect(names('OG-the-kin')).toEqual(['Kin Follower', 'Kin Follower', 'Kin Priest'])
    expect(names('GL-queen')).toEqual(['Queen', 'Torch Head Amalgam'])
    expect(ENCOUNTERS.find((x) => x.id === 'OG-the-kin').type).toBe('Boss')
    expect(ENCOUNTERS.some((x) => /kin-follower|torch-head/.test(x.id))).toBe(false)
    expect(enemyPool(DEFAULT_SETTINGS).some((e) => e.type === 'Minion')).toBe(false)
  })
})

describe('fight openers', () => {
  it('Dense Vegetation Wrigglers alternate Nasty Bite / Wriggle', async () => {
    const { ENCOUNTERS } = await import('../data/encounters.js')
    const { lineUp } = await import('./game.js')
    const { openers } = await import('./pattern.js')
    const dv = ENCOUNTERS.find((x) => x.id === 'OG-dense-vegetation')
    expect(lineUp(dv, createRng('x')).map((e) => openers(e).join('|'))).toEqual(['Nasty Bite', 'Wriggle', 'Nasty Bite', 'Wriggle'])
  })
  it('Punch Off constructs start missing 2-10 HP', async () => {
    const { createPredictRound, encounterPool } = await import('./game.js')
    const pool = encounterPool(DEFAULT_SETTINGS).filter((x) => x.id === 'UD-punch-off')
    for (let i = 0; i < 20; i++) {
      for (const f of createPredictRound(`p${i}`, DEFAULT_SETTINGS, pool).foes) {
        expect(f.maxHp - f.hp).toBeGreaterThanOrEqual(2)
        expect(f.maxHp - f.hp).toBeLessThanOrEqual(10)
      }
    }
  })
})

describe('staggered groups', () => {
  it('each next enemy opens with the following move in the order', async () => {
    const { ENCOUNTERS, STAGGER } = await import('../data/encounters.js')
    const { lineUp } = await import('./game.js')
    const { openers } = await import('./pattern.js')
    for (const name of ['Two-Tailed Rats', 'Many Corpse Slugs', 'Decimillipede']) {
      const x = ENCOUNTERS.find((e) => e.name === name)
      const order = STAGGER[name]
      for (let i = 0; i < 10; i++) {
        const starts = lineUp(x, createRng(`${name}${i}`)).map((e) => openers(e)[0])
        const k = order.indexOf(starts[0])
        expect(starts).toEqual(starts.map((_, j) => order[(k + j) % order.length]))
      }
    }
    const many = ENCOUNTERS.find((e) => e.name === 'Many Scrolls of Biting')
    expect(openers(lineUp(many, createRng('s'))[3])).toEqual(['More Teeth'])
  })
})

describe('phase fights', () => {
  it('every phase fight builds and has a turn to predict', async () => {
    const { ENCOUNTERS } = await import('../data/encounters.js')
    const { createPredictRound } = await import('./game.js')
    const phases = ENCOUNTERS.filter((x) => x.phase)
    expect(phases.length).toBeGreaterThan(10)
    for (const x of phases) {
      for (let i = 0; i < 5; i++) {
        const r = createPredictRound(`${x.id}${i}`, DEFAULT_SETTINGS, [x])
        for (const f of r.foes) {
          expect(f.current?.move, `${x.name} ${f.enemy.key} turn ${r.turn}`).toBeTruthy()
          expect(f.next.move, `${x.name} ${f.enemy.key} next`).toBeTruthy()
        }
      }
    }
  })
  it('Queen with the Amalgam dead enrages, then cycles', () => {
    const q = ENEMIES.find((e) => e.key === 'Queen (Amalgam dead)')
    expect(runPattern(q, createRng('q'), 5)).toEqual(['Enrage', 'Off with Your Head', 'Execution', 'Enrage', 'Off with Your Head'])
  })
  it('Test Subject phase 2 gains a hit each Multi-Claw', () => {
    const t = ENEMIES.find((e) => e.key === 'Test Subject (Phase 2)')
    expect(computeIntents(t, ['Multi-Claw', 'Multi-Claw', 'Multi-Claw'], { asc: 0 }).map((i) => i.hits)).toEqual([3, 4, 5])
  })
  it('variants and minions are not Guess answers, and the setting hides phase fights', async () => {
    const { encounterPool } = await import('./game.js')
    expect(enemyPool(DEFAULT_SETTINGS).some((e) => e.variant || e.type === 'Minion')).toBe(false)
    expect(encounterPool({ ...DEFAULT_SETTINGS, phases: false }).some((x) => x.phase)).toBe(false)
  })
})

describe('summons and stuns', () => {
  const round = async (id, seed) => {
    const { ENCOUNTERS } = await import('../data/encounters.js')
    const { createPredictRound } = await import('./game.js')
    return createPredictRound(seed, DEFAULT_SETTINGS, [ENCOUNTERS.find((x) => x.id === id)])
  }
  it('Fabricator has the bots its earlier moves summoned', async () => {
    for (let i = 0; i < 30; i++) {
      const r = await round('GL-fabricator', `f${i}`)
      const fab = r.foes[0]
      const made = fab.intents.slice(0, r.turn - 1).reduce((n, x) => n + (x.move === 'Fabricate' ? 2 : x.move === 'Fabricating Strike' ? 1 : 0), 0)
      expect(r.foes.length - 1).toBe(made)
      if (made >= 3) expect(fab.current.move).toBe('Disintegrate')
    }
  })
  it('Ovicopter eggs appear the turn after Lay Eggs, then hatch', async () => {
    for (let i = 0; i < 20; i++) {
      const r = await round('HV-ovicopter', `o${i}`)
      const eggs = r.foes.slice(1)
      expect(eggs.length).toBe(r.turn >= 2 ? 3 : 0)
      for (const e of eggs) {
        expect(e.current.move).toBe(r.turn === 2 ? 'Hatch' : 'Nibble')
        expect(e.enemy.name).toBe(r.turn === 2 ? 'Tough Egg' : 'Hatchling')
        if (r.turn > 2) expect(e.hp).toBeGreaterThanOrEqual(19)
      }
    }
  })
  it('Bowlbug (Rock) can only be stunned from turn 3, never twice in a row', () => {
    const rock = ENEMIES.find((e) => e.key === 'Bowlbug (Rock)')
    let dizzy = 0
    for (let i = 0; i < 200; i++) {
      const seq = runPattern(rock, createRng(`r${i}`), 8)
      expect(seq.slice(0, 2)).toEqual(['Headbutt', 'Headbutt'])
      for (let t = 1; t < seq.length; t++) expect(seq[t] === 'Dizzy' && seq[t - 1] === 'Dizzy').toBe(false)
      if (seq[2] === 'Dizzy') dizzy++
    }
    expect(dizzy).toBeGreaterThan(70)
    expect(dizzy).toBeLessThan(130)
  })
  it('phase fights start a few turns in and with the HP their phase needs', () => {
    const pool = encounterPool(DEFAULT_SETTINGS)
    const beast = pool.find((x) => x.name === 'Ceremonial Beast: Plow broken')
    const frog = pool.find((x) => x.phase && /Frog Knight/.test(x.name))
    for (let i = 0; i < 50; i++) {
      const r = createPredictRound(`p${i}`, DEFAULT_SETTINGS, [beast])
      expect(r.turnOffset).toBeGreaterThanOrEqual(2)
      expect(r.foes[0].hp).toBeLessThanOrEqual(150)
      expect(r.foes[0].hp).toBeGreaterThan(100)
      const f = createPredictRound(`q${i}`, DEFAULT_SETTINGS, [frog])
      expect(f.foes[0].hp).toBeLessThan(f.foes[0].maxHp / 2)
    }
    const normal = createPredictRound('n', DEFAULT_SETTINGS, [pool.find((x) => !x.phase)])
    expect(normal.turnOffset).toBe(0)
  })
})
