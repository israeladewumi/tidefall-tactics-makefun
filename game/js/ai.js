// ai.js - how the Drowned Court fights, and the bot that playtests the crew.
// Enemies value height, cover and dry feet, hunt the weakest crew member in
// reach, and flee rising flood. The player bot uses the same scoring brain
// with ability combos switched on: mark then harpoon, push into flood, mend
// the hurt. If the bot can finish all 8 maps, a human certainly can.

import { coverAt, heightAt, isFlooded } from './terrain.js';
import { manhattan } from './rng.js';
import { reachableTiles, inRange } from './pathfinding.js';
import { previewAttack } from './combat.js';
import { abilityReady, aliveCourt, aliveCrew, doAbility, doAttack, doMove, doWait } from './state.js';

function tileValue(state, unit, x, y) {
  let value = 0;
  value += heightAt(state.board, x, y) * 6; // high ground shoots farther
  value += coverAt(state.board, x, y) * 0.25;
  if (isFlooded(state.board, x, y, state.tide) && !unit.swimming && !unit.flying) value -= 60;
  if (heightAt(state.board, x, y) === state.tide + 1 && !unit.swimming && !unit.flying) value -= 14;
  return value;
}

function foesOf(state, unit) {
  return state.units.filter((u) => u.alive && u.side !== unit.side);
}

function alliesOf(state, unit) {
  return state.units.filter((u) => u.alive && u.side === unit.side);
}

// Best attack available from a given tile, scored by expected damage,
// kill value and how weak the target already is.
function bestAttackFrom(state, unit, x, y) {
  const ghost = { ...unit, x, y };
  let best = null;
  for (const foe of foesOf(state, unit)) {
    if (!inRange(state, ghost, foe, unit.range)) continue;
    const preview = previewAttack(state, ghost, foe, {});
    let score = (preview.hit / 100) * preview.damage * 10;
    if (preview.damage >= foe.hp) score += 120; // finish them
    score += (1 - foe.hp / foe.maxHp) * 30; // hunt the weakest
    if (foe.isBoss) score += 18;
    if (preview.counter) score -= preview.counter.damage * 3;
    if (!best || score > best.score) best = { target: foe, preview, score };
  }
  return best;
}

export function planUnitTurn(state, unit) {
  const reachable = reachableTiles(state, unit);
  const foes = foesOf(state, unit);
  let bestPlan = null;
  for (const node of reachable.values()) {
    const attack = bestAttackFrom(state, unit, node.x, node.y);
    let score = tileValue(state, unit, node.x, node.y) - node.cost * 0.6;
    // Danger: tiles many foes can reach next turn are worth less, unless
    // the unit is a tank built to stand there.
    let danger = 0;
    for (const foe of foes) {
      if (manhattan(node.x, node.y, foe.x, foe.y) <= foe.move + foe.range) danger += foe.atk;
    }
    score -= danger * (unit.def >= 3 ? 0.35 : 1.05);
    if (attack) score += attack.score;
    else {
      const nearest = Math.min(...foesOf(state, unit).map((f) => manhattan(node.x, node.y, f.x, f.y)));
      score -= nearest * 7; // close the distance when nothing is in reach
    }
    if (!bestPlan || score > bestPlan.score) {
      bestPlan = { x: node.x, y: node.y, attack, score };
    }
  }
  return bestPlan;
}

// Enemy turn: boss specials first, then the scored move-and-attack plan.
export function takeEnemyTurn(state, unit) {
  if (unit.isBoss && unit.phase === 2 && unit.kindId === 'boss-sister-current') {
    const crew = aliveCrew(state).sort((a, b) =>
      manhattan(unit.x, unit.y, a.x, a.y) - manhattan(unit.x, unit.y, b.x, b.y))[0];
    if (crew && manhattan(unit.x, unit.y, crew.x, crew.y) <= 4) {
      // Riptide drags the nearest crew member toward her and the flood.
      const dx = Math.sign(unit.x - crew.x);
      const dy = Math.sign(unit.y - crew.y);
      for (let i = 0; i < 2; i += 1) {
        const nx = crew.x + dx;
        const ny = crew.y + dy;
        if (state.units.some((u) => u.alive && u.x === nx && u.y === ny)) break;
        crew.x = nx;
        crew.y = ny;
      }
    }
  }
  const plan = planUnitTurn(state, unit);
  if (!plan) { doWait(state, unit); return; }
  doMove(state, unit, plan.x, plan.y);
  if (state.over) return;
  const attack = bestAttackFrom(state, unit, unit.x, unit.y);
  if (attack && attack.preview.inRange) doAttack(state, unit, attack.target, {});
  else doWait(state, unit);
}

// Player bot turn: ability combos first, then the scored plan. This is the
// playtest pilot and also the demo brain behind the staged screenshots.
export function takeBotTurn(state, unit) {
  const foes = foesOf(state, unit);
  const allies = alliesOf(state, unit);
  const plan = planUnitTurn(state, unit);
  if (plan) doMove(state, unit, plan.x, plan.y);
  if (state.over) return;

  const inAbilityRange = (target, range) =>
    manhattan(unit.x, unit.y, target.x, target.y) <= range + 1;

  // Mend anyone badly hurt before anything clever.
  if (unit.abilities.includes('mend') && abilityReady(unit, 'mend')) {
    const hurt = allies.filter((a) => a.hp <= a.maxHp * 0.55)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (hurt && inAbilityRange(hurt, 3)) { doAbility(state, unit, 'mend', hurt); return; }
  }
  // Mark the toughest foe so the harpooner can cash it in.
  if (unit.abilities.includes('markPrey') && abilityReady(unit, 'markPrey')) {
    const target = foes.filter((f) => f.status.marked === 0 && inAbilityRange(f, 5))
      .sort((a, b) => (b.isBoss - a.isBoss) || b.hp - a.hp)[0];
    if (target) { doAbility(state, unit, 'markPrey', target); return; }
  }
  // Push anyone standing where the flood can finish the job.
  if (unit.abilities.includes('surgePush') && abilityReady(unit, 'surgePush')) {
    const target = foes.find((f) => inAbilityRange(f, 3) && !f.swimming && !f.flying &&
      heightAt(state.board, f.x, f.y) <= state.tide + 1);
    if (target && state.round >= 3) { doAbility(state, unit, 'surgePush', target); return; }
  }
  // Net the boss or the fastest threat.
  if (unit.abilities.includes('castNet') && abilityReady(unit, 'castNet')) {
    const target = foes.filter((f) => f.status.rooted === 0 && inAbilityRange(f, 3))
      .sort((a, b) => (b.isBoss - a.isBoss) || b.speed - a.speed)[0];
    if (target && (target.isBoss || state.round >= 2)) { doAbility(state, unit, 'castNet', target); return; }
  }
  // Piercing harpoon through cover at marked or covered targets.
  if (unit.abilities.includes('piercingHarpoon') && abilityReady(unit, 'piercingHarpoon')) {
    const target = foes.filter((f) => inAbilityRange(f, 5) &&
      (f.status.marked > 0 || coverAt(state.board, f.x, f.y) >= 20))
      .sort((a, b) => b.hp - a.hp)[0];
    if (target) { doAbility(state, unit, 'piercingHarpoon', target); return; }
  }
  if (unit.abilities.includes('lanternGlow') && abilityReady(unit, 'lanternGlow') && state.round >= 2) {
    doAbility(state, unit, 'lanternGlow', null);
    return;
  }
  if (unit.abilities.includes('shellWall') && abilityReady(unit, 'shellWall')) {
    const hurt = allies.filter((a) => a.id !== unit.id && a.status.shield === 0 &&
      a.hp <= a.maxHp * 0.7 && inAbilityRange(a, 2))[0];
    if (hurt) { doAbility(state, unit, 'shellWall', hurt); return; }
  }
  if (unit.abilities.includes('diveStrike') && abilityReady(unit, 'diveStrike')) {
    const target = foes.filter((f) => inAbilityRange(f, 2)).sort((a, b) => a.hp - b.hp)[0];
    if (target) { doAbility(state, unit, 'diveStrike', target); return; }
  }
  if (unit.abilities.includes('anchorShot') && abilityReady(unit, 'anchorShot')) {
    const target = foes.filter((f) => f.status.rooted === 0 && inAbilityRange(f, 4))
      .sort((a, b) => (b.isBoss - a.isBoss) || b.speed - a.speed)[0];
    if (target && target.isBoss) { doAbility(state, unit, 'anchorShot', target); return; }
  }
  if (unit.abilities.includes('brineSnare') && abilityReady(unit, 'brineSnare')) {
    const target = foes.find((f) => inAbilityRange(f, 3) &&
      foes.some((other) => other.id !== f.id && manhattan(other.x, other.y, f.x, f.y) <= 1));
    if (target) { doAbility(state, unit, 'brineSnare', target); return; }
  }
  if (unit.abilities.includes('shoulderSlam') && abilityReady(unit, 'shoulderSlam')) {
    const target = foes.find((f) => manhattan(unit.x, unit.y, f.x, f.y) === 1);
    if (target) { doAbility(state, unit, 'shoulderSlam', target); return; }
  }
  if (unit.abilities.includes('ebbPull') && abilityReady(unit, 'ebbPull')) {
    const target = foes.find((f) => inAbilityRange(f, 3) &&
      heightAt(state.board, f.x, f.y) >= 3);
    if (target) { doAbility(state, unit, 'ebbPull', target); return; }
  }
  const attack = bestAttackFrom(state, unit, unit.x, unit.y);
  if (attack && attack.preview.inRange) { doAttack(state, unit, attack.target, {}); return; }
  doWait(state, unit);
}

// Play a whole battle bot-versus-AI. Returns the finished state; used by the
// headless playtest to prove every map ends with no errors.
export function playBotBattle(state, maxTurns) {
  let turns = 0;
  const limit = maxTurns || 600;
  while (!state.over && turns < limit) {
    const unit = state.units.find((u) => u.id === state.queue[state.queueIndex]);
    if (!unit || !unit.alive) break;
    if (unit.side === 'crew') takeBotTurn(state, unit);
    else takeEnemyTurn(state, unit);
    turns += 1;
  }
  return { state, turns, finished: state.over, outcome: state.outcome,
           crewLeft: aliveCrew(state).length, courtLeft: aliveCourt(state).length };
}
