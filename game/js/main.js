// main.js - boot, screen flow, render loop and battle interaction.
// Screens: title (3 modes), campaign route, battle, help overlay. Enemy
// turns resolve on a short timer so the player watches the Court move.
// ?stage=1..4 renders the staged screenshot scenes at a fixed time;
// ?seed=N makes a skirmish reproducible. No network, no assets, no build.

import { LAYOUT, drawBackdrop, drawBoard, tileCentre } from './art.js';
import { drawAbilityButtons, drawBanner, drawBottomHud, drawHeader,
         drawLogPanel, drawPreviewPanel, drawTurnStrip, drawUnitCard } from './hud.js';
import { drawCampaignScreen, drawHelpOverlay, drawLedgerPanel, drawTitleScreen } from './screens.js';
import { drawUnitSprite, drawUnitVitals } from './sprites.js';
import { attachInput, boardTileAt, buttonAt, CURSOR_KEYS } from './input.js';
import { ABILITIES, CLASSES } from './classes.js';
import { mapById } from './maps.js';
import { lastLanternMap, makeSkirmishMap } from './modes.js';
import { emptyStats } from './medals.js';
import { makeRng } from './rng.js';
import { attackTiles, inRange, reachableTiles, unitAt } from './pathfinding.js';
import { previewAttack } from './combat.js';
import { currentUnit } from './turnorder.js';
import { createBattle, doAbility, doAttack, doMove, doWait } from './state.js';
import { takeEnemyTurn } from './ai.js';
import { buildStage } from './shots.js';
import { isMuted, setMuted, sfx } from './audio.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const stageNumber = Number(params.get('stage') || 0);

function freshCampaign() {
  return {
    unlocked: 1,
    cleared: [],
    crewLevels: Object.fromEntries(CLASSES.map((c) => [c.id, 1])),
    stats: emptyStats(),
    totalScore: 0,
  };
}

function loadCampaign() {
  try {
    const raw = window.localStorage.getItem('tidefall-tactics-campaign');
    if (!raw) return freshCampaign();
    const saved = JSON.parse(raw);
    const campaign = freshCampaign();
    campaign.unlocked = saved.unlocked || 1;
    campaign.cleared = saved.cleared || [];
    campaign.crewLevels = { ...campaign.crewLevels, ...(saved.crewLevels || {}) };
    campaign.stats = { ...emptyStats(), ...(saved.stats || {}) };
    campaign.totalScore = saved.totalScore || 0;
    return campaign;
  } catch (error) {
    return freshCampaign();
  }
}

function saveCampaign() {
  if (stageNumber) return;
  try {
    window.localStorage.setItem('tidefall-tactics-campaign', JSON.stringify(app.campaign));
  } catch (error) {
    // Private browsing: the game still plays, progress just does not persist.
  }
}

const app = {
  screen: 'title',
  campaign: stageNumber ? freshCampaign() : loadCampaign(),
  state: null,
  help: false,
  counted: false,
  bannerText: '',
  bannerUntil: 0,
  enemyTimer: 0,
  view: {
    buttons: [],
    cursor: { x: 5, y: 4 },
    hoverTile: null,
    armedAbility: null,
    previewTargetId: null,
    showLedger: false,
  },
};

if (stageNumber) {
  const staged = buildStage(stageNumber);
  if (staged) {
    app.campaign = staged.campaign;
    app.state = staged.state;
    app.screen = staged.screen;
    app.view.previewTargetId = staged.previewTargetId;
    app.view.showLedger = Boolean(staged.showLedger);
    if (app.state) {
      const current = currentUnit(app.state);
      if (current) app.view.cursor = { x: current.x, y: current.y };
    }
  }
}

function startBattle(mode, mapDef, seed) {
  app.state = createBattle(mapDef, {
    mode,
    seed: seed || Math.floor(Math.random() * 1000000000),
    stats: app.campaign.stats,
    crewLevels: app.campaign.crewLevels,
  });
  app.screen = 'battle';
  app.counted = false;
  app.view.armedAbility = null;
  app.view.previewTargetId = null;
  app.view.showLedger = false;
  const current = currentUnit(app.state);
  if (current) app.view.cursor = { x: current.x, y: current.y };
  showBanner(mapDef.name.toUpperCase() + ' - ROUND 1');
  sfx.tide();
}

function startMode(modeId) {
  if (modeId === 'campaign') {
    app.screen = 'campaign';
    sfx.select();
  } else if (modeId === 'skirmish') {
    const seed = Number(params.get('seed') || Math.floor(Math.random() * 90000 + 10000));
    startBattle('skirmish', makeSkirmishMap(makeRng(seed), seed), seed);
  } else if (modeId === 'lastLantern') {
    startBattle('lastLantern', lastLanternMap(), Number(params.get('seed') || 777));
  }
}

function showBanner(text) {
  app.bannerText = text;
  app.bannerUntil = performance.now() + 2200;
}

function afterAction() {
  const state = app.state;
  if (!state) return;
  if (state.banner) {
    showBanner(state.banner);
    if (state.banner.includes('TIDE RISES')) sfx.tide();
    if (state.banner.includes('PHASE 2')) sfx.boss();
    state.banner = '';
  }
  if (state.over && !app.counted) {
    app.counted = true;
    app.campaign.totalScore += state.score;
    if (state.outcome === 'victory') {
      sfx.victory();
      if (state.mode === 'campaign') {
        const mapId = state.mapDef.id;
        if (!app.campaign.cleared.includes(mapId)) app.campaign.cleared.push(mapId);
        app.campaign.unlocked = Math.min(8, Math.max(app.campaign.unlocked, mapId + 1));
        for (const cls of CLASSES) {
          app.campaign.crewLevels[cls.id] = Math.min(8, (app.campaign.crewLevels[cls.id] || 1) + 1);
        }
      }
    } else {
      sfx.defeat();
    }
    saveCampaign();
  }
  const current = currentUnit(state);
  if (current) app.view.cursor = { x: current.x, y: current.y };
  app.view.armedAbility = null;
  app.view.previewTargetId = null;
}

function playerUnit() {
  if (!app.state || app.state.over) return null;
  const unit = currentUnit(app.state);
  return unit && unit.side === 'crew' ? unit : null;
}

function tryAbilityOn(target) {
  const state = app.state;
  const unit = playerUnit();
  const abilityId = app.view.armedAbility;
  if (!unit || !abilityId) return false;
  const ability = ABILITIES[abilityId];
  if (ability.target === 'self') {
    doAbility(state, unit, abilityId, null);
    sfx.heal();
    afterAction();
    return true;
  }
  if (!target) return false;
  const validSide = ability.target === 'ally' ? target.side === 'crew' : target.side === 'court';
  if (!validSide) return false;
  doAbility(state, unit, abilityId, target);
  if (abilityId === 'mend' || abilityId === 'shellWall' || abilityId === 'lanternGlow') sfx.heal();
  else if (abilityId === 'castNet') sfx.net();
  else if (abilityId === 'surgePush' || abilityId === 'ebbPull') sfx.splash();
  else sfx.hit();
  afterAction();
  return true;
}

function clickBoardTile(tile) {
  const state = app.state;
  const unit = playerUnit();
  if (!state || !unit || !tile) return;
  app.view.cursor = tile;
  const occupant = unitAt(state.units, tile.x, tile.y);
  if (app.view.armedAbility) {
    if (tryAbilityOn(occupant)) return;
    app.view.armedAbility = null;
    return;
  }
  if (state.phase === 'move') {
    const reachable = reachableTiles(state, unit);
    if (reachable.has(tile.x + ',' + tile.y)) {
      doMove(state, unit, tile.x, tile.y);
      sfx.move();
      return;
    }
    if (occupant && occupant.side === 'court') {
      app.view.previewTargetId = occupant.id;
      sfx.select();
    }
    return;
  }
  // Act phase: attack a foe in range, else preview them.
  if (occupant && occupant.side === 'court') {
    if (inRange(state, unit, occupant, unit.range)) {
      const result = doAttack(state, unit, occupant, {});
      if (result && result.killed) sfx.kill();
      else if (result && result.hit) sfx.hit();
      else sfx.miss();
      afterAction();
    } else {
      app.view.previewTargetId = occupant.id;
      sfx.select();
    }
  }
}

function handleButton(button) {
  if (!button) return;
  if (button.action === 'mode') startMode(button.modeId);
  else if (button.action === 'map') startBattle('campaign', mapById(button.mapId), 1000 + button.mapId * 131);
  else if (button.action === 'ability' && button.ready) {
    const ability = ABILITIES[button.abilityId];
    if (ability.target === 'self') {
      app.view.armedAbility = button.abilityId;
      tryAbilityOn(null);
    } else {
      app.view.armedAbility = app.view.armedAbility === button.abilityId ? null : button.abilityId;
      sfx.select();
    }
  } else if (button.action === 'wait') {
    const unit = playerUnit();
    if (unit) {
      if (app.state.phase === 'move') doMove(app.state, unit, unit.x, unit.y);
      doWait(app.state, unit);
      afterAction();
    }
  }
}

attachInput(canvas, {
  onHover(px, py, tile) {
    app.view.hoverTile = tile;
    if (tile && app.state && app.screen === 'battle') {
      const occupant = unitAt(app.state.units, tile.x, tile.y);
      if (occupant && occupant.side === 'court') app.view.previewTargetId = occupant.id;
    }
  },
  onClick(px, py, tile) {
    if (app.help) { app.help = false; return; }
    const button = buttonAt(app.view.buttons, px, py);
    if (button) { handleButton(button); return; }
    if (app.screen === 'battle') clickBoardTile(tile);
  },
  onKey(key) {
    if (key === 'm' || key === 'M') { setMuted(!isMuted()); return; }
    if (key === 'h' || key === 'H') { app.help = !app.help; return; }
    if (app.help) { if (key === 'Escape') app.help = false; return; }
    if (app.screen === 'title') {
      if (key === '1') startMode('campaign');
      if (key === '2') startMode('skirmish');
      if (key === '3') startMode('lastLantern');
      return;
    }
    if (app.screen === 'campaign') {
      if (key === 'Escape') app.screen = 'title';
      return;
    }
    if (app.screen !== 'battle' || !app.state) return;
    if (key === 'Escape') {
      if (app.view.armedAbility) app.view.armedAbility = null;
      else app.screen = 'title';
      return;
    }
    if (app.state.over) {
      if (key === 'Enter') {
        app.screen = app.state.mode === 'campaign' ? 'campaign' : 'title';
      }
      return;
    }
    const unit = playerUnit();
    if (!unit) return;
    const cursorMove = CURSOR_KEYS[key];
    if (cursorMove) {
      app.view.cursor = {
        x: Math.max(0, Math.min(11, app.view.cursor.x + cursorMove[0])),
        y: Math.max(0, Math.min(8, app.view.cursor.y + cursorMove[1])),
      };
      const occupant = unitAt(app.state.units, app.view.cursor.x, app.view.cursor.y);
      if (occupant && occupant.side === 'court') app.view.previewTargetId = occupant.id;
      return;
    }
    if (key === 'Enter') { clickBoardTile(app.view.cursor); return; }
    if (key === ' ') {
      if (app.state.phase === 'move') doMove(app.state, unit, unit.x, unit.y);
      doWait(app.state, unit);
      afterAction();
      return;
    }
    if (key === 'Tab') {
      const foes = app.state.units.filter((u) => u.alive && u.side === 'court');
      if (!foes.length) return;
      const index = foes.findIndex((u) => u.id === app.view.previewTargetId);
      const next = foes[(index + 1) % foes.length];
      app.view.previewTargetId = next.id;
      app.view.cursor = { x: next.x, y: next.y };
      return;
    }
    if (key === '1' || key === '2') {
      const abilityId = unit.abilities[Number(key) - 1];
      if (abilityId) handleButton({ action: 'ability', abilityId, ready: (unit.cooldowns[abilityId] || 0) <= 0 });
    }
  },
});

function renderBattle(t) {
  const state = app.state;
  const current = currentUnit(state);
  const view = { cursor: app.view.cursor, moveTiles: null, attackTiles: null, previewTarget: null };
  let preview = null;
  let previewTarget = null;
  if (current && !state.over) {
    if (state.phase === 'move') view.moveTiles = reachableTiles(state, current);
    view.attackTiles = attackTiles(state, current, current.range);
  }
  if (app.view.previewTargetId) {
    previewTarget = state.units.find((u) => u.id === app.view.previewTargetId && u.alive) || null;
    if (previewTarget && current) {
      preview = previewAttack(state, current, previewTarget, {});
      view.previewTarget = previewTarget;
    }
  }
  drawHeader(ctx, state, app.campaign);
  drawTurnStrip(ctx, state, t);
  drawBoard(ctx, state, view, t);
  // Units sorted by row so southern sprites overlap northern ones.
  const sorted = state.units.filter((u) => u.alive).slice().sort((a, b) => a.y - b.y);
  for (const unit of sorted) {
    const { cx, cy } = tileCentre(unit.x, unit.y);
    if (current && unit.id === current.id && !state.over) {
      ctx.strokeStyle = '#ffd76e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 21, 27, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawUnitSprite(ctx, unit, cx, cy - 2, LAYOUT.tile, t, {});
    drawUnitVitals(ctx, unit, cx, cy - 2, LAYOUT.tile);
  }
  // Side panel: ledger on results, else unit card, preview, abilities, log.
  const px = LAYOUT.panelX;
  const pw = LAYOUT.panelW;
  if (app.view.showLedger || state.over) {
    drawLedgerPanel(ctx, state, app.campaign, px, LAYOUT.panelY, pw, LAYOUT.panelH,
      state.over ? (state.outcome === 'victory' ? 'VICTORY - RESULTS LEDGER' : 'DEFEAT - RESULTS LEDGER')
        : 'FINALE LEDGER - VICTORY IN SIGHT');
  } else {
    const focusUnit = previewTarget && app.view.hoverTile &&
      unitAt(state.units, app.view.hoverTile.x, app.view.hoverTile.y) === previewTarget
      ? previewTarget : current;
    drawUnitCard(ctx, state, focusUnit, px, LAYOUT.panelY, pw, t);
    drawPreviewPanel(ctx, state, current, previewTarget, preview, px, LAYOUT.panelY + 146, pw);
    const used = drawAbilityButtons(ctx, state, current, app.view, px, LAYOUT.panelY + 350, pw);
    const logY = LAYOUT.panelY + 350 + Math.max(used, 0) + 8;
    drawLogPanel(ctx, state, px, logY, pw, LAYOUT.panelY + LAYOUT.panelH - logY);
  }
  drawBottomHud(ctx, state, app.campaign);
  if (performance.now() < app.bannerUntil && app.bannerText) {
    drawBanner(ctx, app.bannerText, 1 - (app.bannerUntil - performance.now()) / 2200);
  }
}

function render(now) {
  const t = stageNumber ? 2.0 : now / 1000;
  app.view.buttons = [];
  drawBackdrop(ctx, t);
  if (app.screen === 'title') drawTitleScreen(ctx, app.campaign, app.view, t);
  else if (app.screen === 'campaign') drawCampaignScreen(ctx, app.campaign, app.view, t);
  else if (app.screen === 'battle' && app.state) renderBattle(t);
  if (app.help) drawHelpOverlay(ctx);
  if (!stageNumber) requestAnimationFrame(render);
}

// Enemy turns tick on a timer, one unit at a time, so the player can watch.
setInterval(() => {
  if (stageNumber || app.screen !== 'battle' || !app.state || app.state.over || app.help) return;
  const unit = currentUnit(app.state);
  if (unit && unit.side === 'court') {
    takeEnemyTurn(app.state, unit);
    sfx.hit();
    afterAction();
  }
}, 700);

canvas.focus();
requestAnimationFrame(render);
