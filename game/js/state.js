// state.js - one battle: creation, unit turns, actions, round flow, endings.
// The player UI, the enemy AI and the headless bot all drive battles through
// the same four actions (doMove, doAttack, doAbility, doWait), so what the
// bot playtests is exactly what the player plays. A map always ends: the
// enemy force falls, the crew falls, or the tide takes the map at the limit.

import { ABILITIES, CLASSES, CREW_NAMES, classStatsAtLevel } from './classes.js';
import { BOSS_BY_ID, enemyTemplate } from './enemies.js';
import { heightAt, isFlooded, terrainAt } from './terrain.js';
import { FLOOD_DAMAGE, tideLevelForRound } from './tide.js';
import { makeRng, manhattan } from './rng.js';
import { logLine } from './log.js';
import { buildTurnQueue, currentUnit } from './turnorder.js';
import { reachableTiles, unitAt } from './pathfinding.js';
import { previewAttack, resolveAttack, scoreForHit } from './combat.js';
import { emptyStats } from './medals.js';
import { waveRoster } from './modes.js';

let nextUnitId = 1;

function blankStatus() {
  return { marked: 0, rooted: 0, slowed: 0, shield: 0, blinded: 0, glow: 0 };
}

export function makeCrewUnit(classId, x, y, level) {
  const cls = CLASSES.find((c) => c.id === classId);
  const stats = classStatsAtLevel(classId, level || 1);
  return {
    id: nextUnitId++, side: 'crew', kindId: classId, classId,
    name: CREW_NAMES[classId], title: cls.name, short: cls.short, role: cls.role,
    x, y, hp: stats.hp, maxHp: stats.hp, atk: stats.atk, def: stats.def,
    move: stats.move, range: stats.range, speed: stats.speed,
    colour: cls.colour, dark: cls.dark, skin: cls.skin, hat: cls.hat,
    flying: Boolean(cls.flying), swimming: false, trait: null, isBoss: false,
    level: level || 1, abilities: cls.abilities.slice(), cooldowns: {},
    status: blankStatus(), alive: true, phase: 1, scoreMul: 1,
  };
}

export function makeEnemyUnit(kindId, x, y) {
  const template = enemyTemplate(kindId);
  const isBoss = Boolean(BOSS_BY_ID[kindId]);
  return {
    id: nextUnitId++, side: 'court', kindId,
    name: template.name, title: isBoss ? 'Boss of the Drowned Court' : template.role,
    short: template.name.split(' ').pop().toUpperCase(),
    x, y, hp: template.hp, maxHp: template.hp, atk: template.atk, def: template.def,
    move: template.move, range: template.range, speed: template.speed,
    colour: template.colour, dark: template.dark, skin: template.colour,
    hat: template.family || 'crab', family: template.family,
    flying: Boolean(template.flying), swimming: Boolean(template.swimming),
    trait: isBoss ? ({ crab: 'armour', eel: 'swim', heron: 'sniper', urchin: 'thorns', octopus: 'ink', ray: 'fly' })[template.family] : template.trait,
    isBoss, level: 1, abilities: [], cooldowns: {},
    status: blankStatus(), alive: true, phase: 1, scoreMul: template.scoreMul || 4,
    special: template.special || null, specialText: template.specialText || null,
  };
}

export function createBattle(mapDef, options) {
  const opts = options || {};
  const state = {
    mode: opts.mode || 'campaign',
    mapDef,
    board: mapDef.rows.map((row) => row.split('')),
    seed: opts.seed || 1,
    rng: makeRng(opts.seed || 1),
    round: 1,
    tide: 0,
    tideBonus: 0,
    units: [],
    queue: [],
    queueIndex: 0,
    phase: 'move', // move -> act -> next unit; 'over' when decided
    score: 0,
    ledger: [],
    lastScoreMath: 'No score yet: land a hit from high ground.',
    log: [],
    stats: opts.stats || emptyStats(),
    wave: 1,
    over: false,
    outcome: null, // 'victory' | 'defeat'
    endReason: '',
    maxRounds: opts.maxRounds || (mapDef.par >= 99 ? 60 : mapDef.par + 9),
    selectedId: null,
    previewTargetId: null,
    banner: '',
  };
  const levels = opts.crewLevels || {};
  CLASSES.forEach((cls, i) => {
    const spot = mapDef.crew[i % mapDef.crew.length];
    state.units.push(makeCrewUnit(cls.id, spot[0], spot[1], levels[cls.id] || 1));
  });
  for (const [kindId, x, y] of mapDef.foes) {
    state.units.push(makeEnemyUnit(kindId, x, y));
  }
  if (mapDef.boss && mapDef.bossAt) {
    state.units.push(makeEnemyUnit(mapDef.boss, mapDef.bossAt[0], mapDef.bossAt[1]));
  }
  state.queue = buildTurnQueue(state.units);
  state.tide = tideLevelForRound(state.round);
  logLine(state, mapDef.name + ': ' + mapDef.objective + '.', 'info');
  logLine(state, 'Round 1. Tide 0. The sand floods when the tide rises in 2 rounds.', 'flood');
  beginUnitTurn(state);
  return state;
}

export function aliveCrew(state) {
  return state.units.filter((u) => u.alive && u.side === 'crew');
}

export function aliveCourt(state) {
  return state.units.filter((u) => u.alive && u.side === 'court');
}

function addScore(state, points, math, label) {
  state.score += points;
  state.lastScoreMath = math;
  state.ledger.push({ label, points, math });
  if (state.ledger.length > 40) state.ledger.splice(0, state.ledger.length - 40);
}

function checkBossPhase(state, unit) {
  if (!unit.isBoss || !unit.alive || unit.phase === 2) return;
  if (unit.hp > unit.maxHp / 2) return;
  unit.phase = 2;
  unit.atk += 2;
  unit.speed += 1;
  logLine(state, unit.name + ' enters phase 2: ' + unit.special + '! ' + unit.specialText, 'boss');
  state.banner = unit.name.toUpperCase() + ' - PHASE 2: ' + String(unit.special).toUpperCase();
  if (unit.kindId === 'boss-mother-net') {
    for (const crew of aliveCrew(state)) crew.status.blinded = Math.max(crew.status.blinded, 1);
  }
  if (unit.kindId === 'boss-tide-mother') {
    state.tideBonus += 1;
    state.tide = Math.min(3, tideLevelForRound(state.round) + state.tideBonus);
    logLine(state, 'The Tide Mother calls the flood: tide rises a round early!', 'flood');
  }
  if (unit.kindId === 'boss-pell') {
    unit.status.rooted = 0;
    unit.status.slowed = 0;
  }
}

function recordKill(state, killer, victim, byFlood) {
  if (victim.side !== 'court') return;
  state.stats.kindsSeen[victim.kindId] = true;
  state.stats.kindsDefeated = Object.keys(state.stats.kindsSeen)
    .filter((id) => !id.startsWith('boss-')).length;
  if (victim.isBoss) state.stats.bossesFelled += 1;
  if (byFlood) state.stats.floodKills += 1;
  logLine(state, victim.name + ' is defeated' + (byFlood ? ' by the flood' : '') + '.', 'kill');
}

export function checkBattleEnd(state) {
  if (state.over) return true;
  if (aliveCrew(state).length === 0) {
    state.over = true;
    state.outcome = 'defeat';
    state.endReason = 'The crew is drowned. The lantern goes out.';
    state.phase = 'over';
    return true;
  }
  if (state.mode !== 'lastLantern' && aliveCourt(state).length === 0) {
    state.over = true;
    state.outcome = 'victory';
    state.endReason = 'The enemy force is defeated. The map is yours before the tide takes it.';
    state.phase = 'over';
    const parBonus = Math.max(0, (state.mapDef.par - state.round + 1)) * 20000;
    const crewBonus = aliveCrew(state).length * 15000;
    if (parBonus + crewBonus > 0) {
      addScore(state, parBonus + crewBonus,
        'victory: par bonus ' + parBonus.toLocaleString('en-GB') + ' + crew standing ' +
        crewBonus.toLocaleString('en-GB') + ' = ' + (parBonus + crewBonus).toLocaleString('en-GB'),
        'Victory bonus');
    }
    state.stats.victories += 1;
    if (aliveCrew(state).length === CLASSES.length) state.stats.noLossWins += 1;
    if (state.round <= state.mapDef.par) state.stats.underParWins += 1;
    state.stats.bestScore = Math.max(state.stats.bestScore, state.score);
    logLine(state, 'VICTORY in round ' + state.round + '. Score ' + state.score.toLocaleString('en-GB') + '.', 'score');
    return true;
  }
  if (state.round > state.maxRounds) {
    state.over = true;
    state.outcome = 'defeat';
    state.endReason = 'The tide took the map. Nobody holds flooded ground forever.';
    state.phase = 'over';
    return true;
  }
  return false;
}

function beginUnitTurn(state) {
  const unit = currentUnit(state);
  if (!unit) return;
  for (const abilityId of Object.keys(unit.cooldowns)) {
    if (unit.cooldowns[abilityId] > 0) unit.cooldowns[abilityId] -= 1;
  }
  state.phase = 'move';
  state.selectedId = unit.id;
  state.previewTargetId = null;
}

function endUnitTurn(state) {
  const unit = currentUnit(state);
  if (unit) {
    for (const key of ['marked', 'rooted', 'slowed', 'blinded', 'glow']) {
      if (unit.status[key] > 0) unit.status[key] -= 1;
    }
  }
  state.queueIndex += 1;
  while (state.queueIndex < state.queue.length) {
    const next = state.units.find((u) => u.id === state.queue[state.queueIndex]);
    if (next && next.alive) break;
    state.queueIndex += 1;
  }
  if (checkBattleEnd(state)) return;
  if (state.queueIndex >= state.queue.length) {
    startNextRound(state);
    if (checkBattleEnd(state)) return;
  }
  beginUnitTurn(state);
}

function startNextRound(state) {
  state.round += 1;
  const oldTide = state.tide;
  // Last Lantern survival runs an 8-round tide cycle: the sea rises, peaks,
  // and falls back, so a long hold stays playable instead of drowning out.
  const tideRound = state.mode === 'lastLantern' ? ((state.round - 1) % 8) + 1 : state.round;
  state.tide = Math.min(3, tideLevelForRound(tideRound) + state.tideBonus);
  if (state.mode === 'lastLantern' && state.tide < oldTide) {
    logLine(state, 'The tide falls back. Breathe, mend, reposition.', 'flood');
  }
  if (state.tide > oldTide) {
    logLine(state, 'THE TIDE RISES to ' + state.tide + '. Low ground floods!', 'flood');
    state.banner = 'THE TIDE RISES: TIDE ' + state.tide;
  }
  // Flood water hurts everyone caught standing in it, swimmers excepted.
  for (const unit of state.units) {
    if (!unit.alive || unit.flying || unit.swimming) continue;
    if (!isFlooded(state.board, unit.x, unit.y, state.tide)) continue;
    unit.hp -= FLOOD_DAMAGE;
    logLine(state, unit.name + ' stands in flood water: -' + FLOOD_DAMAGE + ' HP.', 'flood');
    if (unit.hp <= 0) {
      unit.hp = 0;
      unit.alive = false;
      recordKill(state, null, unit, true);
    } else {
      checkBossPhase(state, unit);
    }
  }
  const tideMother = state.units.find((u) => u.alive && u.kindId === 'boss-tide-mother' && u.phase === 2);
  if (tideMother && isFlooded(state.board, tideMother.x, tideMother.y, state.tide)) {
    tideMother.hp = Math.min(tideMother.maxHp, tideMother.hp + 4);
    logLine(state, 'The Tide Mother drinks the flood: +4 HP.', 'boss');
  }
  if (state.mode === 'lastLantern' && aliveCourt(state).length === 0 && !state.over) {
    state.wave += 1;
    const roster = waveRoster(state.wave, state.rng);
    for (const [kindId, x, y] of roster) {
      if (!unitAt(state.units, x, y)) state.units.push(makeEnemyUnit(kindId, x, y));
    }
    if (state.wave % 4 === 0) {
      const bossIds = Object.keys(BOSS_BY_ID);
      const bossId = bossIds[(state.wave / 4 - 1) % bossIds.length];
      if (!unitAt(state.units, 10, 4)) state.units.push(makeEnemyUnit(bossId, 10, 4));
    }
    const waveBonus = state.wave * 30000;
    addScore(state, waveBonus, 'wave ' + state.wave + ' reached: +' + waveBonus.toLocaleString('en-GB'), 'Wave bonus');
    logLine(state, 'Wave ' + state.wave + ' comes over the water!', 'boss');
    state.banner = 'WAVE ' + state.wave;
  }
  state.queue = buildTurnQueue(state.units);
  state.queueIndex = 0;
}

// --- The four actions -------------------------------------------------------

export function doMove(state, unit, x, y) {
  if (state.over || state.phase !== 'move') return false;
  const reachable = reachableTiles(state, unit);
  const node = reachable.get(x + ',' + y);
  if (!node) return false;
  const fromHeight = heightAt(state.board, unit.x, unit.y);
  unit.x = x;
  unit.y = y;
  const toHeight = heightAt(state.board, x, y);
  if (node.cost > 0) {
    logLine(state, unit.name + ' moves to ' + terrainAt(state.board, x, y).name.toLowerCase() +
      ' (height ' + toHeight + (toHeight > fromHeight ? ', high ground: shoots farther' : '') + ').', 'info');
  }
  state.phase = 'act';
  return true;
}

export function doAttack(state, attacker, target, opts) {
  if (state.over) return null;
  const options = opts || {};
  const preview = previewAttack(state, attacker, target, options);
  if (!preview.inRange && !options.ability) return null;
  const result = resolveAttack(state, attacker, target, options);
  const weapon = options.abilityName || 'attack';
  if (!result.hit) {
    logLine(state, attacker.name + ' ' + weapon + ' MISSES ' + target.name + ': ' + result.missText + '.', 'miss');
  } else {
    logLine(state, attacker.name + ' ' + weapon + ' hits ' + target.name + ' for ' +
      (result.damage + result.shieldAbsorbed) + ' damage' +
      (result.shieldAbsorbed ? ' (' + result.shieldAbsorbed + ' eaten by shell shield)' : '') +
      (preview.heightDiff > 0 ? ' from high ground +' + preview.heightDiff : '') +
      (preview.flanking ? ', flanking' : '') + (preview.marked ? ', marked' : '') + '.', 'hit');
    if (attacker.side === 'crew') {
      if (preview.heightDiff > 0) state.stats.highShots += 1;
      if (preview.flanking) state.stats.flanks += 1;
      if (preview.marked) state.stats.marksCashed += 1;
      const scored = scoreForHit(result.damage + result.shieldAbsorbed, preview, result.killed, target);
      addScore(state, scored.points, scored.math, attacker.name + ' hits ' + target.name);
    }
    if (result.thorns > 0) {
      logLine(state, 'Thorns answer: ' + attacker.name + ' takes ' + result.thorns + ' damage back.', 'miss');
    }
    if (result.counterHit) {
      logLine(state, target.name + ' counterattacks ' + attacker.name + ' for ' + result.counterDamage + '.', 'hit');
    }
    if (result.killed) recordKill(state, attacker, target, false);
    else checkBossPhase(state, target);
  }
  if (!options.keepTurn) endUnitTurn(state);
  return result;
}

function pushUnit(state, pusher, target, steps, toward) {
  let moved = 0;
  for (let i = 0; i < steps; i += 1) {
    const dx = Math.sign(target.x - pusher.x) * (toward ? -1 : 1);
    const dy = Math.sign(target.y - pusher.y) * (toward ? -1 : 1);
    // Push along the dominant axis so the shove reads clearly on screen.
    const useX = Math.abs(target.x - pusher.x) >= Math.abs(target.y - pusher.y);
    const nx = target.x + (useX ? dx : 0);
    const ny = target.y + (useX ? 0 : dy);
    if (nx < 0 || ny < 0 || nx >= 12 || ny >= 9) break;
    if (unitAt(state.units, nx, ny)) break;
    target.x = nx;
    target.y = ny;
    moved += 1;
  }
  if (moved > 0 && pusher.side === 'crew') state.stats.pushes += 1;
  if (moved > 0 && !target.flying && !target.swimming &&
      isFlooded(state.board, target.x, target.y, state.tide)) {
    target.hp -= 4;
    logLine(state, target.name + ' lands in flood water: -4 HP. The tide does the killing.', 'flood');
    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      recordKill(state, pusher, target, true);
      if (pusher.side === 'crew') {
        addScore(state, 40000, 'flood kill by push: +40,000', pusher.name + ' drowns ' + target.name);
      }
    } else {
      checkBossPhase(state, target);
    }
  }
  return moved;
}

export function abilityReady(unit, abilityId) {
  return (unit.cooldowns[abilityId] || 0) <= 0;
}

export function doAbility(state, unit, abilityId, target) {
  if (state.over) return false;
  const ability = ABILITIES[abilityId];
  if (!ability || !abilityReady(unit, abilityId)) return false;
  if (target && manhattan(unit.x, unit.y, target.x, target.y) > ability.range + 2) return false;
  unit.cooldowns[abilityId] = ability.cooldown + 1;
  logLine(state, unit.name + ' uses ' + ability.name + (target ? ' on ' + target.name : '') + '.', 'info');
  switch (abilityId) {
    case 'mend': {
      const healed = Math.min(9, target.maxHp - target.hp);
      target.hp += healed;
      state.stats.heals += 1;
      logLine(state, target.name + ' mended for ' + healed + ' HP by lantern light.', 'heal');
      addScore(state, healed * 800, healed + ' HP healed x 800 = ' + (healed * 800).toLocaleString('en-GB'), 'Mend');
      break;
    }
    case 'lanternGlow':
      for (const ally of state.units) {
        if (ally.alive && ally.side === unit.side) ally.status.glow = 2;
      }
      logLine(state, 'Lantern Glow: the whole crew aims surer (+15 hit, 2 rounds).', 'heal');
      break;
    case 'piercingHarpoon':
      doAttack(state, unit, target, { ignoreCover: true, bonusDamage: target.status.marked > 0 ? 4 : 1,
        ability: true, abilityName: 'piercing harpoon', keepTurn: true });
      break;
    case 'anchorShot': {
      const result = doAttack(state, unit, target, { ability: true, abilityName: 'anchor shot', keepTurn: true });
      if (result && result.hit && target.alive) {
        target.status.rooted = 1;
        logLine(state, target.name + ' is anchored: rooted next turn.', 'info');
      }
      break;
    }
    case 'surgePush':
      pushUnit(state, unit, target, 2, false);
      break;
    case 'ebbPull':
      pushUnit(state, unit, target, 2, true);
      break;
    case 'castNet':
      target.status.rooted = 1;
      target.status.slowed = 2;
      logLine(state, target.name + ' is netted: rooted, then slowed. A sitting target.', 'info');
      addScore(state, 6000, 'net landed: +6,000', 'Cast Net');
      break;
    case 'brineSnare': {
      const victims = state.units.filter((u) => u.alive && u.side !== unit.side &&
        manhattan(u.x, u.y, target.x, target.y) <= 1);
      for (const victim of victims) {
        victim.hp -= 4;
        victim.status.slowed = Math.max(victim.status.slowed, 1);
        logLine(state, 'Brine burst stings ' + victim.name + ' for 4 and slows it.', 'hit');
        if (victim.hp <= 0) { victim.hp = 0; victim.alive = false; recordKill(state, unit, victim, false); }
        else checkBossPhase(state, victim);
      }
      addScore(state, victims.length * 9000, victims.length + ' caught in brine x 9,000', 'Brine Snare');
      break;
    }
    case 'shellWall':
      target.status.shield += 8;
      logLine(state, target.name + ' gains an 8 HP shell shield.', 'heal');
      break;
    case 'shoulderSlam': {
      const result = doAttack(state, unit, target, { bonusDamage: 2, ability: true,
        abilityName: 'shoulder slam', keepTurn: true });
      if (result && result.hit && target.alive) pushUnit(state, unit, target, 1, false);
      break;
    }
    case 'markPrey':
      target.status.marked = 2;
      logLine(state, target.name + ' is marked by Wren: +3 damage from every hit for 2 rounds.', 'info');
      addScore(state, 5000, 'mark placed: +5,000', 'Mark Prey');
      break;
    case 'diveStrike': {
      const heightBonus = Math.max(0, heightAt(state.board, unit.x, unit.y) - heightAt(state.board, target.x, target.y));
      doAttack(state, unit, target, { bonusDamage: 2 + heightBonus, ability: true,
        abilityName: 'dive strike', keepTurn: true });
      break;
    }
    default:
      return false;
  }
  endUnitTurn(state);
  return true;
}

export function doWait(state, unit) {
  if (state.over) return false;
  logLine(state, unit.name + ' waits, watching the water.', 'info');
  endUnitTurn(state);
  return true;
}

export { currentUnit };
