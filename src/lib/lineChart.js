/**
 * Turns a display graph (see displayGraph) into a left-to-right line for the chart:
 * steps are single moves or "pick one" boxes, and the line ends by looping back to a step or leaving.
 * Returns { steps: [{ kind: 'move', m } | { kind: 'pick', opts: [{ moves: [m], p }] }], loopTo: index | null }.
 */
export function lineChart(graph) {
  const sig = (dist) => dist.map(([id, p]) => `${id}:${p.toFixed(4)}`).sort().join('|')
  const steps = []
  const seenNode = {} // node id -> step index (plain moves)
  const seenBox = {} // distribution signature -> step index
  // Plays a node and follows single edges until a choice, a repeat or the end.
  const chain = (id, stopAtSeen) => {
    const moves = []
    const visited = new Set()
    while (id != null) {
      if (stopAtSeen && seenNode[id] != null) return { moves, end: { node: id } }
      if (visited.has(id)) return { moves, end: { node: id, inner: true } }
      visited.add(id)
      moves.push(id)
      const out = graph.nodes[id].out
      if (out.length > 1) return { moves, end: { box: out } }
      id = out[0]?.[0] ?? null
    }
    return { moves, end: null }
  }

  let next = graph.start.length > 1 ? { box: graph.start } : { node: graph.start[0]?.[0] }
  for (let guard = 0; guard < 50 && next; guard++) {
    if (next.node != null) {
      if (seenNode[next.node] != null) return { steps, loopTo: seenNode[next.node] }
      const c = chain(next.node, true)
      for (const id of c.moves) {
        seenNode[id] = steps.length
        steps.push({ kind: 'move', m: graph.nodes[id].m })
      }
      next = c.end
      continue
    }
    const key = sig(next.box)
    if (seenBox[key] != null) return { steps, loopTo: seenBox[key] }
    seenBox[key] = steps.length
    const opts = next.box.map(([id, p]) => ({ p, ...chain(id, false) }))
    const endKey = (e) => (e == null ? 'leave' : e.box ? `b:${sig(e.box)}` : `n:${e.node}`)
    const sameEnd = opts.every((o) => endKey(o.end) === endKey(opts[0].end) && !o.end?.inner)
    // Moves every option finishes with go after the box.
    let tail = []
    if (sameEnd) {
      while (opts.every((o) => o.moves.length > tail.length + 1)) {
        const id = opts[0].moves[opts[0].moves.length - 1 - tail.length]
        if (!opts.every((o) => o.moves[o.moves.length - 1 - tail.length] === id)) break
        tail.unshift(id)
      }
    }
    steps.push({
      kind: 'pick',
      label: steps.length === 0 && graph.start.length > 1 ? 'start' : undefined,
      opts: opts.map((o) => ({
        p: o.p,
        moves: o.moves.slice(0, o.moves.length - tail.length).map((id) => graph.nodes[id].m),
        // An option that doesn't rejoin the others says where it goes.
        then: sameEnd ? undefined : o.end == null ? 'leaves' : o.end.inner ? 'repeats' : 'see chart',
      })),
    })
    for (const id of tail) steps.push({ kind: 'move', m: graph.nodes[id].m })
    if (!sameEnd) return { steps, loopTo: null, split: true }
    next = opts[0].end
  }
  return { steps, loopTo: null }
}

const pct = (opts) => {
  const total = opts.reduce((s, [, w]) => s + w, 0)
  return opts.map(([m, w]) => ({ moves: [m], p: w / total }))
}

/**
 * The line chart for a random enemy. "Pick one each turn" enemies get one box with their base chances and their
 * rules written underneath; other random graphs are laid out by lineChart.
 * Returns { steps, loopTo, rules: [string] }.
 */
export function randomLine(enemy, graph) {
  const p = enemy.pattern
  if (!p.pick) return { ...lineChart(graph), rules: [] }
  const steps = (p.open || []).map((m) => ({ kind: 'move', m }))
  if (p.first?.length === 1) steps.push({ kind: 'move', m: p.first[0][0] })
  else if (p.first) steps.push({ kind: 'pick', opts: pct(p.first), label: 'first turn' })
  const loopTo = steps.length
  steps.push({ kind: 'pick', opts: pct(p.pick), label: 'pick one each turn' })
  const rules = []
  if (p.noRepeat === true) rules.push('never the same move twice in a row')
  else if (p.noRepeat) rules.push(`never ${p.noRepeat.join(' or ')} twice in a row`)
  for (const [m, [, params]] of Object.entries(enemy.moves)) {
    if (!params) continue
    if (params.lim && params.minTurn) rules.push(`${m}: at most ${params.lim === 1 ? 'once' : `${params.lim} times`}, not before turn ${params.minTurn}`)
    else if (params.lim) rules.push(`${m}: at most ${params.lim === 1 ? 'once' : `${params.lim} times`}`)
    else if (params.minTurn) rules.push(`${m}: not before turn ${params.minTurn}`)
  }
  return { steps, loopTo, rules }
}
