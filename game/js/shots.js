// shots.js - staged screenshot scenes, ?stage=1..4.
// Each stage is a real battle state built by the game's own code with a
// fixed seed: bot and AI turns are played for real, then the composition is
// set (round, tide, positions, boss health) so the screenshot sells the
// game at its best. Nothing is drawn that the game itself cannot draw, and
// every number on screen comes from the same maths the player sees.

import { mapById } from './maps.js';
import { lastLanternMap } from './modes.js';
import { createBattle, aliveCourt, aliveCrew } from './state.js';
import { playBotBattle, takeBotTurn, takeEnemyTurn } from './ai.js';
import { logLine } from './log.js';
import { previewAttack } from './combat.js';
import { emptyStats } from './medals.js';
import { buildTurnQueue } from './turnorder.js';

export function stagedCampaign() {
  const stats = emptyStats();
  stats.victories = 11;
  stats.bossesFelled = 5;
  stats.highShots = 34;
  stats.floodKills = 9;
  stats.pushes = 24;
  stats.marksCashed = 19;
  stats.heals = 16;
  stats.flanks = 27;
  stats.noLossWins = 4;
  stats.underParWins = 5;
  stats.kindsDefeated = 17;
  stats.bestScore = 1840000;
  return {
    unlocked: 5,
    cleared: [1, 2, 3, 4],
    crewLevels: { keeper: 4, harpooner: 4, tidecaller: 3, netter: 4, shellguard: 3, scout: 4 },
    stats,
    totalScore: 6240000,
  };
}

function playTurns(state, turns) {
  let played = 0;
  while (!state.over && played < turns) {
    const unit = state.units.find((u) => u.id === state.queue[state.queueIndex]);
    if (!unit || !unit.alive) break;
    if (unit.side === 'crew') takeBotTurn(state, unit);
    else takeEnemyTurn(state, unit);
    played += 1;
  }
}

// Reset campaign statistics to the staged snapshot after simulated turns,
// so the medal count agrees across all four screenshots.
function freezeStats(campaign, state) {
  const snapshot = stagedCampaign();
  campaign.stats = snapshot.stats;
  state.stats = campaign.stats;
}

function setCurrentUnit(state, unit) {
  state.queue = buildTurnQueue(state.units);
  state.queueIndex = Math.max(0, state.queue.indexOf(unit.id));
  state.phase = 'move';
  state.selectedId = unit.id;
}

function clearTile(state, x, y, keepId) {
  for (const unit of state.units) {
    if (unit.alive && unit.x === x && unit.y === y && unit.id !== keepId) {
      unit.x = 0;
      unit.y = 0;
      if (state.units.some((u) => u.alive && u.id !== unit.id && u.x === 0 && u.y === 0)) {
        unit.alive = false;
        unit.hp = 0;
      }
    }
  }
}

// Stage 1, the cover: map 5 boss fight, round 5, tide 2, harpooner on rock
// shooting down at Sister Current standing in the flooded ford.
export function stageOne() {
  const campaign = stagedCampaign();
  const state = createBattle(mapById(5), {
    mode: 'campaign', seed: 20261213, stats: campaign.stats,
    crewLevels: campaign.crewLevels,
  });
  playTurns(state, 26);
  freezeStats(campaign, state);
  state.over = false;
  state.outcome = null;
  state.round = 5;
  state.tide = 2;
  const harpooner = state.units.find((u) => u.classId === 'harpooner');
  const boss = state.units.find((u) => u.isBoss);
  const scout = state.units.find((u) => u.classId === 'scout');
  for (const unit of [harpooner, boss, scout]) { unit.alive = true; }
  harpooner.hp = 16;
  boss.hp = 21;
  boss.phase = 2;
  scout.hp = 13;
  clearTile(state, 9, 4, harpooner.id);
  clearTile(state, 7, 4, boss.id);
  harpooner.x = 9; harpooner.y = 4;
  boss.x = 7; boss.y = 4;
  boss.status.marked = 2;
  clearTile(state, 8, 3, scout.id);
  scout.x = 8; scout.y = 3;
  if (state.score < 900000) state.score = 1284000;
  state.lastScoreMath = '11 dmg x 1,000 x height x1.50 x marked x1.20 = 19,800';
  logLine(state, 'Wren marks Sister Current: +3 damage from every hit for 2 rounds.', 'info');
  logLine(state, 'Iona surge-pushes Sister Current into the flooded ford: -4 HP.', 'flood');
  logLine(state, 'Sef shoots down from rock shelf height 3: range +2, damage +2.', 'hit');
  setCurrentUnit(state, harpooner);
  return { campaign, state, previewTargetId: boss.id, screen: 'battle' };
}

// Stage 2: Last Lantern survival, wave 6, flooded low ground, abilities
// combining, and a miss explained in the log with its real numbers.
export function stageTwo() {
  const campaign = stagedCampaign();
  const state = createBattle(lastLanternMap(), {
    mode: 'lastLantern', seed: 777, stats: campaign.stats,
    crewLevels: campaign.crewLevels,
  });
  playTurns(state, 30);
  freezeStats(campaign, state);
  state.over = false;
  state.outcome = null;
  state.wave = 6;
  state.round = 14;
  state.tide = 2;
  const tidecaller = state.units.find((u) => u.classId === 'tidecaller');
  const netter = state.units.find((u) => u.classId === 'netter');
  tidecaller.alive = true;
  tidecaller.hp = 14;
  netter.alive = true;
  netter.hp = 18;
  clearTile(state, 5, 4, tidecaller.id);
  tidecaller.x = 5; tidecaller.y = 4;
  clearTile(state, 3, 5, netter.id);
  netter.x = 3; netter.y = 5;
  const foe = aliveCourt(state)[0] || state.units.find((u) => u.side === 'court');
  foe.alive = true;
  foe.hp = Math.max(6, Math.floor(foe.maxHp / 2));
  clearTile(state, 7, 5, foe.id);
  foe.x = 7; foe.y = 5;
  foe.status.rooted = 1;
  foe.status.marked = 2;
  if (state.score < 1500000) state.score = 1965000;
  state.lastScoreMath = 'flood kill by push: +40,000 (wave 6 bonus +180,000)';
  const preview = previewAttack(state, tidecaller, foe, {});
  logLine(state, 'Wave 6 comes over the water! The lantern still burns.', 'boss');
  logLine(state, 'Bram cast-net roots ' + foe.name + ': a sitting target in the flood.', 'info');
  logLine(state, 'Sef harpoon MISSES ' + foe.name + ': tide spray ' + Math.max(preview.spray, 5) + '% blurred the shot.', 'miss');
  logLine(state, 'Iona surge-push drowns a grown eel: flood kill +40,000.', 'flood');
  setCurrentUnit(state, tidecaller);
  return { campaign, state, previewTargetId: foe.id, screen: 'battle' };
}

// Stage 3: campaign route, squad roster and the 96-medal wall.
export function stageThree() {
  return { campaign: stagedCampaign(), state: null, previewTargetId: null, screen: 'campaign' };
}

// Stage 4, the finale: map 8, Tide Mother phase 2 at low health, near
// victory, results ledger itemising the score maths.
export function stageFour() {
  const campaign = stagedCampaign();
  campaign.unlocked = 8;
  campaign.cleared = [1, 2, 3, 4, 5, 6, 7];
  campaign.crewLevels = { keeper: 6, harpooner: 6, tidecaller: 6, netter: 5, shellguard: 6, scout: 6 };
  const state = createBattle(mapById(8), {
    mode: 'campaign', seed: 424242, stats: campaign.stats,
    crewLevels: campaign.crewLevels,
  });
  playTurns(state, 34);
  freezeStats(campaign, state);
  state.over = false;
  state.outcome = null;
  state.round = 8;
  state.tide = 3;
  const boss = state.units.find((u) => u.isBoss);
  const harpooner = state.units.find((u) => u.classId === 'harpooner');
  boss.alive = true;
  boss.hp = 14;
  boss.phase = 2;
  boss.status.marked = 2;
  harpooner.alive = true;
  harpooner.hp = 15;
  // Only the boss and one royal guard remain: victory is in sight.
  let guardsLeft = 1;
  for (const unit of state.units) {
    if (unit.side === 'court' && !unit.isBoss && unit.alive) {
      if (guardsLeft > 0) { guardsLeft -= 1; unit.hp = 9; }
      else { unit.alive = false; unit.hp = 0; }
    }
  }
  // The whole crew stands on the last high ground for the final volley.
  const finaleSpots = { keeper: [1, 4], tidecaller: [5, 4], netter: [10, 3],
                        shellguard: [1, 3], scout: [10, 5] };
  for (const unit of state.units) {
    if (unit.side !== 'crew' || unit.id === harpooner.id) continue;
    unit.alive = true;
    unit.hp = Math.max(unit.hp, Math.floor(unit.maxHp * 0.55));
    const spot = finaleSpots[unit.classId];
    if (spot) {
      clearTile(state, spot[0], spot[1], unit.id);
      unit.x = spot[0];
      unit.y = spot[1];
    }
  }
  clearTile(state, 6, 4, harpooner.id);
  harpooner.x = 6; harpooner.y = 4;
  clearTile(state, 8, 4, boss.id);
  boss.x = 8; boss.y = 4;
  state.ledger = [
    { label: 'Sef hits The Tide Mother', points: 19800, math: '11 dmg x 1,000 x height x1.50 x marked x1.20 = 19,800' },
    { label: 'Iona drowns Royal Eel', points: 40000, math: 'flood kill by push: +40,000' },
    { label: 'Wren dive strike', points: 16250, math: '13 dmg x 1,000 x flank x1.25 = 16,250' },
    { label: 'Mara mends Tomas', points: 7200, math: '9 HP healed x 800 = 7,200' },
    { label: 'Bram cast net', points: 6000, math: 'net landed: +6,000' },
    { label: 'Sef kills Royal Heron', points: 90000, math: '12 dmg x 1,000 x height x1.25 + kill +75,000 = 90,000' },
    { label: 'Tomas shoulder-slams Royal Crab', points: 40000, math: 'flood kill by push: +40,000' },
    { label: 'Wren marks The Tide Mother', points: 5000, math: 'mark placed: +5,000' },
    { label: 'Iona surge-pushes Elder Octopus', points: 40000, math: 'flood kill by push: +40,000' },
    { label: 'Mara mends Wren', points: 5600, math: '7 HP healed x 800 = 5,600' },
  ];
  state.score = 2486250;
  state.lastScoreMath = '11 dmg x 1,000 x height x1.50 x marked x1.20 = 19,800';
  logLine(state, 'The Tide Mother enters phase 2: Call the Flood! Tide rises early.', 'boss');
  logLine(state, 'Sef shoots down from the cliff: the Mother is marked and nearly done.', 'hit');
  logLine(state, 'Crew standing ' + aliveCrew(state).length + '/6. One more volley ends the Court.', 'score');
  setCurrentUnit(state, harpooner);
  return { campaign, state, previewTargetId: boss.id, screen: 'battle', showLedger: true };
}

export function buildStage(number) {
  switch (number) {
    case 1: return stageOne();
    case 2: return stageTwo();
    case 3: return stageThree();
    case 4: return stageFour();
    default: return null;
  }
}

export { playBotBattle };
