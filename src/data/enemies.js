// Slay the Spire 2 enemy data for Spiredle.
// Source: https://slaythespire.wiki.gg/ (Module:Enemies/StS2 data and each enemy's Pattern section).
//
// Move format: [icons, params]
//   icons: A1..A5 attack tiers, D defend, B buff, Db debuff, DbS strong debuff, S status card,
//          CD card debuff, Su summon, St stunned, Sl asleep, E escape, H heal, DB death blow
//   params:
//     d: damage per hit       -> 12 | [base, asc] | [base, asc, ascLevel]   (asc level defaults to 9)
//     h: hit count            -> 3  | [base, asc]                         (asc level 9)
//     b: block                -> 5  | [base, asc] | [base, asc, ascLevel] (asc level defaults to 9)
//     s: strength gained      -> 2  | [base, asc]
//     r: ritual gained (strength at end of each later turn)
//     v: vigor gained (added to the next attack, then spent)
//     inc: damage added after each use
//     fx: other effect text
//     lim: max uses per fight, minTurn: earliest turn (1-based) the move can be picked
//
// Pattern format (see lib/pattern.js):
//   { cycle: [...], open: [...], startAny: true | [[move, weight], ...] }
//   { pick: [[move, weight], ...], open: [...], first: [[move, weight]], noRepeat: true | [moves] }
//   { graph: { start, nodes: { id: { m: move, n: nextId | [[nextId, weight], ...] } } } }
//   { custom: 'name' }  -> handled in lib/pattern.js

export const ACTS = {
  OG: { id: 'OG', name: 'Overgrowth', act: 1 },
  UD: { id: 'UD', name: 'Underdocks', act: 1 },
  HV: { id: 'HV', name: 'Hive', act: 2 },
  GL: { id: 'GL', name: 'Glory', act: 3 },
}

const W = (page) => `https://slaythespire.wiki.gg/wiki/Slay_the_Spire_2:${page.replace(/ /g, '_')}`

const BASE = [
  // ───────────── Overgrowth ─────────────
  {
    name: 'Nibbit', acts: ['OG'], type: 'Normal', hp: [42, 46], ahp: [44, 48], img: 'Nibbit',
    moves: {
      'Butt': ['A3', { d: [12, 13] }],
      'Hesitant Slice': ['A2 D', { d: [6, 7], b: [5, 6, 8] }],
      'Hiss': ['B', { s: [2, 3] }],
    },
    pattern: { cycle: ['Butt', 'Hesitant Slice', 'Hiss'], startAny: [['Butt', 2], ['Hesitant Slice', 1], ['Hiss', 1]] },
  },
  {
    name: 'Leaf Slime (S)', acts: ['OG'], type: 'Normal', hp: [11, 15], ahp: [12, 16], img: 'Leaf Slime (S)', page: 'Slimes',
    moves: {
      'Tackle': ['A1', { d: [3, 4] }],
      'Goop': ['S', { fx: 'Shuffles 1 Slimed into your discard pile.' }],
    },
    pattern: { pick: [['Tackle', 1], ['Goop', 1]], noRepeat: true },
  },
  {
    name: 'Leaf Slime (M)', acts: ['OG'], type: 'Normal', hp: [32, 35], ahp: [33, 36], img: 'Leaf Slime (M)', page: 'Slimes',
    moves: {
      'Clump Shot': ['A2', { d: [8, 9] }],
      'Sticky Shot': ['S', { fx: 'Shuffles 2 Slimed into your discard pile.' }],
    },
    pattern: { cycle: ['Sticky Shot', 'Clump Shot'] },
  },
  {
    name: 'Twig Slime (S)', acts: ['OG'], type: 'Normal', hp: [7, 11], ahp: [8, 12], img: 'Twig Slime (S)', page: 'Slimes',
    moves: { 'Tackle': ['A1', { d: [4, 5] }] },
    pattern: { cycle: ['Tackle'] },
  },
  {
    name: 'Twig Slime (M)', acts: ['OG'], type: 'Normal', hp: [26, 28], ahp: [27, 29], img: 'Twig Slime (M)', page: 'Slimes',
    moves: {
      'Chomp': ['A3', { d: [11, 12] }],
      'Sticky Shot': ['S', { fx: 'Shuffles 1 Slimed into your discard pile.' }],
    },
    pattern: { open: ['Sticky Shot'], pick: [['Chomp', 2], ['Sticky Shot', 1]], noRepeat: ['Sticky Shot'] },
  },
  {
    name: 'Shrinker Beetle', acts: ['OG'], type: 'Normal', hp: [38, 40], ahp: [40, 42], img: 'Shrinker Beetle',
    moves: {
      'Shrinker': ['DbS', { fx: 'Applies Shrink.' }],
      'Chomp': ['A2', { d: [7, 8] }],
      'Stomp': ['A3', { d: [13, 14] }],
    },
    pattern: { open: ['Shrinker'], cycle: ['Chomp', 'Stomp'] },
  },
  {
    name: 'Fuzzy Wurm Crawler', acts: ['OG'], type: 'Normal', hp: [55, 57], ahp: [58, 59], img: 'Fuzzy Wurm Crawler',
    moves: {
      'Acid Goop': ['A1', { d: [4, 6] }],
      'Inhale': ['B', { s: 7 }],
    },
    pattern: { cycle: ['Acid Goop', 'Inhale', 'Acid Goop'] },
  },
  {
    name: 'Inklet', acts: ['OG'], type: 'Normal', hp: [11, 17], ahp: [12, 18], img: 'Inklet', starts: 'Slippery 1',
    moves: {
      'Jab': ['A1', { d: [3, 4] }],
      'Whirlwind': ['A2', { d: [2, 3], h: 3 }],
      'Piercing Gaze': ['A3', { d: [10, 11] }],
    },
    pattern: {
      graph: {
        start: [['jab', 2], ['wp', 1]],
        nodes: {
          jab: { m: 'Jab', n: [['wp', 1], ['pg', 1]] },
          wp: { m: 'Whirlwind', n: 'jab' },
          pg: { m: 'Piercing Gaze', n: 'jab' },
        },
      },
    },
  },
  {
    name: 'Flyconid', acts: ['OG'], type: 'Normal', hp: [47, 49], ahp: [51, 53], img: 'Flyconid',
    moves: {
      'Weakening Spores': ['Db', { fx: 'Applies 2 Vulnerable.' }],
      'Frail Spores': ['A2 Db', { d: [8, 9], fx: 'Applies 2 Frail.' }],
      'Smash': ['A3', { d: [11, 12] }],
    },
    pattern: { first: [['Frail Spores', 2], ['Smash', 1]], pick: [['Weakening Spores', 3], ['Frail Spores', 2], ['Smash', 1]], noRepeat: true },
  },
  {
    name: 'Fogmog', acts: ['OG'], type: 'Normal', hp: [74, 74], ahp: [78, 78], img: 'Fogmog',
    moves: {
      'Illusory Spores': ['Su', { fx: 'Summons an Eye With Teeth.' }],
      'Thwack': ['A2 B', { d: [8, 9], s: 1 }],
      'Headbutt': ['A3', { d: [14, 16] }],
    },
    pattern: {
      graph: {
        start: 'spores',
        nodes: {
          spores: { m: 'Illusory Spores', n: 't1' },
          t1: { m: 'Thwack', n: [['tr', 40], ['hr', 60]] },
          tr: { m: 'Thwack', n: 'h2' },
          h2: { m: 'Headbutt', n: 't1' },
          hr: { m: 'Headbutt', n: 't1' },
        },
      },
    },
  },
  {
    name: 'Mawler', acts: ['OG'], type: 'Normal', hp: [72, 72], ahp: [76, 76], img: 'Mawler',
    moves: {
      'Rip and Tear': ['A3', { d: [14, 16] }],
      'Roar': ['Db', { fx: 'Applies 3 Vulnerable.', lim: 1 }],
      'Claw': ['A2', { d: [4, 5], h: 2 }],
    },
    pattern: { open: ['Claw'], pick: [['Rip and Tear', 1], ['Roar', 1], ['Claw', 1]], noRepeat: true },
  },
  {
    name: 'Snapping Jaxfruit', acts: ['OG'], type: 'Normal', hp: [31, 33], ahp: [34, 36], img: 'Snapping Jaxfruit',
    moves: { 'Energy Orb': ['A1 B', { d: [3, 4], s: 2 }] },
    pattern: { cycle: ['Energy Orb'] },
  },
  {
    name: 'Slithering Strangler', acts: ['OG'], type: 'Normal', hp: [53, 55], ahp: [54, 56], img: 'Slithering Strangler',
    moves: {
      'Constrict': ['Db', { fx: 'Applies 3 Constrict.' }],
      'Thwack': ['A2 D', { d: [7, 8], b: 5 }],
      'Lash': ['A3', { d: [12, 13] }],
    },
    pattern: {
      graph: {
        start: 'c',
        nodes: {
          c: { m: 'Constrict', n: [['t', 1], ['l', 1]] },
          t: { m: 'Thwack', n: 'c' },
          l: { m: 'Lash', n: 'c' },
        },
      },
    },
  },
  {
    name: 'Vine Shambler', acts: ['OG'], type: 'Normal', hp: [61, 61], ahp: [64, 64], img: 'Vine Shambler',
    moves: {
      'Swipe': ['A3', { d: [6, 7], h: 2 }],
      'Grasping Vines': ['A2 CD', { d: [8, 9], fx: 'Applies 1 Tangled.' }],
      'Chomp': ['A3', { d: [16, 18] }],
    },
    pattern: { cycle: ['Swipe', 'Grasping Vines', 'Chomp'] },
  },
  {
    name: 'Cubex Construct', acts: ['OG', 'GL'], type: 'Normal', hp: [65, 65], ahp: [70, 70], img: 'Cubex Construct', starts: 'Artifact 1',
    moves: {
      'Charge Up': ['B', { s: 2 }],
      'Repeater Blast': ['A2 B', { d: [7, 8], s: 2 }],
      'Expel Blast': ['A3', { d: [5, 6], h: 2 }],
    },
    pattern: { open: ['Charge Up'], cycle: ['Repeater Blast', 'Repeater Blast', 'Expel Blast'] },
  },
  {
    name: 'Axe Raider', acts: ['OG'], type: 'Normal', hp: [20, 22], ahp: [21, 23], img: 'Axe Raider', page: 'Ruby Raiders',
    moves: {
      'Swing': ['A2 D', { d: [5, 6], b: [5, 6] }],
      'Big Swing': ['A3', { d: [12, 13] }],
    },
    pattern: { cycle: ['Swing', 'Swing', 'Big Swing'] },
  },
  {
    name: 'Assassin Raider', acts: ['OG'], type: 'Normal', hp: [18, 23], ahp: [19, 24], img: 'Assassin Raider', page: 'Ruby Raiders',
    moves: { 'Killshot': ['A3', { d: [10, 11] }] },
    pattern: { cycle: ['Killshot'] },
  },
  {
    name: 'Brute Raider', acts: ['OG'], type: 'Normal', hp: [30, 33], ahp: [31, 34], img: 'Brute Raider', page: 'Ruby Raiders',
    moves: {
      'Beat': ['A2', { d: [7, 8] }],
      'Clap': ['B', { s: 3 }],
    },
    pattern: { cycle: ['Beat', 'Clap'] },
  },
  {
    name: 'Crossbow Raider', acts: ['OG'], type: 'Normal', hp: [18, 21], ahp: [19, 22], img: 'Crossbow Raider', page: 'Ruby Raiders',
    moves: {
      'Reload': ['D', { b: 3 }],
      'Fire!': ['A3', { d: [14, 16] }],
    },
    pattern: { cycle: ['Reload', 'Fire!'] },
  },
  {
    name: 'Tracker Raider', acts: ['OG'], type: 'Normal', hp: [21, 25], ahp: [22, 26], img: 'Tracker Raider', page: 'Ruby Raiders',
    moves: {
      'Track': ['Db', { fx: 'Applies 2 Frail.' }],
      'Unleash the Hounds': ['A2', { d: 1, h: [8, 9] }],
    },
    pattern: { open: ['Track'], cycle: ['Unleash the Hounds'] },
  },
  {
    name: 'Wriggler', acts: ['OG'], type: 'Normal', hp: [17, 21], ahp: [18, 22], img: 'Wriggler', page: 'Phrog Parasite',
    moves: {
      'Nasty Bite': ['A2', { d: [6, 7] }],
      'Wriggle': ['B S', { s: 2, fx: 'Shuffles 1 Infection into your discard pile.' }],
    },
    pattern: { cycle: ['Nasty Bite', 'Wriggle'], startAny: true },
  },

  // ───────────── Underdocks ─────────────
  {
    name: 'Corpse Slug', acts: ['UD'], type: 'Normal', hp: [25, 27], ahp: [27, 29], img: 'Corpse Slug', starts: 'Ravenous 4 (A9: 5)',
    moves: {
      'Whip Slap': ['A2', { d: 3, h: 2 }],
      'Glomp': ['A2', { d: [8, 9] }],
      'Goop': ['Db', { fx: 'Applies 2 Frail.' }],
    },
    pattern: { cycle: ['Whip Slap', 'Glomp', 'Goop'], startAny: true },
  },
  {
    name: 'Seapunk', acts: ['UD'], type: 'Normal', hp: [44, 46], ahp: [47, 49], img: 'Seapunk',
    moves: {
      'Sea Kick': ['A3', { d: [11, 13] }],
      'Spinning Kick': ['A2', { d: 2, h: 4 }],
      'Bubble Burp': ['B D', { b: [7, 8, 8], s: [1, 2] }],
    },
    pattern: { cycle: ['Sea Kick', 'Spinning Kick', 'Bubble Burp'] },
  },
  {
    name: 'Sludge Spinner', acts: ['UD'], type: 'Normal', hp: [37, 39], ahp: [41, 42], img: 'Sludge Spinner',
    moves: {
      'Oil Spray': ['A2 Db', { d: [8, 9], fx: 'Applies 1 Weak.' }],
      'Slam': ['A3', { d: [11, 12] }],
      'Rage': ['A2 B', { d: [6, 7], s: 3 }],
    },
    pattern: { open: ['Oil Spray'], pick: [['Oil Spray', 1], ['Slam', 1], ['Rage', 1]], noRepeat: true },
  },
  {
    name: 'Toadpole', acts: ['UD'], type: 'Normal', hp: [21, 25], ahp: [22, 26], img: 'Toadpole',
    moves: {
      'Spike Spit': ['A2', { d: [3, 4], h: 3, fx: 'Removes 2 Thorns from self.' }],
      'Whirl': ['A2', { d: [7, 8] }],
      'Spiken': ['B', { fx: 'Gains 2 Thorns.' }],
    },
    pattern: { cycle: ['Whirl', 'Spiken', 'Spike Spit'], startAny: [['Whirl', 1], ['Spiken', 1]] },
  },
  {
    name: 'Calcified Cultist', acts: ['UD'], type: 'Normal', hp: [38, 41], ahp: [39, 42], img: 'Calcified Cultist', page: 'Cultists',
    moves: {
      'Incantation': ['B', { r: 2 }],
      'Dark Strike': ['A2', { d: [9, 11] }],
    },
    pattern: { open: ['Incantation'], cycle: ['Dark Strike'] },
  },
  {
    name: 'Damp Cultist', acts: ['UD'], type: 'Normal', hp: [51, 53], ahp: [52, 54], img: 'Damp Cultist', page: 'Cultists',
    moves: {
      'Incantation': ['B', { r: [5, 6] }],
      'Dark Strike': ['A1', { d: [1, 3] }],
    },
    pattern: { open: ['Incantation'], cycle: ['Dark Strike'] },
  },
  {
    name: 'Living Fog', acts: ['UD'], type: 'Normal', hp: [80, 80], ahp: [82, 82], img: 'Living Fog',
    moves: {
      'Advanced Gas': ['A2 CD', { d: [8, 9], fx: 'Applies 1 Smoggy.' }],
      'Bloat': ['A2 Su', { d: [5, 6], fx: 'Summons 1 Gas Bomb.' }],
      'Super Gas Blast': ['A2', { d: [8, 9] }],
    },
    pattern: { open: ['Advanced Gas'], cycle: ['Bloat', 'Super Gas Blast'] },
  },
  {
    name: 'Fossil Stalker', acts: ['UD'], type: 'Normal', hp: [51, 53], ahp: [54, 56], img: 'Fossil Stalker', starts: 'Suck 3',
    moves: {
      'Latch': ['A3', { d: [12, 14] }],
      'Tackle': ['A2 Db', { d: [9, 11], fx: 'Applies 1 Frail.' }],
      'Lash': ['A2', { d: [3, 4], h: 2 }],
    },
    pattern: { open: ['Latch'], pick: [['Latch', 1], ['Tackle', 1], ['Lash', 1]] },
  },
  {
    name: 'Gremlin Merc', acts: ['UD'], type: 'Normal', hp: [47, 49], ahp: [51, 53], img: 'Gremlin Merc', starts: 'Surprise 1, Thievery 20',
    moves: {
      'Gimme': ['A3', { d: [7, 8, 8], h: 2 }],
      'Double Smash': ['A3 Db', { d: [6, 7, 8], h: 2, fx: 'Applies 2 Weak.' }],
      'Hehe': ['A2 B', { d: [8, 9, 8], s: 2 }],
    },
    pattern: { cycle: ['Gimme', 'Double Smash', 'Hehe'] },
  },
  {
    name: 'Haunted Ship', acts: ['UD'], type: 'Normal', hp: [63, 63], ahp: [67, 67], img: 'Haunted Ship',
    moves: {
      'Haunt': ['S', { fx: 'Shuffles 5 Dazed into your discard pile. Applies 3 Weak.' }],
      'Swipe': ['A3', { d: [13, 14] }],
      'Stomp': ['A3', { d: [4, 5], h: 3 }],
    },
    pattern: { open: ['Haunt'], cycle: ['Swipe', 'Stomp'] },
  },
  {
    name: 'Punch Construct', acts: ['UD', 'GL'], type: 'Normal', hp: [55, 55], ahp: [60, 60], img: 'Punch Construct', starts: 'Artifact 1',
    moves: {
      'READY': ['D', { b: 10 }],
      'Fast Punch': ['A3 Db', { d: [5, 6], h: 2, fx: 'Applies 1 Frail.' }],
      'Strong Punch': ['A3', { d: [14, 16] }],
    },
    pattern: { cycle: ['READY', 'Fast Punch', 'Strong Punch'] },
  },
  {
    name: 'Sewer Clam', acts: ['UD'], type: 'Normal', hp: [56, 56], ahp: [58, 58], img: 'Sewer Clam', starts: 'Plating 8 (A8: 9)',
    moves: {
      'Jet': ['A3', { d: [10, 11] }],
      'Pressurize': ['B', { s: 4 }],
    },
    pattern: { open: ['Jet'], cycle: ['Pressurize', 'Jet'] },
  },
  {
    name: 'Two-Tailed Rat', acts: ['UD'], type: 'Normal', hp: [17, 21], ahp: [18, 22], img: 'Two-Tailed Rat',
    moves: {
      'Scratch': ['A2', { d: [8, 9] }],
      'Disease Bite': ['A2', { d: [6, 7] }],
      'Screech': ['Db', { fx: 'Applies 1 Frail.' }],
      'Call for Backup': ['Su', { fx: 'Summons a new Two-Tailed Rat.', lim: 1, minTurn: 3 }],
    },
    pattern: {
      first: [['Scratch', 1], ['Disease Bite', 1], ['Screech', 1]],
      // Equal odds among allowed moves (spreadsheet); Call for Backup only from its 3rd turn, once.
      pick: [['Scratch', 1], ['Disease Bite', 1], ['Screech', 1], ['Call for Backup', 1]],
      noRepeat: true,
    },
  },

  // ───────────── Hive ─────────────
  {
    name: 'Bowlbug (Rock)', acts: ['HV'], type: 'Normal', hp: [45, 48], ahp: [46, 49], img: 'Bowlbug (Rock)', page: 'Bowlbugs', starts: 'Imbalanced',
    moves: {
      'Headbutt': ['A3', { d: [15, 16] }],
      'Dizzy': ['St', { fx: 'Stunned after its Headbutt was fully blocked. Does nothing.', minTurn: 3 }],
    },
    // Stunned when the player fully blocks a Headbutt. Spiredle has no player, so from turn 3 it's a 50% chance
    // (Max's call), never twice in a row.
    pattern: { open: ['Headbutt'], pick: [['Headbutt', 1], ['Dizzy', 1]], noRepeat: ['Dizzy'] },
  },
  {
    name: 'Bowlbug (Egg)', acts: ['HV'], type: 'Normal', hp: [21, 22], ahp: [23, 24], img: 'Bowlbug (Egg)', page: 'Bowlbugs',
    moves: { 'Bite': ['A2 D', { d: [7, 8], b: [7, 8] }] },
    pattern: { cycle: ['Bite'] },
  },
  {
    name: 'Bowlbug (Silk)', acts: ['HV'], type: 'Normal', hp: [40, 43], ahp: [41, 44], img: 'Bowlbug (Silk)', page: 'Bowlbugs',
    moves: {
      'Thrash': ['A2', { d: [4, 5], h: 2 }],
      'Spin Web': ['Db', { fx: 'Applies 1 Weak.' }],
    },
    // The wiki doesn't state its opener; it lists Thrash first, and that order matches the opener for most enemies.
    pattern: { cycle: ['Thrash', 'Spin Web'] },
  },
  {
    name: 'Bowlbug (Nectar)', acts: ['HV'], type: 'Normal', hp: [35, 38], ahp: [36, 39], img: 'Bowlbug (Nectar)', page: 'Bowlbugs',
    moves: {
      'Thrash': ['A1', { d: 3 }],
      'Buff': ['B', { s: [15, 16] }],
    },
    pattern: { open: ['Thrash', 'Buff'], cycle: ['Thrash'] },
  },
  {
    name: 'Exoskeleton', acts: ['HV'], type: 'Normal', hp: [24, 28], ahp: [25, 29], img: 'Exoskeleton', starts: 'Hard to Kill 9',
    moves: {
      'Skitter': ['A1', { d: 1, h: [3, 4] }],
      'Mandibles': ['A2', { d: [8, 9] }],
      'Enrage': ['B', { s: 2 }],
    },
    pattern: {
      graph: {
        start: [['sk', 1], ['ma', 1], ['en', 1]],
        nodes: {
          sk: { m: 'Skitter', n: 'ma' },
          ma: { m: 'Mandibles', n: 'en' },
          en: { m: 'Enrage', n: [['sk', 1], ['ma', 1]] },
        },
      },
    },
  },
  {
    name: 'Thieving Hopper', acts: ['HV'], type: 'Normal', hp: [79, 79], ahp: [84, 84], img: 'Thieving Hopper', starts: 'Escape Artist 5',
    moves: {
      'Thievery': ['A3 CD', { d: [17, 19], fx: 'Steals a card from your deck.' }],
      'Flutter': ['B', { fx: 'Gains Flutter.' }],
      'Hat Trick': ['A4', { d: [21, 23] }],
      'Nab': ['A3', { d: [14, 16] }],
      'Escape': ['E', { fx: 'Flees the combat with any stolen cards.' }],
    },
    pattern: { open: ['Thievery', 'Flutter', 'Hat Trick', 'Nab', 'Escape'], cycle: [] },
  },
  {
    name: 'Tunneler', acts: ['HV'], type: 'Normal', hp: [87, 87], ahp: [92, 92], img: 'Tunneler',
    moves: {
      'Bite': ['A3', { d: [13, 15] }],
      'Burrow': ['B D', { b: [32, 37, 8], fx: 'Gains Burrowed.' }],
      'Attack from Below': ['A4', { d: [23, 26] }],
      'Emerging Strike': ['St', { fx: 'Stunned. Does nothing.' }],
    },
    pattern: { open: ['Bite', 'Burrow'], cycle: ['Attack from Below'] },
  },
  {
    name: 'Chomper', acts: ['HV'], type: 'Normal', hp: [60, 64], ahp: [63, 67], img: 'Chomper', starts: 'Artifact 2',
    moves: {
      'Clamp': ['A3', { d: [8, 9], h: 2 }],
      'Screech': ['S', { fx: 'Shuffles 3 Dazed into your discard pile.' }],
    },
    pattern: { cycle: ['Clamp', 'Screech'], startAny: true },
  },
  {
    name: 'Hunter Killer', acts: ['HV'], type: 'Normal', hp: [121, 121], ahp: [126, 126], img: 'Hunter Killer',
    moves: {
      'Tenderizing Goop': ['Db', { fx: 'Applies 1 Tender.' }],
      'Bite': ['A3', { d: [17, 19] }],
      'Puncture': ['A4', { d: [7, 8], h: 3 }],
    },
    pattern: { open: ['Tenderizing Goop'], pick: [['Bite', 1], ['Puncture', 2]], noRepeat: ['Bite'] },
  },
  {
    name: 'Louse Progenitor', acts: ['HV'], type: 'Normal', hp: [134, 136], ahp: [138, 141], img: 'Louse Progenitor', starts: 'Curl Up 14 (A8: 18)',
    moves: {
      'Web Cannon': ['A2 Db', { d: [9, 10], fx: 'Applies 2 Frail.' }],
      'Curl and Grow': ['D B', { b: [14, 18, 8], s: 5 }],
      'Pounce': ['A3', { d: [14, 16] }],
    },
    pattern: { cycle: ['Web Cannon', 'Curl and Grow', 'Pounce'] },
  },
  {
    name: 'Myte', acts: ['HV'], type: 'Normal', hp: [61, 67], ahp: [64, 69], img: 'Myte',
    moves: {
      'Toxic Cornucopia': ['S', { fx: 'Adds 2 Toxic to your hand.' }],
      'Bite': ['A3', { d: [13, 15] }],
      'Suck': ['A1 B', { d: [4, 6], s: [2, 3] }],
    },
    pattern: { cycle: ['Toxic Cornucopia', 'Bite', 'Suck'], startAny: [['Toxic Cornucopia', 1], ['Suck', 1]] },
  },
  {
    name: 'Ovicopter', acts: ['HV'], type: 'Normal', hp: [124, 130], ahp: [126, 132], img: 'Ovicopter',
    moves: {
      'Lay Eggs': ['Su', { fx: 'Summons 3 Tough Eggs.' }],
      'Smash': ['A3', { d: [16, 17] }],
      'Tenderizer': ['A2 Db', { d: [7, 8], fx: 'Applies 2 Vulnerable.' }],
      'Nutritional Paste': ['B', { s: [3, 4] }],
    },
    // With 3+ allies alive after Tenderizer it uses Nutritional Paste instead of Lay Eggs (spreadsheet). Eggs hatch
    // into Hatchlings rather than dying, so without player kills it lays eggs once.
    pattern: { open: ['Lay Eggs', 'Smash', 'Tenderizer'], cycle: ['Nutritional Paste', 'Smash', 'Tenderizer'] },
    summons: 'ovicopter',
  },
  {
    name: 'Slumbering Beetle', acts: ['HV'], type: 'Normal', hp: [86, 86], ahp: [89, 89], img: 'Slumbering Beetle', starts: 'Plating 15 (A8: 18), Slumber 3',
    moves: {
      'Snore': ['Sl', { fx: 'Asleep. Does nothing.' }],
      'Roll Out': ['A3 B', { d: [16, 18], s: 2 }],
    },
    pattern: { open: ['Snore', 'Snore', 'Snore'], cycle: ['Roll Out'] },
  },
  {
    name: 'Spiny Toad', acts: ['HV'], type: 'Normal', hp: [116, 119], ahp: [121, 124], img: 'Spiny Toad',
    moves: {
      'Protruding Spikes': ['B', { fx: 'Gains 5 Thorns.' }],
      'Spike Explosion': ['A4', { d: [23, 25], fx: 'Loses 5 Thorns.' }],
      'Tongue Lash': ['A3', { d: [17, 19] }],
    },
    pattern: { cycle: ['Protruding Spikes', 'Spike Explosion', 'Tongue Lash'] },
  },
  {
    name: 'The Obscura', acts: ['HV'], type: 'Normal', hp: [123, 123], ahp: [129, 129], img: 'The Obscura',
    moves: {
      'Illusion': ['Su', { fx: 'Summons a Parafright.' }],
      'Piercing Gaze': ['A3', { d: [10, 11] }],
      'Wail': ['B', { s: 3, fx: 'All enemies gain 3 Strength.' }],
      'Hardening Strike': ['A2 D', { d: [6, 7], b: [6, 7] }],
    },
    pattern: { open: ['Illusion'], pick: [['Piercing Gaze', 1], ['Wail', 1], ['Hardening Strike', 1]], noRepeat: true },
  },

  // ───────────── Glory ─────────────
  {
    name: 'Devoted Sculptor', acts: ['GL'], type: 'Normal', hp: [162, 162], ahp: [172, 172], img: 'Devoted Sculptor',
    moves: {
      'Forbidden Incantation': ['B', { r: 9 }],
      'Savage': ['A2', { d: [12, 15] }],
    },
    pattern: { open: ['Forbidden Incantation'], cycle: ['Savage'] },
  },
  {
    name: 'Scroll of Biting', acts: ['GL'], type: 'Normal', hp: [31, 38], ahp: [32, 39], img: 'Scroll of Biting', starts: 'Paper Cuts 2',
    moves: {
      'Chomp': ['A3', { d: [14, 16] }],
      'More Teeth': ['B', { s: 2 }],
      'Chew': ['A2', { d: [5, 6], h: 2 }],
    },
    pattern: {
      graph: {
        start: [['chomp', 1], ['teeth', 1], ['chew', 1]],
        nodes: {
          chomp: { m: 'Chomp', n: 'teeth' },
          teeth: { m: 'More Teeth', n: 'chew' },
          chew: { m: 'Chew', n: [['chomp', 1], ['chew', 2]] },
        },
      },
    },
  },
  {
    name: 'Axebot', acts: ['GL'], type: 'Normal', hp: [70, 78], ahp: [78, 86], img: 'Axebot', starts: 'Stock 2',
    moves: {
      'Boot Up': ['D B', { b: [10, 15, 8], s: [3, 4], fx: 'Only used by Axebots spawned mid-fight.' }],
      'The One-Two': ['A2', { d: [9, 10], h: 2 }],
      'Hammer Uppercut': ['A2 Db', { d: [12, 14], fx: 'Applies 2 Weak and 2 Frail.' }],
    },
    pattern: { cycle: ['Hammer Uppercut', 'The One-Two'] },
  },
  {
    name: 'Fabricator', acts: ['GL'], type: 'Normal', hp: [150, 150], ahp: [155, 155], img: 'Fabricator',
    moves: {
      'Fabricate': ['Su', { fx: 'Summons 1 defensive bot and 1 aggressive bot.' }],
      'Fabricating Strike': ['A3 Su', { d: [18, 21], fx: 'Summons 1 aggressive bot.' }],
      'Disintegrate': ['A3', { d: [11, 13] }],
    },
    pattern: { custom: 'fabricator' },
    summons: 'fabricator',
  },
  {
    name: 'Frog Knight', acts: ['GL'], type: 'Normal', hp: [191, 191], ahp: [199, 199], img: 'Frog Knight', starts: 'Plating 15 (A8: 19)',
    moves: {
      'Tongue Lash': ['A2 Db', { d: [13, 14], fx: 'Applies 2 Frail.' }],
      'Strike Down Evil': ['A3', { d: [21, 23] }],
      'For the Queen': ['B', { s: 5 }],
      'Beetle Charge': ['A4', { d: [35, 40], fx: 'Used once, when below half HP.' }],
    },
    pattern: { open: ['Tongue Lash'], cycle: ['Strike Down Evil', 'For the Queen', 'Tongue Lash'] },
  },
  {
    name: 'Globe Head', acts: ['GL'], type: 'Normal', hp: [148, 148], ahp: [158, 158], img: 'Globe Head', starts: 'Galvanic 6',
    moves: {
      'Shocking Slap': ['A2 Db', { d: [13, 14], fx: 'Applies 2 Frail.' }],
      'Thunder Strike': ['A3', { d: [6, 7], h: 3 }],
      'Galvanic Burst': ['A3 B', { d: [16, 17], s: 2 }],
    },
    pattern: { cycle: ['Shocking Slap', 'Thunder Strike', 'Galvanic Burst'] },
  },
  {
    name: 'Owl Magistrate', acts: ['GL'], type: 'Normal', hp: [234, 234], ahp: [243, 243], img: 'Owl Magistrate',
    moves: {
      'Magistrate Scrutiny': ['A3', { d: [16, 17] }],
      'Peck Assault': ['A3', { d: 4, h: 6 }],
      'Judicial Flight': ['B', { fx: 'Gains Soar.' }],
      'Verdict': ['A4 Db', { d: [33, 36], fx: 'Applies 4 Vulnerable. Removes Soar.' }],
    },
    pattern: { cycle: ['Magistrate Scrutiny', 'Peck Assault', 'Judicial Flight', 'Verdict'] },
  },
  {
    name: 'Slimed Berserker', acts: ['GL'], type: 'Normal', hp: [266, 266], ahp: [276, 276], img: 'Slimed Berserker',
    moves: {
      'Vomit Ichor': ['S', { fx: 'Shuffles 10 Slimed into your discard pile.' }],
      'Furious Pummeling': ['A3', { d: [4, 5], h: 4 }],
      'Leeching Hug': ['Db B', { s: 3, fx: 'Applies 3 Weak.' }],
      'Smother': ['A4', { d: [30, 33] }],
    },
    pattern: { cycle: ['Vomit Ichor', 'Furious Pummeling', 'Leeching Hug', 'Smother'] },
  },
  {
    name: 'Turret Operator', acts: ['GL'], type: 'Normal', hp: [41, 41], ahp: [51, 51], img: 'Turret Operator',
    moves: {
      'Unload!': ['A3', { d: [3, 4], h: 5 }],
      'Loading': ['B', { s: 1 }],
    },
    pattern: { cycle: ['Unload!', 'Unload!', 'Loading'] },
  },
  {
    name: 'Living Shield', acts: ['GL'], type: 'Normal', hp: [55, 55], ahp: [65, 65], img: 'Living Shield', page: 'Turret Operator', starts: 'Rampart 25',
    moves: {
      'Shield Slam': ['A1', { d: 6 }],
      'Smash': ['A3 B', { d: [16, 18], s: 3, fx: 'Only once the Turret Operator is dead.' }],
    },
    pattern: { cycle: ['Shield Slam'] },
  },
  {
    name: 'The Lost', acts: ['GL'], type: 'Normal', hp: [93, 93], ahp: [99, 99], img: 'The Lost', page: 'The Lost and Forgotten', starts: 'Possess Strength',
    moves: {
      'Debilitating Smog': ['Db B', { s: 2, fx: 'Removes 2 Strength from the player.' }],
      'Eye Lasers': ['A2', { d: [4, 5], h: 2 }],
    },
    pattern: { cycle: ['Debilitating Smog', 'Eye Lasers'] },
  },
  {
    name: 'The Forgotten', acts: ['GL'], type: 'Normal', hp: [106, 106], ahp: [111, 111], img: 'The Forgotten', page: 'The Lost and Forgotten', starts: 'Possess Speed',
    moves: {
      'Miasma': ['Db D B', { b: 8, fx: 'Removes 2 Dexterity from the player. Gains 2 Dexterity.', dex: 2 }],
      'Dread': ['A3', { d: [13, 15], pd: true, fx: 'Adds its Dexterity to the damage.' }],
    },
    pattern: { cycle: ['Miasma', 'Dread'] },
  },

  // ───────────── Elites ─────────────
  {
    name: 'Bygone Effigy', acts: ['OG'], type: 'Elite', hp: [127, 127], ahp: [132, 132], img: 'Bygone Effigy', starts: 'Slow',
    moves: {
      'Sleep': ['Sl', { fx: 'Asleep. Does nothing.' }],
      'Wake': ['B', { s: 10 }],
      'Slashes': ['A3', { d: [13, 15] }],
    },
    pattern: { open: ['Sleep', 'Wake'], cycle: ['Slashes'] },
  },
  {
    name: 'Byrdonis', acts: ['OG'], type: 'Elite', hp: [81, 84], ahp: [90, 90], img: 'Byrdonis', starts: 'Territorial 1',
    moves: {
      'Swoop': ['A3', { d: [17, 19] }],
      'Peck': ['A2', { d: [3, 4], h: 3 }],
    },
    pattern: { cycle: ['Swoop', 'Peck'] },
  },
  {
    name: 'Phrog Parasite', acts: ['OG'], type: 'Elite', hp: [61, 64], ahp: [66, 68], img: 'Phrog Parasite', starts: 'Infested',
    moves: {
      'Infect': ['S', { fx: 'Shuffles 3 Infection into your discard pile.' }],
      'Lash': ['A3', { d: [4, 5], h: 4 }],
    },
    pattern: { cycle: ['Infect', 'Lash'] },
  },
  {
    name: 'Phantasmal Gardener', acts: ['UD'], type: 'Elite', hp: [26, 31], ahp: [27, 32], img: 'Phantasmal Gardener', starts: 'Skittish 6 (A8: 7)',
    moves: {
      'Bite': ['A2', { d: 5 }],
      'Lash': ['A2', { d: 7 }],
      'Flail': ['A1', { d: 1, h: 3 }],
      'Enlarge': ['B', { s: [2, 3] }],
    },
    pattern: { cycle: ['Bite', 'Lash', 'Flail', 'Enlarge'], startAny: true },
  },
  {
    name: 'Skulking Colony', acts: ['UD'], type: 'Elite', hp: [75, 75], ahp: [80, 80], img: 'Skulking Colony', starts: 'Hardened Shell 20',
    moves: {
      'Zoom': ['A3', { d: [14, 16] }],
      'Inertia': ['A2 B', { d: [9, 11], s: [2, 3] }],
      'Piercing Stabs': ['A3', { d: [7, 8], h: 2 }],
    },
    pattern: { cycle: ['Zoom', 'Zoom', 'Inertia', 'Piercing Stabs'] },
  },
  {
    name: 'Terror Eel', acts: ['UD'], type: 'Elite', hp: [140, 140], ahp: [150, 150], img: 'Terror Eel', starts: 'Shriek 70 (A8: 75)',
    moves: {
      'Crash': ['A3', { d: [16, 18] }],
      'Thrash': ['A2 B', { d: [3, 4], h: 3, v: 6 }],
      'Stun': ['St', { fx: 'Stunned. Does nothing.' }],
      'Terror': ['Db', { fx: 'Applies 99 Vulnerable.' }],
    },
    pattern: { cycle: ['Crash', 'Thrash'] },
  },
  {
    name: 'Decimillipede', acts: ['HV'], type: 'Elite', hp: [40, 46], ahp: [46, 52], img: 'Decimillipede', starts: 'Reattach 25',
    moves: {
      'Bulk': ['A2 B', { d: [6, 7], s: 2 }],
      'Writhe': ['A2', { d: [5, 6], h: 2 }],
      'Outgas': ['A2 Db', { d: [8, 9], fx: 'Applies 1 Weak.' }],
      'Reattach': ['H', { fx: 'Revives with 25 HP if other segments are alive.' }],
    },
    pattern: { cycle: ['Bulk', 'Writhe', 'Outgas'], startAny: true },
  },
  {
    name: 'Entomancer', acts: ['HV'], type: 'Elite', hp: [145, 145], ahp: [155, 155], img: 'Entomancer', starts: 'Personal Hive 1',
    moves: {
      'Beeeees!': ['A4', { d: 3, h: [7, 8] }],
      'Spear!': ['A3', { d: [18, 20] }],
      'Pheromone Spit': ['B', { s: 1, fx: 'Gains 1 Personal Hive.' }],
    },
    pattern: { cycle: ['Beeeees!', 'Spear!', 'Pheromone Spit'] },
  },
  {
    name: 'Infested Prism', acts: ['HV'], type: 'Elite', hp: [161, 161], ahp: [171, 171], img: 'Infested Prism', starts: 'Vital Spark 2 (A9: 3)',
    moves: {
      'Jab': ['A4', { d: [15, 17] }],
      'Radiate': ['A3 D', { d: [11, 13], b: [16, 18] }],
      'Whirlwind': ['A4', { d: [5, 6], h: 3 }],
      'Pulsate': ['A3 B D', { d: [8, 10], b: [20, 22, 8], fx: 'Gains Vital Spark.' }],
    },
    pattern: { cycle: ['Jab', 'Jab', 'Whirlwind', 'Pulsate'] },
  },
  {
    name: 'Flail Knight', acts: ['GL'], type: 'Elite', hp: [101, 101], ahp: [108, 108], img: 'Mysterious Knight', page: 'Knight Gang',
    moves: {
      'Breaker': ['B', { s: 3 }],
      'Flail': ['A3', { d: [9, 10], h: 2 }],
      'Ram': ['A3', { d: [15, 17] }],
    },
    pattern: { open: ['Ram'], pick: [['Breaker', 1], ['Flail', 1], ['Ram', 1]], noRepeat: ['Breaker'] },
  },
  {
    name: 'Spectral Knight', acts: ['GL'], type: 'Elite', hp: [93, 93], ahp: [97, 97], img: 'Spectral Knight', page: 'Knight Gang',
    moves: {
      'Hex': ['Db', { fx: 'Applies Hex.' }],
      'Soul Slash': ['A3', { d: [15, 17] }],
      'Soul Flame': ['A2', { d: [3, 4], h: 3 }],
    },
    pattern: { open: ['Hex'], cycle: ['Soul Slash', 'Soul Flame'] },
  },
  {
    name: 'Magi Knight', acts: ['GL'], type: 'Elite', hp: [82, 82], ahp: [89, 89], img: 'Magi Knight', page: 'Knight Gang',
    moves: {
      'Power Shield': ['A1 D', { d: [6, 7], b: [5, 9, 8] }],
      'Dampen': ['Db', { fx: 'Applies Dampen: your cards are downgraded while it lives.' }],
      'Ram': ['A2', { d: [10, 11] }],
      'Prep': ['D', { b: [5, 9, 8] }],
      'Magic Bomb': ['A4', { d: [35, 40] }],
    },
    pattern: { open: ['Power Shield', 'Dampen'], cycle: ['Ram', 'Prep', 'Magic Bomb'] },
  },
  {
    name: 'Mecha Knight', acts: ['GL'], type: 'Elite', hp: [300, 300], ahp: [320, 320], img: 'Mecha Knight', state: 'Artifact 3',
    moves: {
      'Charge': ['A4', { d: [25, 30] }],
      'Flamethrower': ['S', { fx: 'Shuffles 4 Burn into your hand.' }],
      'Windup': ['D B', { b: 15, s: 5 }],
      'Heavy Cleave': ['A4', { d: [35, 40] }],
    },
    pattern: { open: ['Charge'], cycle: ['Flamethrower', 'Windup', 'Heavy Cleave'] },
  },
  {
    name: 'Soul Nexus', acts: ['GL'], type: 'Elite', hp: [234, 234], ahp: [254, 254], img: 'Soul Nexus',
    moves: {
      'Soul Burn': ['A4', { d: [29, 31] }],
      'Maelstrom': ['A4', { d: [6, 7], h: 4 }],
      'Drain Life': ['A3 DbS', { d: [18, 19], fx: 'Applies 2 Vulnerable and 2 Weak.' }],
    },
    pattern: { open: ['Soul Burn'], pick: [['Soul Burn', 1], ['Maelstrom', 1], ['Drain Life', 1]], noRepeat: true },
  },

  // ───────────── Bosses ─────────────
  {
    name: 'Ceremonial Beast', acts: ['OG'], type: 'Boss', hp: [252, 252], ahp: [262, 262], img: 'Ceremonial Beast',
    moves: {
      'Stamp': ['B', { fx: 'Gains Plow 150 (A9: 160). Stunned when its HP drops to that.' }],
      'Plow': ['A3 B', { d: [18, 20], s: 2 }],
      'Stun': ['St', { fx: 'Stunned. Does nothing.' }],
      'Beast Cry': ['Db', { fx: 'Applies 1 Ringing.' }],
      'Stomp': ['A3', { d: [15, 17] }],
      'Crush': ['A3 B', { d: [17, 19], s: [3, 4] }],
    },
    pattern: { open: ['Stamp'], cycle: ['Plow'] },
  },
  {
    name: 'Kin Priest', acts: ['OG'], type: 'Boss', hp: [190, 190], ahp: [199, 199], img: 'Kin Priest', page: 'The Kin',
    moves: {
      'Orb of Frailty': ['A2 Db', { d: [8, 9], fx: 'Applies 1 Frail.' }],
      'Orb of Weakness': ['A2 Db', { d: [8, 9], fx: 'Applies 1 Weak.' }],
      'Soul Beam': ['A2', { d: 3, h: 3 }],
      'Dark Ritual': ['B', { s: [2, 3] }],
    },
    pattern: { cycle: ['Orb of Frailty', 'Orb of Weakness', 'Soul Beam', 'Dark Ritual'] },
  },
  {
    name: 'Kin Follower', acts: ['OG'], type: 'Minion', hp: [58, 59], ahp: [62, 63], img: 'Kin Follower', page: 'The Kin', starts: 'Minion',
    moves: {
      'Quick Slash': ['A2', { d: 5 }],
      'Boomerang': ['A1', { d: 2, h: 2 }],
      'Power Dance': ['B', { s: [2, 3] }],
    },
    pattern: { cycle: ['Quick Slash', 'Boomerang', 'Power Dance'] },
  },
  {
    name: 'Vantom', acts: ['OG'], type: 'Boss', hp: [173, 173], ahp: [183, 183], img: 'Vantom', starts: 'Slippery 9',
    moves: {
      'Ink Blot': ['A2', { d: [7, 8] }],
      'Inky Lance': ['A3', { d: [6, 7], h: 2 }],
      'Dismember': ['A4 S', { d: [27, 30], fx: 'Shuffles 3 Wound into your discard pile.' }],
      'Prepare': ['B', { s: 2 }],
    },
    pattern: { cycle: ['Ink Blot', 'Inky Lance', 'Dismember', 'Prepare'] },
  },
  {
    name: 'Lagavulin Matriarch', acts: ['UD'], type: 'Boss', hp: [222, 222], ahp: [233, 233], img: 'Lagavulin Matriarch', starts: 'Plating 12, Asleep 3',
    moves: {
      'Sleep': ['Sl', { fx: 'Asleep. Does nothing.' }],
      'Slash': ['A3', { d: [19, 21] }],
      'Disembowel': ['A3', { d: [9, 10], h: 2 }],
      'Slash 2': ['A3 D', { d: [12, 14], b: [12, 14, 8] }],
      'Soul Siphon': ['Db B', { s: 2, fx: 'Removes 2 Strength and 2 Dexterity from the player.' }],
    },
    pattern: { open: ['Sleep', 'Sleep', 'Sleep'], cycle: ['Slash', 'Disembowel', 'Slash 2', 'Soul Siphon'] },
  },
  {
    name: 'Soul Fysh', acts: ['UD'], type: 'Boss', hp: [211, 211], ahp: [221, 221], img: 'Soul Fysh',
    moves: {
      'Beckon': ['S', { fx: 'Shuffles 2 Beckon into your deck.' }],
      'De-Gas': ['A3', { d: [16, 17] }],
      'Gaze': ['A2 S', { d: [7, 8], fx: 'Shuffles 1 Beckon into your discard pile.' }],
      'Fade': ['B', { fx: 'Gains 2 Intangible.' }],
      'Scream': ['A3 Db', { d: [13, 15], fx: 'Applies 3 Vulnerable.' }],
    },
    pattern: { cycle: ['Beckon', 'De-Gas', 'Gaze', 'Fade', 'Scream'] },
  },
  {
    name: 'Waterfall Giant', acts: ['UD'], type: 'Boss', hp: [240, 240], ahp: [250, 250], img: 'Waterfall Giant',
    moves: {
      'Pressurize': ['B', { fx: 'Gains 15 (A9: 20) Steam Eruption.' }],
      'Stomp': ['A3 Db B', { d: [15, 16], fx: 'Applies 1 Weak. Gains 3 Steam Eruption.' }],
      'Ram': ['A3 B', { d: [10, 11], fx: 'Gains 3 Steam Eruption.' }],
      'Siphon': ['H B', { fx: 'Heals 15 HP. Gains 3 Steam Eruption.' }],
      'Pressure Gun': ['A4 B', { d: [20, 23], inc: 5, fx: 'Gains 3 Steam Eruption. +5 damage each use.' }],
      'Pressure Up': ['A3 B', { d: [13, 14], fx: 'Gains 3 Steam Eruption.' }],
      'About To Blow': ['St', { fx: 'Becomes invulnerable and prepares to explode.' }],
      'Explode': ['DB', { fx: 'Deals damage equal to its Steam Eruption, then dies.' }],
    },
    pattern: { open: ['Pressurize'], cycle: ['Stomp', 'Ram', 'Siphon', 'Pressure Gun', 'Pressure Up'] },
  },
  {
    name: 'The Insatiable', acts: ['HV'], type: 'Boss', hp: [321, 321], ahp: [341, 341], img: 'The Insatiable',
    moves: {
      'Liquify Ground': ['B S', { fx: 'Gains 4 Sandpit. Shuffles 6 Frantic Escape into your deck.' }],
      'Thrash': ['A3', { d: [8, 9], h: 2 }],
      'Lunging Bite': ['A4', { d: [28, 31] }],
      'Salivate': ['B', { s: [2, 3] }],
    },
    pattern: { open: ['Liquify Ground'], cycle: ['Thrash', 'Lunging Bite', 'Salivate', 'Thrash'] },
  },
  {
    name: 'Knowledge Demon', acts: ['HV'], type: 'Boss', hp: [379, 379], ahp: [399, 399], img: 'Knowledge Demon',
    moves: {
      'Curse of Knowledge': ['Db', { fx: 'You choose one of two debuffs.' }],
      'Slap': ['A3', { d: [17, 18] }],
      'Knowledge Overwhelming': ['A4', { d: [8, 9], h: 3 }],
      'Ponder': ['A3 H B', { d: [11, 13], s: [2, 3], fx: 'Heals 30 HP.' }],
    },
    pattern: {
      open: ['Curse of Knowledge', 'Slap', 'Knowledge Overwhelming', 'Ponder', 'Curse of Knowledge', 'Slap', 'Knowledge Overwhelming', 'Ponder', 'Curse of Knowledge'],
      cycle: ['Slap', 'Knowledge Overwhelming', 'Ponder'],
    },
  },
  {
    name: 'Crusher', acts: ['HV'], type: 'Boss', hp: [209, 209], ahp: [219, 219], img: 'Crusher', page: 'Kaiser Crab', starts: 'Back Attack, Crab Rage',
    moves: {
      'Thrash': ['A3', { d: [12, 14] }],
      'Enlarging Strike': ['A1', { d: 4 }],
      'Bug Sting': ['A3 Db', { d: [6, 7], h: 2, fx: 'Applies 2 Weak and 2 Frail.' }],
      'Adapt': ['B', { s: [2, 3] }],
      'Guarded Strike': ['A3 D', { d: [12, 14], b: 18 }],
    },
    pattern: { cycle: ['Thrash', 'Enlarging Strike', 'Bug Sting', 'Adapt', 'Guarded Strike'] },
  },
  {
    name: 'Rocket', acts: ['HV'], type: 'Boss', hp: [199, 199], ahp: [209, 209], img: 'Rocket', page: 'Kaiser Crab', starts: 'Back Attack, Crab Rage',
    moves: {
      'Targeting Reticle': ['A1', { d: [3, 4] }],
      'Precision Beam': ['A3', { d: [18, 20] }],
      'Charge Up': ['B', { s: [2, 3] }],
      'Laser': ['A4', { d: [31, 35] }],
      'Recharge': ['Sl', { fx: 'Does nothing.' }],
    },
    pattern: { cycle: ['Targeting Reticle', 'Precision Beam', 'Charge Up', 'Laser', 'Recharge'] },
  },
  {
    name: 'Queen', acts: ['GL'], type: 'Boss', hp: [400, 400], ahp: [419, 419], img: 'Queen',
    moves: {
      'Puppet Strings': ['CD', { fx: 'Applies 3 Chains of Binding.' }],
      "You're Mine": ['Db', { fx: 'Applies 99 Frail, 99 Weak and 99 Vulnerable.' }],
      'Burn Bright for Me': ['B D', { b: 20, fx: 'Gives 1 Strength to the Torch Head Amalgam.' }],
      'Off with Your Head': ['A3', { d: [3, 4], h: 5 }],
      'Execution': ['A3', { d: [15, 18] }],
      'Enrage': ['B', { s: 2 }],
    },
    pattern: { open: ['Puppet Strings', "You're Mine"], cycle: ['Burn Bright for Me'] },
  },
  {
    name: 'Torch Head Amalgam', acts: ['GL'], type: 'Minion', hp: [199, 199], ahp: [211, 211], img: 'Torch Head Amalgam', page: 'Queen', starts: 'Minion',
    moves: {
      'Strong Tackle': ['A3', { d: [26, 32] }],
      'Tackle': ['A3', { d: [18, 22] }],
      'Beam': ['A3', { d: 8, h: 3 }],
      'Weak Tackle': ['A3', { d: [14, 16] }],
    },
    pattern: { open: ['Strong Tackle', 'Tackle'], cycle: ['Beam', 'Weak Tackle', 'Weak Tackle'] },
  },
  {
    name: 'Test Subject', acts: ['GL'], type: 'Boss', hp: [100, 100], ahp: [111, 111], img: 'Test Subject', starts: 'Adaptable, Enrage 2 (A9: 3)',
    moves: {
      'Bite': ['A3', { d: [20, 22] }],
      'Skull Bash': ['A3 Db', { d: [14, 16], fx: 'Applies 1 Vulnerable.' }],
    },
    pattern: { cycle: ['Bite', 'Skull Bash'] },
  },
  {
    name: 'Aeonglass', acts: ['GL'], type: 'Boss', hp: [512, 512], ahp: [535, 535], img: 'Aeonglass', starts: 'Withering Presence, Artifact 3',
    moves: {
      'Ebb': ['A4 D', { d: [22, 26], b: 33 }],
      'Eye Lasers': ['A4', { d: [11, 12], h: 2 }],
      'Increasing Intensity': ['S B', { s: [2, 3], incS: 1, fx: 'Shuffles Wither into your discard pile. Strength gain grows by 1 each use.' }],
    },
    pattern: { cycle: ['Ebb', 'Eye Lasers', 'Increasing Intensity'] },
  },
]

// ───────────── Phases and summons ─────────────
// Fights in Spiredle never hurt the enemies, so states that need damage, a death or a summon get their own fights
// (see PHASES in encounters.js). A variant keeps the base enemy's name and art; refer to it as "Name (Variant)".
const BY_BASE_NAME = Object.fromEntries(BASE.map((e) => [e.name, e]))
const variant = (name, label, extra) => {
  const b = BY_BASE_NAME[name]
  return { ...b, variant: label, ...extra, moves: { ...b.moves, ...extra.moves } }
}
const STUN = { Stunned: ['St', { fx: 'Stunned. Does nothing.' }] }

const EXTRA = [
  // Summoned minions (sources: wiki data modules and the STS2 Reference spreadsheet)
  { name: 'Eye With Teeth', acts: ['OG'], type: 'Minion', hp: [6, 6], ahp: [6, 6], img: 'Eye With Teeth', page: 'Fogmog', starts: 'Illusion (revives next turn when killed)',
    moves: { Distract: ['S', { fx: 'Shuffles 3 Dazed into your discard pile.' }] }, pattern: { cycle: ['Distract'] } },
  { name: 'Parafright', acts: ['HV'], type: 'Minion', hp: [21, 21], ahp: [21, 21], img: 'Parafright', page: 'The Obscura', starts: 'Illusion (revives next turn when killed)',
    moves: { Slam: ['A3', { d: [16, 17] }] }, pattern: { cycle: ['Slam'] } },
  // Fabricator's bots (summoned as the fight goes on, see SUMMONERS in lib/game.js)
  { name: 'Guardbot', acts: ['GL'], type: 'Minion', hp: [16, 20], ahp: [17, 21], img: 'Guardbot', page: 'Fabricator',
    moves: { Guard: ['D', { fx: 'Gives the Fabricator 15 Block.' }] }, pattern: { cycle: ['Guard'] } },
  { name: 'Noisebot', acts: ['GL'], type: 'Minion', hp: [18, 23], ahp: [19, 24], img: 'Noisebot', page: 'Fabricator',
    moves: { Noise: ['S', { fx: 'Shuffles 1 Dazed into your draw pile and 1 into your discard pile.' }] }, pattern: { cycle: ['Noise'] } },
  { name: 'Stabbot', acts: ['GL'], type: 'Minion', hp: [18, 23], ahp: [19, 24], img: 'Stabbot', page: 'Fabricator',
    moves: { Stab: ['A2 Db', { d: [11, 12], fx: 'Applies 1 Frail.' }] }, pattern: { cycle: ['Stab'] } },
  { name: 'Zapbot', acts: ['GL'], type: 'Minion', hp: [18, 23], ahp: [19, 24], img: 'Zapbot', page: 'Fabricator', starts: 'High Voltage 2',
    moves: { Zap: ['A3', { d: [14, 15], s: 2 }] }, pattern: { cycle: ['Zap'] } },
  // Ovicopter's eggs: Hatch 1 means it hatches after its first turn and fights on as a Hatchling.
  { name: 'Tough Egg', acts: ['HV'], type: 'Minion', hp: [14, 18], ahp: [15, 19], img: 'Tough Egg', page: 'Ovicopter', starts: 'Hatch 1',
    moves: {
      Hatch: ['Su', { fx: 'Hatches into a Hatchling (19-22 HP).' }],
      Nibble: ['A1', { d: [4, 5] }],
    },
    // After hatching it is shown as the Hatchling below (see `morph` in createPredictRound).
    pattern: { open: ['Hatch'], cycle: ['Nibble'] }, morph: { move: 'Nibble', into: 'Hatchling' } },
  { name: 'Hatchling', acts: ['HV'], type: 'Minion', hp: [19, 22], ahp: [20, 23], img: 'Hatchling', page: 'Ovicopter',
    moves: { Nibble: ['A1', { d: [4, 5] }] }, pattern: { cycle: ['Nibble'] } },
  { name: 'Fat Gremlin', acts: ['UD'], type: 'Minion', hp: [13, 17], ahp: [14, 18], img: 'Fat Gremlin', page: 'Gremlin Merc', starts: 'Holds the stolen gold',
    moves: { ...STUN, Flee: ['E', { fx: 'Flees from combat with any stolen gold.' }] }, pattern: { open: ['Stunned', 'Flee'], cycle: [] } },
  { name: 'Sneaky Gremlin', acts: ['UD'], type: 'Minion', hp: [10, 14], ahp: [11, 15], img: 'Sneaky Gremlin', page: 'Gremlin Merc',
    moves: { ...STUN, Tackle: ['A2', { d: [9, 10] }] }, pattern: { open: ['Stunned'], cycle: ['Tackle'] } },

  // Phase variants
  variant('Queen', 'Amalgam dead', { state: 'Torch Head Amalgam is dead', pattern: { open: ['Enrage'], cycle: ['Off with Your Head', 'Execution', 'Enrage'] } }),
  variant('Test Subject', 'Phase 2', {
    hp: [200, 200], ahp: [212, 212], state: 'Painful Stabs 1',
    moves: { 'Multi-Claw': ['A4', { d: [10, 11], h: 3, incH: 1, fx: 'Gains 1 hit each use.' }] },
    pattern: { cycle: ['Multi-Claw'] },
  }),
  variant('Test Subject', 'Phase 3', {
    hp: [300, 300], ahp: [313, 313], state: 'Nemesis (Intangible every other turn)',
    moves: {
      Lacerate: ['A4', { d: [10, 11], h: 3 }],
      'Big Pounce': ['A5', { d: 45 }],
      'Burning Growl': ['S B', { s: [2, 3], fx: 'Shuffles 3 (A9: 5) Burn into your discard pile.' }],
    },
    pattern: { cycle: ['Lacerate', 'Big Pounce', 'Burning Growl'] },
  }),
  variant('Ceremonial Beast', 'Plowed', { state: 'HP fell to its Plow threshold: stunned, lost its Strength', hpNow: { cap: [150, 160] }, pattern: { open: ['Stun'], cycle: ['Beast Cry', 'Stomp', 'Crush'] } }),
  variant('Terror Eel', 'Shrieked', { state: 'HP fell to its Shriek threshold', hpNow: { cap: [70, 75, 8] }, pattern: { open: ['Stun', 'Terror'], cycle: ['Crash', 'Thrash'] } }),
  variant('Lagavulin Matriarch', 'Woken early', { state: 'Lost HP, so it woke up early and lost its Plating', hpNow: { frac: [0.8, 0.97] }, pattern: { cycle: ['Slash', 'Disembowel', 'Slash 2', 'Soul Siphon'] } }),
  variant('Slumbering Beetle', 'Woken early', { state: 'Lost HP, so it woke up early and lost its Plating', hpNow: { frac: [0.75, 0.95] }, pattern: { cycle: ['Roll Out'] } }),
  variant('Tunneler', 'Block broken', { state: 'Burrowed block broken', pattern: { open: ['Emerging Strike', 'Bite', 'Burrow'], cycle: ['Attack from Below'] } }),
  variant('Frog Knight', 'Below half HP', { state: 'Below half HP, Beetle Charge not used yet', hpNow: { frac: [0.3, 0.49] }, pattern: { open: ['Beetle Charge'], cycle: ['Tongue Lash', 'Strike Down Evil', 'For the Queen'] } }),
  variant('Waterfall Giant', 'Killed', { state: 'Killed with Steam Eruption: invulnerable', hpNow: { frac: [0, 0] }, pattern: { open: ['About To Blow', 'Explode'], cycle: [] } }),
  variant('Living Shield', 'Operator dead', { state: 'Turret Operator is dead', pattern: { cycle: ['Smash'] } }),
  variant('Axebot', 'Restocked', { hp: [80, 88], ahp: [88, 96], state: 'Stock 1 (+10 max HP)', pattern: { open: ['Boot Up'], cycle: ['Hammer Uppercut', 'The One-Two'] } }),
  variant('Wriggler', 'From Phrog', { state: 'Summoned when the Phrog Parasite died', moves: STUN, pattern: { open: ['Stunned'], cycle: ['Nasty Bite', 'Wriggle'] } }),
  variant('Decimillipede', 'Reattaching', { state: 'Was killed; revives with 25 HP', hpNow: { fixed: 25 }, pattern: { open: ['Reattach'], cycle: ['Bulk', 'Writhe', 'Outgas'], startAny: true } }),
  variant('Fogmog', 'Eye out', { pattern: { graph: { ...BY_BASE_NAME.Fogmog.pattern.graph, start: 't1' } } }),
  variant('The Obscura', 'Parafright out', { pattern: { pick: BY_BASE_NAME['The Obscura'].pattern.pick, noRepeat: true } }),
]

export const ENEMIES = [...BASE, ...EXTRA].map((e) => ({
  ...e,
  key: e.variant ? `${e.name} (${e.variant})` : e.name,
  id: (e.variant ? `${e.name} ${e.variant}` : e.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
  wiki: W(e.page ? `${e.page}#${e.name}` : e.name),
  image: `https://slaythespire.wiki.gg/images/StS2_${e.img.replace(/ /g, '_')}.png`,
}))

export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((e) => [e.id, e]))
