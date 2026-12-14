// hud.js - everything around the board: title and rule banner, turn-order

import { COLOURS, LAYOUT, panelBox, roundRectPath } from './art.js';
import { drawUnitSprite } from './sprites.js';
import { RULE_BANNER, tideClockText } from './tide.js';
import { turnStripUnits } from './turnorder.js';
import { logKindColour, recentLog } from './log.js';
import { ABILITIES } from './classes.js';
import { terrainAt } from './terrain.js';
import { formatScore } from './rng.js';
import { medalCount } from './medals.js';

export function drawText(ctx, text, x, y, size, colour, align, weight) {
 ctx.font = (weight || 'bold') + ' ' + size + 'px Georgia, "Times New Roman", serif';
 ctx.fillStyle = colour;
 ctx.textAlign = align || 'left';
 ctx.textBaseline = 'alphabetic';
 ctx.fillText(text, x, y);
}

export function wrapText(ctx, text, maxWidth, size, weight) {
 ctx.font = (weight || 'normal') + ' ' + size + 'px Georgia, serif';
 const words = text.split(' ');
 const lines = [];
 let line = '';
 for (const word of words) {
  const trial = line ? line + ' ' + word : word;
  if (ctx.measureText(trial).width > maxWidth && line) {
   lines.push(line);
   line = word;
  } else {
   line = trial;
  }
 }
 if (line) lines.push(line);
 return lines;
}

export function drawHeader(ctx, state, campaign) {
 ctx.fillStyle = 'rgba(32,18,32,0.88)';
 ctx.fillRect(0, 0, LAYOUT.width, LAYOUT.headerH);
 ctx.fillStyle = COLOURS.panelEdge;
 ctx.fillRect(0, LAYOUT.headerH - 2, LAYOUT.width, 2);
 const glow = ctx.createRadialGradient(30, 25, 2, 30, 25, 26);
 glow.addColorStop(0, 'rgba(255,216,120,0.95)');
 glow.addColorStop(1, 'rgba(255,170,60,0)');
 ctx.fillStyle = glow;
 ctx.beginPath();
 ctx.arc(30, 25, 26, 0, Math.PI * 2);
 ctx.fill();
 ctx.fillStyle = '#ffd76e';
 ctx.fillRect(24, 15, 12, 19);
 ctx.strokeStyle = '#6b4214';
 ctx.lineWidth = 2;
 ctx.strokeRect(24, 15, 12, 19);
 drawText(ctx, 'TIDEFALL TACTICS', 48, 32, 21, COLOURS.gold, 'left');
 roundRectPath(ctx, 308, 7, 652, 36, 8);
 ctx.fillStyle = 'rgba(255,176,58,0.16)';
 ctx.fill();
 ctx.strokeStyle = COLOURS.amber;
 ctx.lineWidth = 1.8;
 ctx.stroke();
 drawText(ctx, RULE_BANNER, 634, 30, 13.5, '#ffe2ae', 'center');
 drawText(ctx, 'SCORE ' + formatScore(state.score), 1266, 25, 24, COLOURS.gold, 'right');
 const modeLabel = state.mode === 'campaign'
  ? 'MAP ' + state.mapDef.id + '/8 - ' + state.mapDef.name.toUpperCase()
  : state.mode === 'skirmish' ? 'SKIRMISH - ' + state.mapDef.name.toUpperCase()
  : 'LAST LANTERN - WAVE ' + state.wave;
 drawText(ctx, modeLabel, 1266, 43, 12.5, COLOURS.parchmentDim, 'right');
}

export function drawTurnStrip(ctx, state, t) {
 ctx.fillStyle = 'rgba(32,18,32,0.82)';
 ctx.fillRect(0, LAYOUT.stripY, LAYOUT.width, LAYOUT.stripH);
 drawText(ctx, 'TURN', 14, LAYOUT.stripY + 24, 15, COLOURS.gold, 'left');
 drawText(ctx, 'ORDER', 14, LAYOUT.stripY + 42, 15, COLOURS.gold, 'left');
 drawText(ctx, 'by speed', 14, LAYOUT.stripY + 54, 10.5, COLOURS.parchmentDim, 'left', 'normal');
 const strip = turnStripUnits(state);
 const chipW = Math.min(66, 900 / Math.max(1, strip.length));
 strip.forEach((entry, i) => {
  const x = 86 + i * (chipW + 3);
  const y = LAYOUT.stripY + 5;
  const h = LAYOUT.stripH - 10;
  roundRectPath(ctx, x, y, chipW, h, 7);
  ctx.fillStyle = entry.current ? 'rgba(255,190,90,0.32)'
   : entry.unit.side === 'crew' ? 'rgba(64,140,150,0.35)' : 'rgba(160,70,60,0.35)';
  ctx.fill();
  ctx.strokeStyle = entry.current ? COLOURS.gold
   : entry.unit.side === 'crew' ? '#5ec8d4' : '#e88a72';
  ctx.lineWidth = entry.current ? 3 : 1.6;
  ctx.stroke();
  ctx.save();
  if (entry.done) ctx.globalAlpha = 0.42;
  drawUnitSprite(ctx, entry.unit, x + chipW / 2, y + 21, 40, t, { scale: 0.62 });
  ctx.restore();
  const label = entry.unit.isBoss ? 'BOSS' : entry.unit.short;
  drawText(ctx, label, x + chipW / 2, y + h - 12, 9.5,
   entry.current ? '#ffe9a8' : COLOURS.parchment, 'center');
  drawText(ctx, 'spd ' + entry.unit.speed, x + chipW / 2, y + h - 2.5, 8.5,
   COLOURS.parchmentDim, 'center', 'normal');
  if (entry.current) {
   ctx.fillStyle = COLOURS.gold;
   ctx.beginPath();
   ctx.moveTo(x + chipW / 2 - 6, y - 1);
   ctx.lineTo(x + chipW / 2 + 6, y - 1);
   ctx.lineTo(x + chipW / 2, y + 6);
   ctx.closePath();
   ctx.fill();
  }
 });
 const clockX = 1032;
 roundRectPath(ctx, clockX, LAYOUT.stripY + 5, 234, LAYOUT.stripH - 10, 7);
 ctx.fillStyle = 'rgba(24,90,110,0.55)';
 ctx.fill();
 ctx.strokeStyle = '#5ec8d4';
 ctx.lineWidth = 1.8;
 ctx.stroke();
 drawText(ctx, 'ROUND ' + state.round + (state.mapDef.par < 99 ? ' / PAR ' + state.mapDef.par : ''),
  clockX + 117, LAYOUT.stripY + 25, 17, '#d8f4f8', 'center');
 drawText(ctx, tideClockText(state.round, state.tide, state.mode), clockX + 117, LAYOUT.stripY + 45, 15, '#ffe2ae', 'center');
}

function statusText(unit) {
 const parts = [];
 if (unit.status.marked > 0) parts.push('MARKED +3 dmg taken');
 if (unit.status.rooted > 0) parts.push('ROOTED');
 if (unit.status.slowed > 0) parts.push('SLOWED');
 if (unit.status.blinded > 0) parts.push('INK BLINDED -20 hit');
 if (unit.status.glow > 0) parts.push('LANTERN GLOW +15 hit');
 if (unit.status.shield > 0) parts.push('SHELL SHIELD ' + unit.status.shield);
 return parts.join('  -  ');
}

export function drawUnitCard(ctx, state, unit, x, y, w, t) {
 panelBox(ctx, x, y, w, 138);
 if (!unit) {
  drawText(ctx, 'Select a unit', x + 16, y + 34, 17, COLOURS.parchment, 'left');
  return;
 }
 const terrain = terrainAt(state.board, unit.x, unit.y);
 drawUnitSprite(ctx, unit, x + 46, y + 52, 62, t, { scale: 1.2 });
 drawText(ctx, unit.name, x + 92, y + 32, 25, COLOURS.gold, 'left');
 const subtitle = unit.side === 'crew'
  ? unit.title + ' - Lv ' + unit.level + ' - ' + (unit.role || '')
  : unit.title + (unit.isBoss ? ' - PHASE ' + unit.phase : '');
 drawText(ctx, subtitle, x + 92, y + 50, 13, COLOURS.parchment, 'left', 'normal');
 const barW = w - 112;
 ctx.fillStyle = 'rgba(0,0,0,0.55)';
 ctx.fillRect(x + 92, y + 56, barW, 19);
 ctx.fillStyle = unit.side === 'crew' ? '#7ed957' : '#ff6b5e';
 ctx.fillRect(x + 92, y + 56, barW * Math.max(0, unit.hp / unit.maxHp), 19);
 if (unit.status.shield > 0) {
  ctx.fillStyle = '#9fd8e8';
  ctx.fillRect(x + 92 + barW * (unit.hp / unit.maxHp), y + 56,
   Math.min(barW * unit.status.shield / unit.maxHp, barW * (1 - unit.hp / unit.maxHp)), 19);
 }
 drawText(ctx, 'HP ' + unit.hp + '/' + unit.maxHp, x + 98, y + 71, 15, '#241a12', 'left');
 const stats = 'ATK ' + unit.atk + '   DEF ' + unit.def + '   MOVE ' + unit.move +
  '   RANGE ' + unit.range + ' (+height)   SPD ' + unit.speed;
 drawText(ctx, stats, x + 92, y + 94, 16, COLOURS.parchment, 'left');
 drawText(ctx, 'Standing on ' + terrain.name + ' - height ' + terrain.height +
  ' - cover ' + terrain.cover + '%' + (terrain.height <= state.tide ? ' - FLOODED' : ''),
  x + 92, y + 109, 13, '#9fd8e8', 'left', 'normal');
 const status = statusText(unit);
 if (status) drawText(ctx, status, x + 16, y + 129, 12.5, COLOURS.amber, 'left');
 else if (unit.isBoss && unit.specialText) {
  drawText(ctx, unit.special + ': ' + unit.specialText, x + 16, y + 129, 11.5, '#ff9d9d', 'left', 'normal');
 }
}

export function drawPreviewPanel(ctx, state, attacker, target, preview, x, y, w) {
 panelBox(ctx, x, y, w, 196);
 drawText(ctx, 'DAMAGE PREVIEW', x + 16, y + 26, 15, COLOURS.gold, 'left');
 if (!attacker || !target || !preview) {
  const lines = wrapText(ctx,
   'Hover or tab to an enemy in range: hit chance, damage, counterattack ' +
   'and every modifier are itemised here before you commit. Red dashed ' +
   'tiles are attack range, amber tiles are movement. Height adds range.',
   w - 32, 13.5, 'normal');
  lines.forEach((line, i) => drawText(ctx, line, x + 16, y + 52 + i * 19, 13.5, COLOURS.parchment, 'left', 'normal'));
  return;
 }
 drawText(ctx, attacker.name + ' -> ' + target.name, x + w - 16, y + 26, 14, COLOURS.parchment, 'right');
 drawText(ctx, preview.hit + '% HIT', x + 16, y + 64, 37,
  preview.hit >= 75 ? '#7ed957' : preview.hit >= 50 ? COLOURS.gold : '#ff8a72', 'left');
 drawText(ctx, 'DMG ' + preview.damageMin + '-' + preview.damageMax, x + 195, y + 64, 29, COLOURS.parchment, 'left');
 drawText(ctx, preview.lethal ? 'LETHAL' : 'target HP ' + target.hp, x + w - 16, y + 64, 19,
  preview.lethal ? '#ff6b5e' : COLOURS.parchmentDim, 'right');
 let lineY = y + 86;
 for (const line of preview.lines.slice(0, 4)) {
  drawText(ctx, line.label, x + 16, lineY, 13, COLOURS.parchment, 'left', 'normal');
  drawText(ctx, line.value, x + w - 16, lineY, 13, '#9fd8e8', 'right');
  lineY += 18;
 }
 if (preview.flanking) {
  drawText(ctx, 'Flanking ally beside target', x + 16, lineY, 13, COLOURS.parchment, 'left', 'normal');
  drawText(ctx, '+2 dmg', x + w - 16, lineY, 13, '#9fd8e8', 'right');
  lineY += 18;
 }
 if (preview.marked) {
  drawText(ctx, 'Marked by the scout', x + 16, lineY, 13, COLOURS.parchment, 'left', 'normal');
  drawText(ctx, '+3 dmg', x + w - 16, lineY, 13, '#9fd8e8', 'right');
  lineY += 18;
 }
 const counterText = preview.counter
  ? 'Counterattack: ' + preview.counter.hit + '% for ' + preview.counter.damage + ' dmg'
  : 'No counterattack: out of their range';
 drawText(ctx, counterText, x + 16, y + 184, 13.5,
  preview.counter ? '#ffb59d' : '#b8e986', 'left');
 drawText(ctx, 'range ' + preview.distance + '/' + preview.reach, x + w - 16, y + 184, 12.5,
  COLOURS.parchmentDim, 'right', 'normal');
}

export function drawAbilityButtons(ctx, state, unit, view, x, y, w) {
 if (!unit || unit.side !== 'crew' || state.over) return 0;
 const buttons = [];
 const abilities = unit.abilities.map((id) => ABILITIES[id]);
 const bw = (w - 12) / 2;
 abilities.forEach((ability, i) => {
  const bx = x + i * (bw + 12);
  const ready = (unit.cooldowns[ability.id] || 0) <= 0;
  const armed = view.armedAbility === ability.id;
  roundRectPath(ctx, bx, y, bw, 54, 8);
  ctx.fillStyle = armed ? 'rgba(255,176,58,0.4)' : ready ? 'rgba(46,127,134,0.5)' : 'rgba(70,60,70,0.5)';
  ctx.fill();
  ctx.strokeStyle = armed ? COLOURS.gold : ready ? '#5ec8d4' : '#8d8570';
  ctx.lineWidth = armed ? 3 : 1.8;
  ctx.stroke();
  drawText(ctx, ability.icon + ' ' + ability.name, bx + 10, y + 21, 14.5,
   ready ? '#eafffb' : COLOURS.parchmentDim, 'left');
  drawText(ctx, ready ? 'range ' + ability.range + ' - cd ' + ability.cooldown
   : 'ready in ' + unit.cooldowns[ability.id] + ' rounds',
   bx + 10, y + 40, 11.5, COLOURS.parchmentDim, 'left', 'normal');
  buttons.push({ x: bx, y, w: bw, h: 54, action: 'ability', abilityId: ability.id, ready });
 });
 roundRectPath(ctx, x, y + 62, w, 34, 8);
 ctx.fillStyle = 'rgba(90,70,50,0.55)';
 ctx.fill();
 ctx.strokeStyle = COLOURS.panelEdge;
 ctx.lineWidth = 1.6;
 ctx.stroke();
 drawText(ctx, state.phase === 'move' ? 'WAIT (Space) - or click an amber tile to move'
  : 'WAIT (Space) - or click a red enemy to attack',
  x + w / 2, y + 85, 15, COLOURS.parchment, 'center');
 buttons.push({ x, y: y + 62, w, h: 34, action: 'wait' });
 view.buttons.push(...buttons);
 return 104;
}

export function drawLogPanel(ctx, state, x, y, w, h) {
 panelBox(ctx, x, y, w, h);
 drawText(ctx, 'COMBAT LOG - why every shot landed or missed', x + 16, y + 24, 13.5, COLOURS.gold, 'left');
 const lines = recentLog(state, Math.floor((h - 40) / 17));
 lines.forEach((entry, i) => {
  const text = entry.text.length > 74 ? entry.text.slice(0, 73) + '...' : entry.text;
  drawText(ctx, text, x + 16, y + 46 + i * 17, 12, logKindColour(entry.kind), 'left', 'normal');
 });
}

export function drawBottomHud(ctx, state, campaign) {
 ctx.fillStyle = 'rgba(32,18,32,0.9)';
 ctx.fillRect(0, LAYOUT.hudY, LAYOUT.width, LAYOUT.hudH + 6);
 ctx.fillStyle = COLOURS.panelEdge;
 ctx.fillRect(0, LAYOUT.hudY, LAYOUT.width, 2);
 drawText(ctx, 'SCORE MATH: ' + state.lastScoreMath, 14, LAYOUT.hudY + 25, 16, '#ffe9a8', 'left');
 const right = 'MEDALS ' + medalCount(campaign.stats) + '/96   -   ' +
  (state.mode === 'campaign' ? 'MAP ' + state.mapDef.id + '/8' : state.mode === 'lastLantern' ? 'LAST LANTERN' : 'SKIRMISH') +
  '   -   ' + tideClockText(state.round, state.tide, state.mode) + '   -   H help - M mute';
 drawText(ctx, right, 1266, LAYOUT.hudY + 24, 13.5, COLOURS.parchment, 'right');
}

export function drawBanner(ctx, text, t) {
 if (!text) return;
 const alpha = Math.min(1, t * 2);
 ctx.save();
 ctx.globalAlpha = alpha;
 roundRectPath(ctx, 240, 300, 800, 64, 12);
 ctx.fillStyle = 'rgba(32,18,32,0.88)';
 ctx.fill();
 ctx.strokeStyle = COLOURS.amber;
 ctx.lineWidth = 2.6;
 ctx.stroke();
 drawText(ctx, text, 640, 341, 27, COLOURS.gold, 'center');
 ctx.restore();
}

export function drawBossPlate(ctx, state) {
 const boss = state.units.find((u) => u.alive && u.isBoss);
 if (!boss) return;
 const x = 74;
 const y = LAYOUT.boardY + LAYOUT.boardH - 66;
 const w = 620;
 roundRectPath(ctx, x, y, w, 58, 10);
 ctx.fillStyle = 'rgba(74,14,20,0.94)';
 ctx.fill();
 ctx.strokeStyle = '#ff5e4a';
 ctx.lineWidth = 3.5;
 ctx.stroke();
 drawText(ctx, 'BOSS - ' + boss.name.toUpperCase(), x + 18, y + 29, 27, '#ffe9a8', 'left');
 drawText(ctx, 'HP ' + boss.hp + '/' + boss.maxHp, x + w - 18, y + 29, 27, '#ffffff', 'right');
 ctx.fillStyle = 'rgba(0,0,0,0.6)';
 ctx.fillRect(x + 18, y + 38, w - 36, 12);
 ctx.fillStyle = '#ff3b2e';
 ctx.fillRect(x + 18, y + 38, (w - 36) * Math.max(0, boss.hp / boss.maxHp), 12);
 ctx.strokeStyle = '#ffe9a8';
 ctx.lineWidth = 1.6;
 ctx.strokeRect(x + 18, y + 38, w - 36, 12);
}

export function drawVictoryBanner(ctx) {
 roundRectPath(ctx, 20, LAYOUT.boardY + 10, 550, 66, 12);
 ctx.fillStyle = 'rgba(43,26,36,0.94)';
 ctx.fill();
 ctx.strokeStyle = COLOURS.gold;
 ctx.lineWidth = 4;
 ctx.stroke();
 drawText(ctx, 'VICTORY IN SIGHT', 295, LAYOUT.boardY + 56, 42, COLOURS.gold, 'center');
}
