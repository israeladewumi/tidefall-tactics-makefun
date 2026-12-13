// enemies.js - the Drowned Court: 6 families x 4 grades = 24 enemy kinds,
// plus 8 named bosses, one per campaign map. Each family fights differently:
// crabs shrug off damage, eels swim the flood, herons snipe from cliffs,
// urchins punish melee, octopuses ink your aim away, rays fly over it all.
// Bosses change phase at half health: angrier, faster, and newly armed.

export const ENEMY_FAMILIES = [
  { id: 'crab', name: 'Crab', role: 'Armoured walker', colour: '#c14b3a', dark: '#6e2418',
    hp: 16, atk: 6, def: 3, move: 3, range: 1, speed: 4, trait: 'armour',
    traitText: 'Armour: takes 2 less damage from every hit.' },
  { id: 'eel', name: 'Eel', role: 'Flood swimmer', colour: '#3d8f6e', dark: '#1d4c39',
    hp: 13, atk: 7, def: 0, move: 5, range: 1, speed: 9, trait: 'swim', swimming: true,
    traitText: 'Swimmer: flood water is home, and shocks for +2 there.' },
  { id: 'heron', name: 'Heron', role: 'Cliff sniper', colour: '#d8d3c3', dark: '#7d7663',
    hp: 12, atk: 6, def: 0, move: 4, range: 4, speed: 7, trait: 'sniper',
    traitText: 'Sniper: +10 hit when shooting down from high ground.' },
  { id: 'urchin', name: 'Urchin', role: 'Thorn wall', colour: '#5b3a6e', dark: '#2e1c3a',
    hp: 18, atk: 5, def: 2, move: 2, range: 1, speed: 3, trait: 'thorns',
    traitText: 'Thorns: melee attackers take 2 damage back.' },
  { id: 'octopus', name: 'Octopus', role: 'Ink blinder', colour: '#a04a7a', dark: '#571f40',
    hp: 15, atk: 6, def: 1, move: 4, range: 3, speed: 6, trait: 'ink', swimming: true,
    traitText: 'Ink: hits leave the target blinded, -20 hit for a round.' },
  { id: 'ray', name: 'Ray', role: 'Sky hunter', colour: '#4a6fa5', dark: '#263d5e',
    hp: 14, atk: 7, def: 0, move: 6, range: 2, speed: 10, trait: 'fly', flying: true,
    traitText: 'Flier: crosses flood and cliff, hunts the weakest crew.' },
];

export const ENEMY_GRADES = [
  { id: 'young', name: 'Young', hpMul: 0.8, atkAdd: 0, defAdd: 0, scoreMul: 1 },
  { id: 'grown', name: 'Grown', hpMul: 1.0, atkAdd: 1, defAdd: 0, scoreMul: 1.4 },
  { id: 'elder', name: 'Elder', hpMul: 1.35, atkAdd: 2, defAdd: 1, scoreMul: 2 },
  { id: 'royal', name: 'Royal', hpMul: 1.8, atkAdd: 3, defAdd: 2, scoreMul: 3 },
];

// The 24 kinds, generated from the family and grade tables above so the
// count in the title is the count in the code, by construction.
export const ENEMY_KINDS = [];
for (const family of ENEMY_FAMILIES) {
  for (const grade of ENEMY_GRADES) {
    ENEMY_KINDS.push({
      id: grade.id + '-' + family.id,
      name: grade.name + ' ' + family.name,
      family: family.id,
      grade: grade.id,
      role: family.role,
      colour: family.colour,
      dark: family.dark,
      trait: family.trait,
      traitText: family.traitText,
      swimming: Boolean(family.swimming),
      flying: Boolean(family.flying),
      hp: Math.round(family.hp * grade.hpMul),
      atk: family.atk + grade.atkAdd,
      def: family.def + grade.defAdd,
      move: family.move,
      range: family.range,
      speed: family.speed + (grade.id === 'royal' ? 1 : 0),
      scoreMul: grade.scoreMul,
    });
  }
}

export const KIND_BY_ID = Object.fromEntries(ENEMY_KINDS.map((k) => [k.id, k]));

// One boss per campaign map. Phase 2 begins at half health: attack and
// speed rise, and the boss gains its named special move.
export const BOSSES = [
  { id: 'boss-pell', name: 'Pell the Bell-Ringer', family: 'crab', map: 1,
    hp: 34, atk: 8, def: 3, move: 3, range: 1, speed: 5, colour: '#d4693a', dark: '#74341a',
    special: 'Bell Toll', specialText: 'Phase 2: tolls the drowned bell, +2 attack, shakes nets off.' },
  { id: 'boss-mother-net', name: 'Mother Net', family: 'octopus', map: 2,
    hp: 38, atk: 8, def: 1, move: 4, range: 3, speed: 6, colour: '#b85c8f', dark: '#66284c',
    special: 'Ink Flood', specialText: 'Phase 2: inks the whole crew, -20 hit for a round.', swimming: true },
  { id: 'boss-heron-king', name: 'The Heron King', family: 'heron', map: 3,
    hp: 32, atk: 9, def: 1, move: 4, range: 5, speed: 8, colour: '#efe8d2', dark: '#8d8264',
    special: 'Crown Shot', specialText: 'Phase 2: crown shots ignore cover entirely.' },
  { id: 'boss-urchin-choir', name: 'The Urchin Choir', family: 'urchin', map: 4,
    hp: 48, atk: 8, def: 3, move: 2, range: 2, speed: 4, colour: '#6e4a8a', dark: '#38204c',
    special: 'Thorn Chorus', specialText: 'Phase 2: thorns answer at range too, 3 damage back.' },
  { id: 'boss-sister-current', name: 'Sister Current', family: 'eel', map: 5,
    hp: 44, atk: 10, def: 1, move: 6, range: 2, speed: 10, colour: '#46b58a', dark: '#1f5c45',
    special: 'Riptide', specialText: 'Phase 2: drags the nearest crew member 2 tiles toward her.', swimming: true },
  { id: 'boss-ray-admiral', name: 'The Ray Admiral', family: 'ray', map: 6,
    hp: 46, atk: 10, def: 1, move: 6, range: 3, speed: 11, colour: '#5b83c4', dark: '#2c4770',
    special: 'Dive Order', specialText: 'Phase 2: orders every ray to dive at once.', flying: true },
  { id: 'boss-crab-emperor', name: 'The Crab Emperor', family: 'crab', map: 7,
    hp: 56, atk: 10, def: 4, move: 3, range: 1, speed: 5, colour: '#d94f35', dark: '#7c2716',
    special: 'Imperial Claw', specialText: 'Phase 2: claw cracks shields and roots what it holds.' },
  { id: 'boss-tide-mother', name: 'The Tide Mother', family: 'octopus', map: 8,
    hp: 68, atk: 11, def: 2, move: 4, range: 4, speed: 8, colour: '#c95f9e', dark: '#732c55',
    special: 'Call the Flood', specialText: 'Phase 2: the tide rises a round early, and she heals in flood.', swimming: true },
];

export const BOSS_BY_ID = Object.fromEntries(BOSSES.map((b) => [b.id, b]));

export function enemyTemplate(kindId) {
  return KIND_BY_ID[kindId] || BOSS_BY_ID[kindId] || null;
}

export function isBossId(kindId) {
  return Boolean(BOSS_BY_ID[kindId]);
}
