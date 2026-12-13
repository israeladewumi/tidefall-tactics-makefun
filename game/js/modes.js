// modes.js - the 3 ways to play Tidefall Tactics.
// Campaign: 8 named maps in sequence, crew levels between maps.
// Skirmish: a seeded random coast and roster, same seed same battle.
// Last Lantern: survival waves around one lantern; how many rounds can the
// crew hold while the tide keeps rising and resetting?

import { BOARD_H, BOARD_W } from './terrain.js';
import { ENEMY_KINDS } from './enemies.js';

export const MODES = [
  { id: 'campaign', name: 'Campaign', text: '8 maps along the drowning coast. Crew levels up between maps.' },
  { id: 'skirmish', name: 'Skirmish', text: 'A seeded random coast. Same seed, same battle, every time.' },
  { id: 'lastLantern', name: 'Last Lantern', text: 'Survival waves. Hold the lantern as long as the crew stands.' },
];

const SKIRMISH_NAMES = ['Saltmarsh Ambush', 'The Borrowed Shore', 'Low Water Duel',
  'Gull Rock Skirmish', 'The Ninth Pier', 'Amber Shoals'];

export function makeSkirmishMap(rng, seed) {
  const rows = [];
  for (let y = 0; y < BOARD_H; y += 1) {
    let row = '';
    for (let x = 0; x < BOARD_W; x += 1) {
      // Height rises toward the middle ridge and the eastern cliffs.
      const ridge = Math.abs(x - 6) <= 1 ? 1 : 0;
      const east = x >= 10 ? 1 : 0;
      const roll = rng.next() + ridge * 0.18 + east * 0.22;
      let code = '.';
      if (x <= 1 || x >= 10) code = roll > 0.45 ? 'g' : '.';
      else if (roll < 0.14) code = '~';
      else if (roll < 0.30) code = ',';
      else if (roll < 0.52) code = '.';
      else if (roll < 0.72) code = 'g';
      else if (roll < 0.82) code = rng.pick(['f', 'w']);
      else if (roll < 0.94) code = 'r';
      else code = 'c';
      row += code;
    }
    rows.push(row);
  }
  // Guarantee dry landing tiles for the crew and the foe.
  const force = (x, y, code) => {
    rows[y] = rows[y].substring(0, x) + code + rows[y].substring(x + 1);
  };
  const crew = [[0, 2], [1, 4], [0, 6], [2, 3], [1, 5], [2, 5]];
  for (const [x, y] of crew) force(x, y, 'g');
  force(5, 4, 'L');
  force(6, 4, 'L');
  const foeSpots = [[10, 1], [11, 3], [10, 5], [11, 7], [9, 4], [10, 7], [11, 1]];
  const foes = foeSpots.map(([x, y], i) => {
    force(x, y, i % 2 ? 'r' : 'g');
    const kind = ENEMY_KINDS[rng.int(0, 17)]; // young to elder, never royal here
    return [kind.id, x, y];
  });
  return {
    id: 0, name: rng.pick(SKIRMISH_NAMES) + ' (seed ' + seed + ')', par: 8,
    objective: 'Defeat the whole enemy force before the tide takes the map',
    lesson: 'A random coast: read the heights before you commit.',
    rows, crew, foes, boss: null, bossAt: null,
  };
}

export function lastLanternMap() {
  return {
    id: 0, name: 'Last Lantern', par: 99, boss: null, bossAt: null,
    objective: 'Survive the waves. The lantern must not go out',
    lesson: 'Waves arrive every 3 rounds. The tide resets, the Court does not.',
    rows: [
      '~~..gg..gg~~',
      '~..g.rr.g..~',
      '..g.r..r.g..',
      '.g.r.LL.r.g.',
      '..g.LccL.g..',
      '.g.r.LL.r.g.',
      '..g.r..r.g..',
      '~..g.rr.g..~',
      '~~..gg..gg~~',
    ],
    crew: [[4, 3], [7, 3], [4, 5], [7, 5], [5, 2], [6, 6]],
    foes: [['young-crab', 1, 4], ['young-eel', 10, 4], ['young-heron', 5, 0], ['young-ray', 6, 8]],
  };
}

// Wave rosters grow by grade and number; wave 4 and every 4th after brings
// a boss from the campaign list, so survival still ends in a named fight.
export function waveRoster(wave, rng) {
  const count = Math.min(4 + wave, 9);
  const gradeCap = wave < 2 ? 8 : wave < 4 ? 14 : wave < 7 ? 19 : 24;
  const spots = [[1, 1], [10, 1], [1, 7], [10, 7], [5, 0], [6, 8], [0, 4], [11, 4], [3, 0]];
  const foes = [];
  for (let i = 0; i < count; i += 1) {
    const kind = ENEMY_KINDS[rng.int(0, gradeCap - 1)];
    foes.push([kind.id, spots[i % spots.length][0], spots[i % spots.length][1]]);
  }
  return foes;
}
