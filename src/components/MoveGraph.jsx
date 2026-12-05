import { displayGraph } from '../lib/pattern.js'
import { randomLine } from '../lib/lineChart.js'

const NODE_R = 32
const GAP = 104 // centre to centre
const ROW_H = 2 * NODE_R + 62
const LEFT = 20

/** Splits a move name over at most two lines so it fits in a node. */
function nameLines(name) {
  const words = name.split(' ')
  if (words.length > 2) {
    const h = Math.ceil(words.length / 2)
    return [words.slice(0, h).join(' '), words.slice(h).join(' ')]
  }
  return words.length === 2 && name.length > 10 ? words : [name]
}

/** Follows a fixed pattern from one start: the moves in order, and where it loops back to (index) or null if it leaves. */
function walk(graph, id) {
  const path = []
  const at = {}
  while (id != null && at[id] == null) {
    at[id] = path.length
    path.push(id)
    id = graph.nodes[id].out[0]?.[0]
  }
  return { path, loopTo: id == null ? null : at[id] }
}

function Node({ x, y, name }) {
  const lines = nameLines(name)
  return (
    <g className="graph-node">
      <circle cx={x} cy={y} r={NODE_R} />
      {lines.map((l, i) => (
        <text key={i} x={x} y={y + (i - (lines.length - 1) / 2) * 12} textAnchor="middle" dominantBaseline="middle">
          {l}
        </text>
      ))}
    </g>
  )
}

/** One left-to-right row of moves, ending in a curled arrow back to where the cycle restarts. */
function Row({ graph, path, loopTo, x0, y }) {
  const xs = path.map((_, i) => x0 + i * GAP)
  const last = xs[xs.length - 1]
  const parts = []
  for (let i = 0; i + 1 < path.length; i++) {
    parts.push(<path key={`a${i}`} className="graph-line" d={`M ${xs[i] + NODE_R} ${y} L ${xs[i + 1] - NODE_R - 3} ${y}`} markerEnd="url(#arrow)" />)
  }
  if (loopTo == null) {
    parts.push(<path key="end" className="graph-line" d={`M ${last + NODE_R} ${y} L ${last + NODE_R + 26} ${y}`} markerEnd="url(#arrow)" />)
    parts.push(<text key="left" x={last + NODE_R + 34} y={y} dominantBaseline="middle" className="graph-end">leaves</text>)
  } else if (loopTo === path.length - 1) {
    // Repeats the same move: a small curl on its right.
    const sx = last + NODE_R * 0.7
    parts.push(<path key="loop" className="graph-line" d={`M ${sx} ${y - NODE_R * 0.7} C ${last + NODE_R + 40} ${y - 40}, ${last + NODE_R + 40} ${y + 40}, ${sx + 2} ${y + NODE_R * 0.7 + 3}`} markerEnd="url(#arrow)" />)
  } else {
    // Curl out of the last move, run back under the row, and come up into the move the cycle restarts on.
    const tx = xs[loopTo]
    const by = y + NODE_R + 26
    parts.push(
      <path
        key="loop"
        className="graph-line loop"
        d={`M ${last + NODE_R} ${y} C ${last + NODE_R + 30} ${y}, ${last + NODE_R + 26} ${by}, ${last} ${by} L ${tx + 14} ${by} Q ${tx} ${by}, ${tx} ${y + NODE_R + 4}`}
        markerEnd="url(#arrow)"
      />,
    )
  }
  return (
    <g>
      {parts}
      {path.map((id, i) => <Node key={id} x={xs[i]} y={y} name={graph.nodes[id].m} />)}
    </g>
  )
}

/** A fixed pattern drawn as a line of moves; several possible starts fork into one row each. */
function LineGraph({ graph }) {
  const rows = graph.start.map(([id, p]) => ({ ...walk(graph, id), p }))
  const fork = rows.length > 1
  const x0 = LEFT + NODE_R + (fork ? 96 : 0)
  const longest = Math.max(...rows.map((r) => r.path.length))
  const width = x0 + (longest - 1) * GAP + NODE_R + 80
  const top = NODE_R + 8
  const height = top + rows.length * ROW_H - 20
  const ys = rows.map((_, i) => top + i * ROW_H)
  const midY = (ys[0] + ys[ys.length - 1]) / 2
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="line-graph">
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" />
        </marker>
      </defs>
      {fork && (
        <g>
          <rect x={LEFT} y={midY - 14} width={48} height={28} rx={14} className="graph-start" />
          <text x={LEFT + 24} y={midY} textAnchor="middle" dominantBaseline="middle" className="graph-start-text">start</text>
          {rows.map((r, i) => (
            <g key={i}>
              <path className="graph-line" d={`M ${LEFT + 48} ${midY} C ${LEFT + 72} ${midY}, ${LEFT + 66} ${ys[i]}, ${x0 - NODE_R - 3} ${ys[i]}`} markerEnd="url(#arrow)" />
              <text x={x0 - NODE_R - 16} y={ys[i] - 8} textAnchor="middle" className="graph-edge-label">{Math.round(100 * r.p)}%</text>
            </g>
          ))}
        </g>
      )}
      {rows.map((r, i) => <Row key={i} graph={graph} path={r.path} loopTo={r.loopTo} x0={x0} y={ys[i]} />)}
    </svg>
  )
}

const Arrowhead = () => (
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" />
    </marker>
  </defs>
)

const OPT_H = 24

/** A random pattern as one line: plain moves are circles, a random step is a "pick one" box listing the chances. */
function PickLine({ line }) {
  const { steps, loopTo } = line
  // Size and place each step.
  const boxes = steps.map((s) => {
    if (s.kind === 'move') return { w: 2 * NODE_R, h: 2 * NODE_R }
    const longest = Math.max(...s.opts.map((o) => o.moves.join(', ').length + (o.then ? o.then.length + 3 : 0)))
    return { w: Math.max(150, longest * 7 + 70), h: 32 + s.opts.length * OPT_H }
  })
  const tallest = Math.max(...boxes.map((b) => b.h))
  const y = tallest / 2 + 10
  let x = LEFT
  const pos = boxes.map((b) => {
    const at = { x, cx: x + b.w / 2 }
    x += b.w + 40
    return at
  })
  const lastI = steps.length - 1
  const right = pos[lastI].x + boxes[lastI].w
  const by = y + tallest / 2 + 22
  const width = right + 70
  const height = by + 14
  const parts = []
  for (let i = 0; i < lastI; i++) {
    parts.push(<path key={`a${i}`} className="graph-line" d={`M ${pos[i].x + boxes[i].w} ${y} L ${pos[i + 1].x - 3} ${y}`} markerEnd="url(#arrow)" />)
  }
  if (loopTo == null) {
    parts.push(<path key="end" className="graph-line" d={`M ${right} ${y} L ${right + 26} ${y}`} markerEnd="url(#arrow)" />)
  } else {
    const tx = pos[loopTo].cx
    const ty = y + boxes[loopTo].h / 2 + 4
    const lx = pos[lastI].cx
    parts.push(
      <path
        key="loop"
        className="graph-line loop"
        d={`M ${right} ${y} C ${right + 30} ${y}, ${right + 26} ${by}, ${Math.max(lx, tx + 14)} ${by} L ${tx + 14} ${by} Q ${tx} ${by}, ${tx} ${ty}`}
        markerEnd="url(#arrow)"
      />,
    )
  }
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="line-graph">
      <Arrowhead />
      {parts}
      {steps.map((s, i) => {
        if (s.kind === 'move') return <Node key={i} x={pos[i].cx} y={y} name={s.m} />
        const b = boxes[i]
        const top = y - b.h / 2
        return (
          <g key={i} className="pick-box">
            <rect x={pos[i].x} y={top} width={b.w} height={b.h} rx={14} className="graph-start" />
            <text x={pos[i].cx} y={top + 15} textAnchor="middle" className="graph-end">{s.label || 'pick one'}</text>
            {s.opts.map((o, j) => (
              <g key={j}>
                <text x={pos[i].x + 12} y={top + 36 + j * OPT_H} className="pick-opt">
                  {o.moves.join(', ')}
                  {o.then && <tspan className="graph-end"> ({o.then})</tspan>}
                </text>
                <text x={pos[i].x + b.w - 12} y={top + 36 + j * OPT_H} textAnchor="end" className="graph-edge-label">
                  {Math.round(100 * o.p)}%
                </text>
              </g>
            ))}
          </g>
        )
      })}
    </svg>
  )
}

/** The enemy's move pattern: a line of moves that loops, with "pick one" boxes where chance decides. */
export default function MoveGraph({ enemy }) {
  const graph = displayGraph(enemy)
  const fixed = Object.values(graph.nodes).every((n) => n.out.length <= 1)
  const line = fixed ? null : randomLine(enemy, graph)
  return (
    <div className="move-graph">
      <div className="line-graph-wrap">{fixed ? <LineGraph graph={graph} /> : <PickLine line={line} />}</div>
      {line?.rules.map((r) => <p key={r} className="muted small graph-rule">{r}</p>)}
      {graph.note && <p className="muted small">{graph.note}</p>}
    </div>
  )
}
