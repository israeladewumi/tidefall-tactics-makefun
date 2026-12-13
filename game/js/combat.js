// combat.js - hit chances, damage, counterattacks and score maths.
// Every number the damage preview shows is computed here, itemised line by
// line, so the player can see exactly why a shot might miss: reef cover,
// tide spray, shooting uphill, ink in the eyes. Score is itemised too:
// damage, height, flank and mark multipliers, then the kill bonus.

import { coverAt, heightAt, terrainAt } from './terrain.js';
import { sprayPenalty } from './tide.js';
import { clamp, manhattan } from './rng.js';
import { effectiveRange } from './pathfinding.js';

export function isFlanking(state, attacker, target) {
  // Flanking: another ally of the attacker stands beside the target.
  return state.units.some((u) => u.alive && u.id !== attacker.id &&
    u.side === attacker.side && manhattan(u.x, u.y, target.x, target.y) === 1);
}

export function besideLantern(state, unit) {
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]]) {
    const tile = terrainAt(state.board, unit.x + dx, unit.y + dy);
    if (tile && tile.code === 'L') return true;
  }
  return false;
}

// The full preview: hit chance, damage range, counterattack, and every
// modifier as a readable line. opts: {ignoreCover, bonusDamage, abilityName}
export function previewAttack(state, attacker, target, opts) {
  const options = opts || {};
  const atkHeight = heightAt(state.board, attacker.x, attacker.y);
  const defHeight = heightAt(state.board, target.x, target.y);
  const heightDiff = atkHeight - defHeight;
  const targetTile = terrainAt(state.board, target.x, target.y);
  const lines = [];
  let hit = 90;
  lines.push({ label: 'Base aim', value: '90%' });

  const cover = options.ignoreCover ? 0 : coverAt(state.board, target.x, target.y);
  if (cover > 0) {
    hit -= cover;
    lines.push({ label: targetTile.name + ' cover', value: '-' + cover + '%' });
  } else if (options.ignoreCover && coverAt(state.board, target.x, target.y) > 0) {
    lines.push({ label: 'Pierces cover', value: 'ignored' });
  }
  if (heightDiff > 0) {
    hit += heightDiff * 5;
    lines.push({ label: 'High ground +' + heightDiff, value: '+' + heightDiff * 5 + '% hit, +' + heightDiff + ' dmg, +' + heightDiff + ' range' });
  } else if (heightDiff < 0) {
    hit += heightDiff * 5;
    lines.push({ label: 'Shooting uphill ' + heightDiff, value: heightDiff * 5 + '% hit' });
  }
  const spray = sprayPenalty(state.board, target, state.tide);
  if (spray > 0) {
    hit -= spray;
    lines.push({ label: 'Tide spray', value: '-' + spray + '%' });
  }
  if (attacker.status.blinded > 0) {
    hit -= 20;
    lines.push({ label: 'Ink blinded', value: '-20%' });
  }
  if (attacker.status.glow > 0) {
    hit += 15;
    lines.push({ label: 'Lantern Glow', value: '+15%' });
  }
  if (besideLantern(state, attacker)) {
    hit += 10;
    lines.push({ label: 'Beside lantern post', value: '+10%' });
  }
  if (attacker.trait === 'sniper' && heightDiff > 0) {
    hit += 10;
    lines.push({ label: 'Heron sniper eye', value: '+10%' });
  }
  hit = clamp(hit, 5, 100);

  const flanking = isFlanking(state, attacker, target);
  const marked = target.status.marked > 0;
  let damage = attacker.atk - target.def + Math.max(0, heightDiff);
  if (flanking) damage += 2;
  if (marked) damage += 3;
  if (options.bonusDamage) damage += options.bonusDamage;
  if (target.trait === 'armour') damage -= 2;
  if (attacker.trait === 'swim' && state.tide >= heightAt(state.board, attacker.x, attacker.y)) damage += 2;
  damage = Math.max(1, damage);

  const distance = manhattan(attacker.x, attacker.y, target.x, target.y);
  const reach = effectiveRange(state, attacker, target, attacker.range);
  let counter = null;
  const counterReach = effectiveRange(state, target, attacker, target.range);
  if (distance <= counterReach && !options.noCounter) {
    counter = {
      hit: clamp(80 - coverAt(state.board, attacker.x, attacker.y), 5, 100),
      damage: Math.max(1, Math.round((target.atk - attacker.def) * 0.7)),
    };
  }

  return {
    hit, damage, damageMin: Math.max(1, damage - 1), damageMax: damage + 1,
    heightDiff, flanking, marked, cover, spray, lines, counter,
    distance, reach, inRange: distance >= 1 && distance <= reach,
    lethal: damage - 1 >= target.hp + target.status.shield,
  };
}

// Why did that miss? The biggest single penalty gets named in the log.
export function missReason(preview, targetTileName) {
  const penalties = [];
  if (preview.cover > 0) penalties.push({ amount: preview.cover, text: targetTileName + ' cover ' + preview.cover + '%' });
  if (preview.spray > 0) penalties.push({ amount: preview.spray, text: 'tide spray ' + preview.spray + '%' });
  if (preview.heightDiff < 0) penalties.push({ amount: -preview.heightDiff * 5, text: 'shooting uphill' });
  penalties.sort((a, b) => b.amount - a.amount);
  return penalties.length ? penalties[0].text : 'a clean dodge';
}

// Score maths, shown on the HUD exactly as computed here.
export function scoreForHit(damage, preview, killed, target) {
  let points = damage * 1000;
  const parts = [damage + ' dmg x 1,000'];
  if (preview.heightDiff > 0) {
    const mult = 1 + preview.heightDiff * 0.25;
    points = Math.round(points * mult);
    parts.push('height x' + mult.toFixed(2));
  }
  if (preview.flanking) {
    points = Math.round(points * 1.25);
    parts.push('flank x1.25');
  }
  if (preview.marked) {
    points = Math.round(points * 1.2);
    parts.push('marked x1.20');
  }
  if (killed) {
    const bonus = target.isBoss ? 150000 : Math.round(25000 * (target.scoreMul || 1));
    points += bonus;
    parts.push('kill +' + bonus.toLocaleString('en-GB'));
  }
  return { points, math: parts.join(' x ').replace(' x kill', ' + kill') + ' = ' + points.toLocaleString('en-GB') };
}

// Resolve one attack. Mutates hp and status; returns everything the caller
// needs for log lines, score and statistics. Death is flagged, not removed.
export function resolveAttack(state, attacker, target, opts) {
  const options = opts || {};
  const preview = previewAttack(state, attacker, target, options);
  const targetTile = terrainAt(state.board, target.x, target.y);
  const roll = state.rng.next() * 100;
  const result = { preview, hit: roll < preview.hit, damage: 0, killed: false,
                   counterDamage: 0, counterHit: false, thorns: 0, shieldAbsorbed: 0 };
  if (!result.hit) {
    result.missText = missReason(preview, targetTile.name.toLowerCase());
    return result;
  }
  let damage = preview.damage + state.rng.int(-1, 1);
  damage = Math.max(1, damage);
  if (target.status.shield > 0) {
    result.shieldAbsorbed = Math.min(target.status.shield, damage);
    target.status.shield -= result.shieldAbsorbed;
    damage -= result.shieldAbsorbed;
  }
  result.damage = damage;
  target.hp -= damage;
  if (attacker.trait === 'ink' && target.hp > 0) target.status.blinded = 1;
  if (target.hp <= 0) {
    target.hp = 0;
    target.alive = false;
    result.killed = true;
    return result;
  }
  // Thorns answer melee; the Urchin Choir answers everything in phase 2.
  const distance = manhattan(attacker.x, attacker.y, target.x, target.y);
  if (target.trait === 'thorns' && (distance === 1 || (target.isBoss && target.phase === 2))) {
    result.thorns = target.isBoss && target.phase === 2 ? 3 : 2;
    attacker.hp -= result.thorns;
    if (attacker.hp <= 0) { attacker.hp = 0; attacker.alive = false; }
  }
  // Counterattack if the target still stands and can reach back.
  if (preview.counter && attacker.alive) {
    const counterRoll = state.rng.next() * 100;
    result.counterHit = counterRoll < preview.counter.hit;
    if (result.counterHit) {
      result.counterDamage = preview.counter.damage;
      if (attacker.status.shield > 0) {
        const absorbed = Math.min(attacker.status.shield, result.counterDamage);
        attacker.status.shield -= absorbed;
        result.counterDamage -= absorbed;
      }
      attacker.hp -= result.counterDamage;
      if (attacker.hp <= 0) { attacker.hp = 0; attacker.alive = false; }
    }
  }
  return result;
}
