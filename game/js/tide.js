// tide.js - the one rule of Tidefall Tactics.
// THE TIDE RISES EVERY 2 ROUNDS: LOW GROUND FLOODS, HIGH GROUND SHOOTS FARTHER.
// Rounds 1-2 tide 0, rounds 3-4 tide 1, rounds 5-6 tide 2, round 7 on tide 3.
// Units caught standing in flood water at the start of a round take damage,
// so every plan has a deadline written in water.

import { BOARD_H, BOARD_W, floodsNextRise, isFlooded } from './terrain.js';

export const RULE_BANNER = 'THE TIDE RISES EVERY 2 ROUNDS: LOW GROUND FLOODS, HIGH GROUND SHOOTS FARTHER';
export const MAX_TIDE = 3;
export const FLOOD_DAMAGE = 3;

export function tideLevelForRound(round) {
  return Math.min(MAX_TIDE, Math.floor((round - 1) / 2));
}

export function roundsUntilNextRise(round) {
  if (tideLevelForRound(round) >= MAX_TIDE) return 0;
  return round % 2 === 1 ? 2 : 1;
}

export function tideClockText(round, currentTide, mode) {
  const level = currentTide === undefined ? tideLevelForRound(round) : currentTide;
  const clockRound = mode === 'lastLantern' ? ((round - 1) % 8) + 1 : round;
  const until = roundsUntilNextRise(clockRound);
  if (level >= MAX_TIDE) return 'TIDE ' + level + ' - FULL FLOOD';
  if (until === 0) return 'TIDE ' + level + ' - FULL FLOOD';
  return 'TIDE ' + level + ' - RISES IN ' + until + (until === 1 ? ' ROUND' : ' ROUNDS');
}

// Tiles that will flood when the tide next rises: drawn with warning chevrons
// so nobody can say the water surprised them.
export function warningTiles(board, tideLevel) {
  const tiles = [];
  if (tideLevel >= MAX_TIDE) return tiles;
  for (let y = 0; y < BOARD_H; y += 1) {
    for (let x = 0; x < BOARD_W; x += 1) {
      if (floodsNextRise(board, x, y, tideLevel)) tiles.push({ x, y });
    }
  }
  return tiles;
}

export function floodedTiles(board, tideLevel) {
  const tiles = [];
  for (let y = 0; y < BOARD_H; y += 1) {
    for (let x = 0; x < BOARD_W; x += 1) {
      if (isFlooded(board, x, y, tideLevel)) tiles.push({ x, y });
    }
  }
  return tiles;
}

// Extra shooting range from standing above the target: +1 tile per height.
export function rangeBonusFromHeight(attackerHeight, targetHeight) {
  return Math.max(0, attackerHeight - targetHeight);
}

export function damageBonusFromHeight(attackerHeight, targetHeight) {
  return Math.max(0, attackerHeight - targetHeight);
}

// Tide spray: shooting at a target standing in or beside flood water is
// harder, because the air itself is full of sea.
export function sprayPenalty(board, target, tideLevel) {
  if (isFlooded(board, target.x, target.y, tideLevel)) return 10;
  const neighbours = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [dx, dy] of neighbours) {
    if (isFlooded(board, target.x + dx, target.y + dy, tideLevel)) return 5;
  }
  return 0;
}
