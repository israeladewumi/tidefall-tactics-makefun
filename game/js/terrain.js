// terrain.js - the coastal tiles every battle is fought on.
// Height is the heart of the game: it extends shooting range, adds damage,
// gives cover, costs movement to climb, and decides when the tide floods a
// tile. A tile floods when its height is at or below the current tide level.

export const BOARD_W = 12;
export const BOARD_H = 9;

// code: one map character. height 0..4. cover is the hit-chance penalty an
// attacker suffers shooting at a unit standing here. cost is movement points.
export const TERRAIN = {
  '~': { code: '~', name: 'Deep water', height: 0, cover: 0, cost: 99, swimmable: true,
         blurb: 'Only swimmers and fliers cross. Flooded from round 1.' },
  ',': { code: ',', name: 'Shallows', height: 1, cover: 5, cost: 2, swimmable: true,
         blurb: 'Slow wading. Tide spray blurs shots. Floods at tide 1.' },
  '.': { code: '.', name: 'Wet sand', height: 1, cover: 0, cost: 1, swimmable: false,
         blurb: 'Easy walking, no cover. Floods at tide 1.' },
  'p': { code: 'p', name: 'Pier planks', height: 1, cover: 5, cost: 1, swimmable: false,
         blurb: 'Fast boards over the water. Floods at tide 1.' },
  'g': { code: 'g', name: 'Dune grass', height: 2, cover: 10, cost: 1, swimmable: false,
         blurb: 'Grass hides ankles and aim. Floods at tide 2.' },
  'f': { code: 'f', name: 'Reef teeth', height: 2, cover: 30, cost: 2, swimmable: false,
         blurb: 'Hard coral cover. Shots miss here. Floods at tide 2.' },
  'w': { code: 'w', name: 'Wreck ribs', height: 2, cover: 25, cost: 2, swimmable: false,
         blurb: 'Broken hull timbers. Strong cover. Floods at tide 2.' },
  'L': { code: 'L', name: 'Lantern post', height: 2, cover: 10, cost: 1, swimmable: false,
         blurb: 'Warm light: +10 hit for allies beside it. Floods at tide 2.' },
  'r': { code: 'r', name: 'Rock shelf', height: 3, cover: 20, cost: 2, swimmable: false,
         blurb: 'High ground: +1 range shooting down. Floods at tide 3.' },
  'c': { code: 'c', name: 'Cliff top', height: 4, cover: 30, cost: 3, swimmable: false,
         blurb: 'The last dry ground. +2 range shooting down. Never floods.' },
};

export function terrainAt(board, x, y) {
  if (x < 0 || y < 0 || x >= BOARD_W || y >= BOARD_H) return null;
  return TERRAIN[board[y][x]] || TERRAIN['.'];
}

export function heightAt(board, x, y) {
  const tile = terrainAt(board, x, y);
  return tile ? tile.height : 0;
}

export function coverAt(board, x, y) {
  const tile = terrainAt(board, x, y);
  return tile ? tile.cover : 0;
}

export function isFlooded(board, x, y, tideLevel) {
  const tile = terrainAt(board, x, y);
  if (!tile) return false;
  return tile.height <= tideLevel;
}

export function floodsNextRise(board, x, y, tideLevel) {
  const tile = terrainAt(board, x, y);
  if (!tile) return false;
  return tile.height === tideLevel + 1;
}

// Can this unit stand on the tile right now? Fliers ignore flood and water,
// swimmers love both, everyone else needs dry land they can climb onto.
export function canStandOn(board, x, y, tideLevel, unit) {
  const tile = terrainAt(board, x, y);
  if (!tile) return false;
  if (unit && unit.flying) return true;
  if (tile.code === '~') return Boolean(unit && unit.swimming);
  if (isFlooded(board, x, y, tideLevel)) return Boolean(unit && unit.swimming);
  return true;
}

export function moveCostInto(board, x, y, tideLevel, unit, fromHeight) {
  const tile = terrainAt(board, x, y);
  if (!tile) return 99;
  if (unit && unit.flying) return 1;
  let cost = tile.cost;
  if (unit && unit.swimming && (tile.code === '~' || tile.code === ',')) cost = 1;
  const climb = tile.height - fromHeight;
  if (climb > 0) cost += climb; // climbing is slow, descending is free
  if (isFlooded(board, x, y, tideLevel) && unit && unit.swimming) cost = Math.max(1, cost - 1);
  return cost;
}

export function heightLabel(height) {
  return ['sea level', 'low', 'mid', 'high', 'cliff'][height] || 'mid';
}

export function countDryTiles(board, tideLevel) {
  let dry = 0;
  for (let y = 0; y < BOARD_H; y += 1) {
    for (let x = 0; x < BOARD_W; x += 1) {
      if (!isFlooded(board, x, y, tideLevel)) dry += 1;
    }
  }
  return dry;
}
