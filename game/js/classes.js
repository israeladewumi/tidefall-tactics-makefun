// classes.js - the six lantern-crew classes the player commands.
// Each class has a distinct silhouette, colour, job on the board and two
// abilities that combine with the others: the scout marks, the harpooner
// cashes the mark in; the tidecaller pushes, the flood does the damage;
// the netter roots, the high ground finishes. Cooldowns are in rounds.

export const ABILITIES = {
  mend: { id: 'mend', name: 'Mend', icon: '+', range: 3, cooldown: 2, target: 'ally',
          text: 'Heal an ally for 9 HP. Light finds the wound.' },
  lanternGlow: { id: 'lanternGlow', name: 'Lantern Glow', icon: '*', range: 0, cooldown: 3, target: 'self',
          text: 'All allies gain +15 hit for 2 rounds. The dark steps back.' },
  piercingHarpoon: { id: 'piercingHarpoon', name: 'Piercing Harpoon', icon: '>', range: 5, cooldown: 3, target: 'enemy',
          text: 'A harpoon that ignores cover. Marked targets take +4.' },
  anchorShot: { id: 'anchorShot', name: 'Anchor Shot', icon: 'v', range: 4, cooldown: 3, target: 'enemy',
          text: 'Damage and root: the target cannot move next turn.' },
  surgePush: { id: 'surgePush', name: 'Surge Push', icon: '~', range: 3, cooldown: 2, target: 'enemy',
          text: 'Push an enemy 2 tiles away. Flood water hurts on landing.' },
  ebbPull: { id: 'ebbPull', name: 'Ebb Pull', icon: '<', range: 3, cooldown: 2, target: 'enemy',
          text: 'Pull an enemy 2 tiles closer, off its high ground.' },
  castNet: { id: 'castNet', name: 'Cast Net', icon: '#', range: 3, cooldown: 2, target: 'enemy',
          text: 'Root and slow an enemy. A netted foe is a sitting target.' },
  brineSnare: { id: 'brineSnare', name: 'Brine Snare', icon: '%', range: 3, cooldown: 3, target: 'enemy',
          text: 'Salt burst: damage to the target and enemies beside it.' },
  shellWall: { id: 'shellWall', name: 'Shell Wall', icon: 'O', range: 2, cooldown: 2, target: 'ally',
          text: 'Give an ally an 8 HP shell shield.' },
  shoulderSlam: { id: 'shoulderSlam', name: 'Shoulder Slam', icon: '!', range: 1, cooldown: 2, target: 'enemy',
          text: 'Heavy shove: damage and push 1 tile. Into the flood counts.' },
  markPrey: { id: 'markPrey', name: 'Mark Prey', icon: '@', range: 5, cooldown: 2, target: 'enemy',
          text: 'Mark an enemy: it takes +3 damage from every hit for 2 rounds.' },
  diveStrike: { id: 'diveStrike', name: 'Dive Strike', icon: '/', range: 2, cooldown: 3, target: 'enemy',
          text: 'A falling gull strike. Bonus damage from high ground.' },
};

export const CLASSES = [
  { id: 'keeper', name: 'Lantern Keeper', short: 'KEEPER', role: 'Healer and light',
    hp: 22, atk: 5, def: 1, move: 4, range: 3, speed: 7,
    colour: '#f2a541', dark: '#8a4b16', skin: '#8a5a3b', hat: 'lantern',
    abilities: ['mend', 'lanternGlow'],
    blurb: 'Carries the last light. Heals, and makes every shot surer.' },
  { id: 'harpooner', name: 'Harpooner', short: 'HARPOON', role: 'Long-range finisher',
    hp: 20, atk: 8, def: 1, move: 4, range: 4, speed: 6,
    colour: '#2e7f86', dark: '#17454c', skin: '#c98d64', hat: 'hood',
    abilities: ['piercingHarpoon', 'anchorShot'],
    blurb: 'Shoots farthest from high ground. Cover means little to her.' },
  { id: 'tidecaller', name: 'Tidecaller', short: 'TIDE', role: 'Push, pull, drown',
    hp: 19, atk: 6, def: 0, move: 4, range: 3, speed: 8,
    colour: '#3f6fb5', dark: '#223f6b', skin: '#6e452a', hat: 'wave',
    abilities: ['surgePush', 'ebbPull'],
    blurb: 'Moves enemies like furniture. The flood does her killing.' },
  { id: 'netter', name: 'Netter', short: 'NETTER', role: 'Root and slow',
    hp: 21, atk: 6, def: 1, move: 5, range: 3, speed: 9,
    colour: '#7a9b3a', dark: '#43571e', skin: '#a06a42', hat: 'cap',
    abilities: ['castNet', 'brineSnare'],
    blurb: 'Fast feet, heavy nets. What she catches, the crew finishes.' },
  { id: 'shellguard', name: 'Shellguard', short: 'GUARD', role: 'Tank and shield',
    hp: 32, atk: 7, def: 3, move: 3, range: 1, speed: 4,
    colour: '#b5542d', dark: '#6b2c14', skin: '#7c4a2d', hat: 'shell',
    abilities: ['shellWall', 'shoulderSlam'],
    blurb: 'A walking harbour wall. Slow, kind, nearly immovable.' },
  { id: 'scout', name: 'Gull Scout', short: 'SCOUT', role: 'Flier and marker',
    hp: 17, atk: 6, def: 0, move: 6, range: 2, speed: 11, flying: true,
    colour: '#e8e3d5', dark: '#8d8570', skin: '#d9a06b', hat: 'gull',
    abilities: ['markPrey', 'diveStrike'],
    blurb: 'Flies over flood and cliff alike. Her mark is a death sentence.' },
];

export const CLASS_BY_ID = Object.fromEntries(CLASSES.map((c) => [c.id, c]));

export const CREW_NAMES = {
  keeper: 'Mara',
  harpooner: 'Sef',
  tidecaller: 'Iona',
  netter: 'Bram',
  shellguard: 'Tomas',
  scout: 'Wren',
};

// Level-ups between maps: +2 HP, +1 attack every other level, full heal.
export function classStatsAtLevel(classId, level) {
  const base = CLASS_BY_ID[classId];
  return {
    hp: base.hp + (level - 1) * 2,
    atk: base.atk + Math.floor((level - 1) / 2),
    def: base.def + Math.floor((level - 1) / 3),
    move: base.move,
    range: base.range,
    speed: base.speed,
  };
}
