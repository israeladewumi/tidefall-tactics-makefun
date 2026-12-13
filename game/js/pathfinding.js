// pathfinding.js - where a unit can move and what it can reach.
// Movement is Dijkstra over terrain costs: climbing, wading and reef teeth
// all cost points, flood water blocks land units, fliers pay 1 everywhere.
// The move overlay the player sees is exactly this reachable set.

import { BOARD_H, BOARD_W, canStandOn, heightAt, moveCostInto } from './terrain.js';
import { manhattan, tileKey } from './rng.js';
import { rangeBonusFromHeight } from './tide.js';

export function unitAt(units, x, y) {
  return units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

export function effectiveMove(unit) {
  let move = unit.move;
  if (unit.status.rooted > 0) move = 0;
  if (unit.status.slowed > 0) move = Math.max(1, move - 2);
  return move;
}

// Returns a Map of "x,y" -> {x, y, cost, path} for every tile the unit can
// end its move on, including staying put at cost 0.
export function reachableTiles(state, unit) {
  const budget = effectiveMove(unit);
  const start = { x: unit.x, y: unit.y, cost: 0, path: [{ x: unit.x, y: unit.y }] };
  const best = new Map([[tileKey(unit.x, unit.y), start]]);
  const frontier = [start];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const current = frontier.shift();
    if (current.cost > best.get(tileKey(current.x, current.y)).cost) continue;
    const fromHeight = heightAt(state.board, current.x, current.y);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = current.x + dx;
      const ny = current.y + dy;
      if (nx < 0 || ny < 0 || nx >= BOARD_W || ny >= BOARD_H) continue;
      if (!canStandOn(state.board, nx, ny, state.tide, unit)) continue;
      const occupant = unitAt(state.units, nx, ny);
      if (occupant && occupant.id !== unit.id) continue;
      const step = moveCostInto(state.board, nx, ny, state.tide, unit, fromHeight);
      const total = current.cost + step;
      if (total > budget) continue;
      const key = tileKey(nx, ny);
      if (!best.has(key) || total < best.get(key).cost) {
        const node = { x: nx, y: ny, cost: total, path: current.path.concat([{ x: nx, y: ny }]) };
        best.set(key, node);
        frontier.push(node);
      }
    }
  }
  return best;
}

// Shooting range grows when the attacker stands above the target: the one
// rule, applied to every weapon and ability in the game.
export function effectiveRange(state, attacker, target, baseRange) {
  const bonus = rangeBonusFromHeight(
    heightAt(state.board, attacker.x, attacker.y),
    heightAt(state.board, target.x, target.y));
  return baseRange + bonus;
}

export function inRange(state, attacker, target, baseRange) {
  const distance = manhattan(attacker.x, attacker.y, target.x, target.y);
  return distance >= 1 && distance <= effectiveRange(state, attacker, target, baseRange);
}

// Every tile a unit could shoot at from where it stands, for the red
// attack overlay. Height bonus uses each tile's own height, so the overlay
// visibly reaches farther downhill than uphill.
export function attackTiles(state, unit, baseRange) {
  const tiles = [];
  const myHeight = heightAt(state.board, unit.x, unit.y);
  for (let y = 0; y < BOARD_H; y += 1) {
    for (let x = 0; x < BOARD_W; x += 1) {
      const distance = manhattan(unit.x, unit.y, x, y);
      const reach = baseRange + rangeBonusFromHeight(myHeight, heightAt(state.board, x, y));
      if (distance >= 1 && distance <= reach) tiles.push({ x, y });
    }
  }
  return tiles;
}

export function nearestEnemy(state, unit) {
  let bestUnit = null;
  let bestDistance = Infinity;
  for (const other of state.units) {
    if (!other.alive || other.side === unit.side) continue;
    const distance = manhattan(unit.x, unit.y, other.x, other.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestUnit = other;
    }
  }
  return bestUnit;
}
