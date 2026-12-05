// Turns an enemy's pattern spec into a move graph, and walks that graph to produce a move sequence.
//
// Graph: { start, nodes: { id: { m: moveName, n: next, nr } } }
//   start / n: a node id, a weighted list [[id, weight], ...], or null (the enemy is gone)
//   nr: no-repeat rule for weighted choices out of this node: true (no move twice in a row) or a list of moves

/**
 * A copy of the enemy whose first move is fixed to `start` (a move name, or a list to pick from evenly), for fights
 * where the wiki gives each enemy's opener. Returns the enemy unchanged when start is empty.
 */
export function withStart(enemy, start) {
  if (!start) return enemy
  const starts = [].concat(start)
  const p = enemy.pattern
  let pattern
  if (p.graph) {
    const ids = starts.map((m) => Object.keys(p.graph.nodes).find((id) => p.graph.nodes[id].m === m))
    pattern = { ...p, graph: { ...p.graph, start: ids.length === 1 ? ids[0] : ids.map((id) => [id, 1]) } }
  } else if (p.pick) pattern = { ...p, first: starts.map((m) => [m, 1]) }
  else pattern = { ...p, startAny: starts.map((m) => [m, 1]) }
  return { ...enemy, pattern, start: starts }
}

/** The moves an enemy can open with (after any fixed opening moves). */
export function openers(enemy) {
  const g = buildGraph(enemy)
  if (enemy.pattern.open?.length) return [enemy.pattern.open[0]]
  const st = g.start == null ? [] : typeof g.start === 'string' ? [[g.start, 1]] : g.start
  return [...new Set(st.map(([id]) => g.nodes[id].m))]
}

export function buildGraph(enemy) {
  const p = enemy.pattern
  if (p.graph) return p.graph
  if (p.custom) return customGraphs[p.custom]

  const nodes = {}
  const open = p.open || []
  let entry

  if (p.pick) {
    const options = p.pick.map(([m, w]) => [`p:${m}`, w])
    for (const [m] of p.pick) nodes[`p:${m}`] = { m, n: options, nr: p.noRepeat }
    entry = p.first ? p.first.map(([m, w]) => [`p:${m}`, w]) : options
  } else {
    const cycle = p.cycle || []
    cycle.forEach((m, i) => {
      nodes[`c${i}`] = { m, n: cycle.length ? `c${(i + 1) % cycle.length}` : null }
    })
    if (!cycle.length) entry = null
    else if (p.startAny === true) entry = cycle.map((_, i) => [`c${i}`, 1])
    else if (Array.isArray(p.startAny)) entry = p.startAny.map(([m, w]) => [`c${cycle.indexOf(m)}`, w])
    else entry = 'c0'
  }

  if (!open.length) return { start: entry, nodes }
  open.forEach((m, i) => {
    nodes[`o${i}`] = { m, n: i < open.length - 1 ? `o${i + 1}` : entry, nr: p.noRepeat }
  })
  return { start: 'o0', nodes }
}

// Fabricator summons until it has 4 allies, then uses Disintegrate (allies only die if the player kills them).
const customGraphs = {
  fabricator: {
    start: [['fab', 1], ['strike', 1]],
    nodes: {
      fab: { m: 'Fabricate', n: [['fab', 1], ['strike', 1]] },
      strike: { m: 'Fabricating Strike', n: [['fab', 1], ['strike', 1]] },
      dis: { m: 'Disintegrate', n: 'dis' },
    },
    note: 'Summons bots (Fabricate or Fabricating Strike, 50/50) while it has 2 or fewer allies, otherwise uses Disintegrate.',
  },
}

const customRunners = {
  fabricator(rng, turns) {
    let allies = 0
    const out = []
    for (let t = 0; t < turns; t++) {
      if (allies >= 3) out.push({ move: 'Disintegrate', odds: { Disintegrate: 1 } })
      else {
        const odds = { Fabricate: 0.5, 'Fabricating Strike': 0.5 }
        if (rng.next() < 0.5) {
          out.push({ move: 'Fabricate', odds })
          allies += 2
        } else {
          out.push({ move: 'Fabricating Strike', odds })
          allies += 1
        }
      }
    }
    return out
  },
}

// Picks the next node; also reports the chance of each move at this choice.
function resolve(next, rng, ctx) {
  if (next == null) return { id: null, odds: { '': 1 } }
  const { graph, prevMove, nr, uses, turn, moves } = ctx
  if (typeof next === 'string') return { id: next, odds: { [graph.nodes[next].m]: 1 } }
  let options = next.filter(([id]) => {
    const m = graph.nodes[id].m
    const params = moves[m]?.[1] || {}
    if (params.lim && (uses[m] || 0) >= params.lim) return false
    if (params.minTurn && turn < params.minTurn) return false
    if (prevMove && m === prevMove && (nr === true || (Array.isArray(nr) && nr.includes(m)))) return false
    return true
  })
  if (!options.length) options = next
  const total = options.reduce((s, [, w]) => s + w, 0)
  const odds = {}
  for (const [id, w] of options) {
    const m = graph.nodes[id].m
    odds[m] = (odds[m] || 0) + w / total
  }
  return { id: rng.weighted(options), odds }
}

/**
 * Walks the enemy's move graph for `turns` turns.
 * Returns [{ move, odds }] per turn: move is null once the enemy has left; odds maps each move
 * the enemy could have used that turn (given everything before) to its chance.
 */
export function runPatternDetailed(enemy, rng, turns) {
  if (enemy.pattern.custom) return customRunners[enemy.pattern.custom](rng, turns)
  const graph = buildGraph(enemy)
  const uses = {}
  const out = []
  let step = resolve(graph.start, rng, { graph, uses, turn: 1, moves: enemy.moves })
  for (let turn = 1; turn <= turns; turn++) {
    if (step.id == null) {
      out.push({ move: null, odds: { '': 1 } })
      step = { id: null }
      continue
    }
    const node = graph.nodes[step.id]
    out.push({ move: node.m, odds: step.odds })
    uses[node.m] = (uses[node.m] || 0) + 1
    step = resolve(node.n, rng, { graph, prevMove: node.m, nr: node.nr, uses, turn: turn + 1, moves: enemy.moves })
  }
  return out
}

/** Returns the move names the enemy uses on turns 1..turns (null once it has left the fight). */
export function runPattern(enemy, rng, turns) {
  return runPatternDetailed(enemy, rng, turns).map((t) => t.move)
}

/** True when, after the opening move is chosen, the enemy's moves never depend on chance. */
export function isFixedPattern(enemy) {
  if (enemy.pattern.custom) return false
  const graph = buildGraph(enemy)
  return Object.values(graph.nodes).every((n) => n.n == null || typeof n.n === 'string')
}

/**
 * A simplified graph for display: each edge carries the real chance (no-repeat rules applied), and nodes that
 * behave the same are merged, so a move appears once unless it really leads to different things in different places.
 * Returns { start: [[id, p]], nodes: { id: { m, out: [[id, p]] } }, note }.
 */
const list = (next) => (next == null ? [] : typeof next === 'string' ? [[next, 1]] : next)

/** Each node's outgoing chances with no-repeat rules applied: { id: [[to, p]] }. */
function effectiveEdges(g) {
  const eff = {}
  for (const id of Object.keys(g.nodes)) {
    const node = g.nodes[id]
    let opts = list(node.n)
    const nr = node.nr
    const filtered = opts.filter(([to]) => !(g.nodes[to].m === node.m && (nr === true || (Array.isArray(nr) && nr.includes(node.m)))))
    if (filtered.length) opts = filtered
    const total = opts.reduce((s, [, w]) => s + w, 0)
    eff[id] = opts.map(([to, w]) => [to, w / total])
  }
  return eff
}

/**
 * Moves that can follow `move` on turn `turn + 1`, judged only by what a player sees: the turn number and the
 * current move. Returns null for patterns this can't reason about (custom ones).
 */
export function possibleNext(enemy, turn, move) {
  if (enemy.pattern.custom) return null
  const g = buildGraph(enemy)
  const eff = effectiveEdges(g)
  let at = new Set(list(g.start).map(([id]) => id))
  for (let t = 1; t < turn; t++) {
    const nxt = new Set()
    for (const id of at) for (const [to] of eff[id]) nxt.add(to)
    at = nxt
  }
  const out = new Set()
  for (const id of at) {
    if (g.nodes[id].m !== move) continue
    for (const [to] of eff[id]) {
      const m = g.nodes[to].m
      const minTurn = enemy.moves[m]?.[1]?.minTurn
      if (!minTurn || turn + 1 >= minTurn) out.add(m)
    }
  }
  return [...out]
}

export function displayGraph(enemy) {
  const g = buildGraph(enemy)
  const ids = Object.keys(g.nodes)
  const eff = effectiveEdges(g)
  // Partition refinement: start by move name, split until every class has the same chances into every class.
  let cls = Object.fromEntries(ids.map((id) => [id, g.nodes[id].m]))
  for (let round = 0; round < ids.length + 1; round++) {
    const sig = {}
    for (const id of ids) {
      const dist = {}
      for (const [to, p] of eff[id]) dist[cls[to]] = (dist[cls[to]] || 0) + p
      const key = Object.entries(dist).map(([c, p]) => `${c}:${p.toFixed(4)}`).sort().join('|')
      sig[id] = `${cls[id]}#${key}`
    }
    const names = {}
    for (const id of ids) names[sig[id]] ??= Object.keys(names).length
    const next = Object.fromEntries(ids.map((id) => [id, `k${names[sig[id]]}`]))
    const same = new Set(Object.values(next)).size === new Set(Object.values(cls)).size
    cls = next
    if (same) break
  }
  const nodes = {}
  for (const id of ids) {
    const c = cls[id]
    if (nodes[c]) continue
    const out = {}
    for (const [to, p] of eff[id]) out[cls[to]] = (out[cls[to]] || 0) + p
    nodes[c] = { m: g.nodes[id].m, out: Object.entries(out) }
  }
  const st = {}
  const startList = list(g.start)
  const stTotal = startList.reduce((s, [, w]) => s + w, 0)
  for (const [id, w] of startList) st[cls[id]] = (st[cls[id]] || 0) + w / stTotal
  return { start: Object.entries(st), nodes, note: g.note }
}
