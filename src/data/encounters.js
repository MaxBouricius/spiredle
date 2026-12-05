// Fights you can meet in a run, from the act pages of https://slaythespire.wiki.gg/ (Slay the Spire 2).
// A slot is an enemy name, { any: [names] } for one random pick (picks from the same list never repeat within a
// fight), or { e: name, start: move | [moves] } when the wiki gives that enemy's opening move in this fight.
// `hurt: [lo, hi]` on a slot makes that enemy start missing that much HP.
// `options` lists alternative line-ups (one is chosen). Fights in STAGGER give each copy of the same enemy a
// different opening move (from its usual openers) unless a slot names one. Minions summoned mid-fight are left out; minions present from turn 1 are in GROUPS.
import { ENEMIES } from './enemies.js'

const MED = { any: ['Leaf Slime (M)', 'Twig Slime (M)'] }
const RAIDER = { any: ['Axe Raider', 'Assassin Raider', 'Brute Raider', 'Crossbow Raider', 'Tracker Raider'] }
const WORKER = { any: ['Bowlbug (Egg)', 'Bowlbug (Silk)', 'Bowlbug (Nectar)'] }

const EXO = [
  { e: 'Exoskeleton', start: 'Skitter' },
  { e: 'Exoskeleton', start: 'Mandibles' },
  { e: 'Exoskeleton', start: 'Enrage' },
  { e: 'Exoskeleton', start: ['Skitter', 'Mandibles'] },
]

// Staggered groups: the first enemy opens with a random move from this list, each next one with the move after it
// (wrapping). Source: the STS2 Reference spreadsheet. Slots that name a start (like the 4th scroll) are skipped.
const SLUG_ORDER = ['Whip Slap', 'Glomp', 'Goop']
const SCROLL_ORDER = ['Chomp', 'Chew', 'More Teeth']
export const STAGGER = {
  'Corpse Slugs': SLUG_ORDER,
  'Many Corpse Slugs': SLUG_ORDER,
  'Two-Tailed Rats': ['Scratch', 'Disease Bite', 'Screech'],
  'Scrolls of Biting': SCROLL_ORDER,
  'Many Scrolls of Biting': SCROLL_ORDER,
  Decimillipede: ['Writhe', 'Bulk', 'Outgas'],
  'Decimillipede: Segment reviving': ['Writhe', 'Bulk', 'Outgas'],
}

const HALLWAY = [
  // Overgrowth
  ['OG', 'Easy', 'A Lone Nibbit', [{ e: 'Nibbit', start: 'Butt' }]],
  ['OG', 'Easy', 'Group of Slimes', ['Leaf Slime (S)', MED, 'Twig Slime (S)']],
  ['OG', 'Easy', 'Shrinker Beetle', ['Shrinker Beetle']],
  ['OG', 'Easy', 'Fuzzy Wurm Crawler', ['Fuzzy Wurm Crawler']],
  ['OG', 'Normal', 'Inklets', [{ e: 'Inklet', start: 'Jab' }, { e: 'Inklet', start: 'Whirlwind' }, { e: 'Inklet', start: 'Jab' }]],
  ['OG', 'Normal', 'Mawler', ['Mawler']],
  ['OG', 'Normal', 'A Pair of Nibbits', [{ e: 'Nibbit', start: 'Hesitant Slice' }, { e: 'Nibbit', start: 'Hiss' }]],
  ['OG', 'Normal', 'Ruby Raiders', [RAIDER, RAIDER, RAIDER]],
  ['OG', 'Normal', 'Swarm of Slimes', ['Leaf Slime (M)', 'Twig Slime (M)', 'Leaf Slime (S)', 'Twig Slime (S)']],
  ['OG', 'Normal', 'Shroom and Slime', [MED, 'Flyconid']],
  ['OG', 'Normal', 'Overgrowth Flora', ['Snapping Jaxfruit', 'Flyconid']],
  ['OG', 'Normal', 'Fogmog', ['Fogmog']],
  ['OG', 'Normal', 'Cubex Construct', ['Cubex Construct']],
  ['OG', 'Normal', 'Vine Shambler', ['Vine Shambler']],
  ['OG', 'Normal', 'Overgrowth Crawlers', ['Shrinker Beetle', 'Fuzzy Wurm Crawler']],
  ['OG', 'Normal', 'Strangler and Friend', null, [['Snapping Jaxfruit', 'Slithering Strangler'], [MED, 'Slithering Strangler'], ['Leaf Slime (S)', 'Twig Slime (S)', 'Slithering Strangler']]],
  // Odd-numbered Wrigglers open with Nasty Bite, even-numbered ones with Wriggle.
  ['OG', 'Event', 'Dense Vegetation', ['Nasty Bite', 'Wriggle', 'Nasty Bite', 'Wriggle'].map((start) => ({ e: 'Wriggler', start }))],
  // Underdocks
  ['UD', 'Easy', 'Corpse Slugs', ['Corpse Slug', 'Corpse Slug']],
  ['UD', 'Easy', 'Seapunk', ['Seapunk']],
  ['UD', 'Easy', 'Sludge Spinner', ['Sludge Spinner']],
  ['UD', 'Easy', 'Toadpoles', [{ e: 'Toadpole', start: 'Spiken' }, { e: 'Toadpole', start: 'Whirl' }]],
  ['UD', 'Normal', 'Many Corpse Slugs', ['Corpse Slug', 'Corpse Slug', 'Corpse Slug']],
  ['UD', 'Normal', 'Cultists', ['Calcified Cultist', 'Damp Cultist']],
  ['UD', 'Normal', 'Living Fog', ['Living Fog']],
  ['UD', 'Normal', 'Fossil Stalker', ['Fossil Stalker']],
  ['UD', 'Normal', 'Two Gremlins in a Trenchcoat', ['Gremlin Merc']],
  ['UD', 'Normal', 'Haunted Ship', ['Haunted Ship']],
  ['UD', 'Normal', 'Punch Construct', ['Punch Construct']],
  ['UD', 'Normal', 'Sewer Clam', ['Sewer Clam']],
  ['UD', 'Normal', 'Underdocks Wildlife', ['Calcified Cultist', 'Seapunk']],
  ['UD', 'Normal', 'Two-Tailed Rats', ['Two-Tailed Rat', 'Two-Tailed Rat', 'Two-Tailed Rat']],
  // Each Punch Construct starts missing some HP (wiki: 2-9, spreadsheet: 2-10); the first opens with Fast Punch.
  ['UD', 'Event', 'Punch Off', [{ e: 'Punch Construct', start: 'Fast Punch', hurt: [2, 10] }, { e: 'Punch Construct', start: 'READY', hurt: [2, 10] }]],
  // Hive
  ['HV', 'Easy', 'Bowlbugs', ['Bowlbug (Rock)', { any: ['Bowlbug (Egg)', 'Bowlbug (Nectar)'] }]],
  ['HV', 'Easy', 'Exoskeletons', EXO.slice(0, 3)],
  ['HV', 'Easy', 'Thieving Hopper', ['Thieving Hopper']],
  ['HV', 'Easy', 'Tunneler', ['Tunneler']],
  ['HV', 'Normal', 'Bowlbug Swarm', ['Bowlbug (Rock)', WORKER, WORKER]],
  ['HV', 'Normal', 'An Automaton Pair', [{ e: 'Chomper', start: 'Clamp' }, { e: 'Chomper', start: 'Screech' }]],
  ['HV', 'Normal', 'Many Exoskeletons', EXO],
  ['HV', 'Normal', 'Hunter Killer', ['Hunter Killer']],
  ['HV', 'Normal', 'Louse Progenitor', ['Louse Progenitor']],
  ['HV', 'Normal', 'Mass of Mytes', [{ e: 'Myte', start: 'Toxic Cornucopia' }, { e: 'Myte', start: 'Suck' }]],
  ['HV', 'Normal', 'Ovicopter', ['Ovicopter']],
  ['HV', 'Normal', 'Slumber Party', ['Bowlbug (Rock)', 'Bowlbug (Silk)', 'Slumbering Beetle']],
  ['HV', 'Normal', 'Spiny Toad', ['Spiny Toad']],
  ['HV', 'Normal', 'The Obscura', ['The Obscura']],
  // Glory
  ['GL', 'Easy', 'Devoted Sculptor', ['Devoted Sculptor']],
  ['GL', 'Easy', 'Scrolls of Biting', ['Scroll of Biting', 'Scroll of Biting', 'Scroll of Biting']],
  ['GL', 'Easy', 'Turret Operator', ['Living Shield', 'Turret Operator']],
  ['GL', 'Normal', 'Axebot', ['Axebot']],
  ['GL', 'Normal', 'Construct Menagerie', ['Punch Construct', 'Cubex Construct', 'Cubex Construct']],
  ['GL', 'Normal', 'Fabricator', ['Fabricator']],
  ['GL', 'Normal', 'Frog Knight', ['Frog Knight']],
  ['GL', 'Normal', 'A Lone Globe Head', ['Globe Head']],
  ['GL', 'Normal', 'Owl Magistrate', ['Owl Magistrate']],
  ['GL', 'Normal', 'Many Scrolls of Biting', ['Scroll of Biting', 'Scroll of Biting', 'Scroll of Biting', { e: 'Scroll of Biting', start: 'More Teeth' }]],
  ['GL', 'Normal', 'Slimed Berserker', ['Slimed Berserker']],
  ['GL', 'Normal', 'Lost and Forgotten', ['The Lost', 'The Forgotten']],
]

// Elites and bosses fight alone, except these groups.
const GROUPS = {
  'Knight Gang': ['Flail Knight', 'Spectral Knight', 'Magi Knight'],
  'Kaiser Crab': ['Crusher', 'Rocket'],
  'Phantasmal Gardener': ['Flail', 'Bite', 'Lash', 'Enlarge'].map((start) => ({ e: 'Phantasmal Gardener', start })),
  Decimillipede: ['Decimillipede', 'Decimillipede', 'Decimillipede'],
  // Bosses that start the fight with minions (Minion-type enemies only appear inside these fights).
  'The Kin': [{ e: 'Kin Follower', start: 'Quick Slash' }, { e: 'Kin Follower', start: 'Power Dance' }, 'Kin Priest'],
  Queen: ['Queen', 'Torch Head Amalgam'],
}

const byName = Object.fromEntries(ENEMIES.map((e) => [e.key, e]))
const big = []
const grouped = new Set(Object.values(GROUPS).flat().map((x) => x.e || x))
for (const e of ENEMIES) {
  if (e.type === 'Normal' || e.type === 'Minion' || e.variant || grouped.has(e.name)) continue
  for (const act of e.acts) big.push([act, e.type, e.name, [e.name]])
}
for (const [name, members] of Object.entries(GROUPS)) {
  // The group's act and type come from its leader (the first non-minion).
  const first = members.map((m) => byName[m.e || m]).find((e) => e.type !== 'Minion')
  for (const act of first.acts) big.push([act, first.type, name, members])
}

// Phase fights: states that need damage, a death or a summon, which normal fights never reach. Each is
// [act, kind, fight name, phase label, line-up, first fight turn of the phase [lo, hi] (default 3-5)]. Slots use "Name (Variant)" for the variants in enemies.js.
const PHASES = [
  ['OG', 'Normal', 'Fogmog', 'Eye summoned', ['Fogmog (Eye out)', 'Eye With Teeth'], [2, 2]],
  ['OG', 'Elite', 'Phrog Parasite', 'Parasite dead', ['Nasty Bite', 'Wriggle', 'Nasty Bite', 'Wriggle'].map((start) => ({ e: 'Wriggler (From Phrog)', start }))],
  ['OG', 'Boss', 'Ceremonial Beast', 'Plow broken', ['Ceremonial Beast (Plowed)']],
  ['UD', 'Normal', 'Two Gremlins in a Trenchcoat', 'Merc dead', ['Fat Gremlin', 'Sneaky Gremlin']],
  ['UD', 'Elite', 'Terror Eel', 'Shriek', ['Terror Eel (Shrieked)']],
  ['UD', 'Boss', 'Lagavulin Matriarch', 'Woken early', ['Lagavulin Matriarch (Woken early)'], [2, 3]],
  ['UD', 'Boss', 'Waterfall Giant', 'Killed', ['Waterfall Giant (Killed)']],
  ['HV', 'Normal', 'Slumber Party', 'Beetle woken early', ['Bowlbug (Rock)', 'Bowlbug (Silk)', 'Slumbering Beetle (Woken early)'], [2, 3]],
  ['HV', 'Easy', 'Tunneler', 'Block broken', ['Tunneler (Block broken)']],
  ['HV', 'Elite', 'Decimillipede', 'Segment reviving', ['Decimillipede', 'Decimillipede', 'Decimillipede (Reattaching)']],
  ['HV', 'Normal', 'The Obscura', 'Parafright summoned', ['The Obscura (Parafright out)', 'Parafright'], [2, 2]],
  ['GL', 'Easy', 'Turret Operator', 'Operator dead', ['Living Shield (Operator dead)']],
  ['GL', 'Normal', 'Axebot', 'Restocked', ['Axebot (Restocked)']],
  ['GL', 'Normal', 'Frog Knight', 'Below half HP', ['Frog Knight (Below half HP)']],
  ['GL', 'Boss', 'Queen', 'Amalgam dead', ['Queen (Amalgam dead)']],
  ['GL', 'Boss', 'Test Subject', 'Phase 2', ['Test Subject (Phase 2)']],
  ['GL', 'Boss', 'Test Subject', 'Phase 3', ['Test Subject (Phase 3)']],
]

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-')

export const ENCOUNTERS = [
  ...[...HALLWAY, ...big].map(([act, kind, name, enemies, options]) => ({ act, kind, name, options: options || [enemies] })),
  ...PHASES.map(([act, kind, base, phase, enemies, fromTurn = [3, 5]]) => ({ act, kind, name: `${base}: ${phase}`, phase, fromTurn, options: [enemies] })),
].map((x) => ({
  ...x,
  id: `${x.act}-${slug(x.name)}`,
  type: x.kind === 'Elite' || x.kind === 'Boss' ? x.kind : 'Normal', // matches the enemy-type setting
}))

/** Names of every enemy a slot could be. */
export const slotNames = (slot) => (typeof slot === 'string' ? [slot] : slot.e ? [slot.e] : slot.any)
