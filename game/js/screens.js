// screens.js - title, campaign route, squad roster, medal wall, results.

import { COLOURS, LAYOUT, panelBox, roundRectPath } from './art.js';
import { drawText, wrapText } from './hud.js';
import { drawUnitSprite } from './sprites.js';
import { RULE_BANNER } from './tide.js';
import { MAPS } from './maps.js';
import { BOSSES } from './enemies.js';
import { ABILITIES, CLASSES, CREW_NAMES, classStatsAtLevel } from './classes.js';
import { MEDALS, medalCount, medalWallRows } from './medals.js';
import { MODES } from './modes.js';
import { formatScore } from './rng.js';
import { makeCrewUnit } from './state.js';

export function drawRuleBanner(ctx, x, y, w) {
 roundRectPath(ctx, x, y, w, 38, 9);
 ctx.fillStyle = 'rgba(255,176,58,0.18)';
 ctx.fill();
 ctx.strokeStyle = COLOURS.amber;
 ctx.lineWidth = 2;
 ctx.stroke();
 drawText(ctx, RULE_BANNER, x + w / 2, y + 25, 15.5, '#ffe2ae', 'center');
}

export function drawTitleScreen(ctx, campaign, view, t) {
 drawText(ctx, 'TIDEFALL', 640, 118, 84, COLOURS.gold, 'center');
 drawText(ctx, 'TACTICS', 640, 188, 84, '#7fd4e8', 'center');
 drawText(ctx, 'Eight maps. Six lantern crew. One rising sea.', 640, 224, 20, COLOURS.parchment, 'center', 'normal');
 drawRuleBanner(ctx, 250, 244, 780);
 CLASSES.forEach((cls, i) => {
  const unit = makeCrewUnit(cls.id, 0, 0, campaign.crewLevels[cls.id] || 1);
  const x = 250 + i * 156;
  drawUnitSprite(ctx, unit, x, 348, 62, t, { scale: 1.25 });
  drawText(ctx, CREW_NAMES[cls.id], x, 404, 15, COLOURS.gold, 'center');
  drawText(ctx, cls.name, x, 423, 12, COLOURS.parchment, 'center', 'normal');
 });
 MODES.forEach((mode, i) => {
  const x = 190 + i * 310;
  const y = 452;
  roundRectPath(ctx, x, y, 290, 92, 12);
  ctx.fillStyle = 'rgba(43,26,36,0.92)';
  ctx.fill();
  ctx.strokeStyle = i === 0 ? COLOURS.gold : COLOURS.panelEdge;
  ctx.lineWidth = i === 0 ? 3 : 2;
  ctx.stroke();
  drawText(ctx, (i + 1) + '. ' + mode.name.toUpperCase(), x + 145, y + 34, 21, COLOURS.gold, 'center');
  wrapText(ctx, mode.text, 262, 13, 'normal').forEach((line, j) => {
   drawText(ctx, line, x + 145, y + 58 + j * 17, 13, COLOURS.parchment, 'center', 'normal');
  });
  view.buttons.push({ x, y, w: 290, h: 92, action: 'mode', modeId: mode.id });
 });
 drawText(ctx, '8 maps - 6 classes - 24 enemy kinds - 8 bosses - 96 medals - 3 modes',
  640, 584, 18, '#ffe9a8', 'center');
 drawText(ctx, 'Campaign progress: map ' + campaign.unlocked + '/8 unlocked - medals ' +
  medalCount(campaign.stats) + '/96 - total score ' + formatScore(campaign.totalScore),
  640, 614, 15, COLOURS.parchment, 'center', 'normal');
 drawText(ctx, 'Click a mode or press 1, 2, 3.  In battle: click tiles, arrows + Enter, Tab cycles foes, Space waits, H help, M mute.',
  640, 648, 14, COLOURS.parchmentDim, 'center', 'normal');
}

export function drawCampaignScreen(ctx, campaign, view, t) {
 ctx.fillStyle = 'rgba(32,18,32,0.9)';
 ctx.fillRect(0, 0, LAYOUT.width, 50);
 drawText(ctx, 'THE DROWNING COAST - CAMPAIGN', 20, 36, 27, COLOURS.gold, 'left');
 drawText(ctx, 'SCORE ' + formatScore(campaign.totalScore) + '   MEDALS ' + medalCount(campaign.stats) + '/96',
  1260, 36, 21, '#ffe9a8', 'right');
 const catalog = [
  ['8', 'MAPS'], ['6', 'CLASSES'], ['24', 'FOES'],
  ['8', 'BOSSES'], ['96', 'MEDALS'], ['3', 'MODES'],
 ];
 catalog.forEach(([num, label], i) => {
  const x = 14 + i * 210;
  roundRectPath(ctx, x, 58, 198, 82, 12);
  ctx.fillStyle = 'rgba(43,26,36,0.94)';
  ctx.fill();
  ctx.strokeStyle = COLOURS.amber;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  drawText(ctx, num, x + 99, 112, 52, COLOURS.gold, 'center');
  drawText(ctx, label, x + 99, 134, 17, COLOURS.parchment, 'center');
 });

 panelBox(ctx, 14, 150, 560, 322);
 drawText(ctx, '8 MAPS - BEAT EACH BOSS BEFORE THE TIDE', 30, 178, 17, COLOURS.gold, 'left');
 MAPS.forEach((map, i) => {
  const y = 188 + i * 35;
  const cleared = campaign.cleared.includes(map.id);
  const unlocked = map.id <= campaign.unlocked;
  const boss = BOSSES.find((b) => b.id === map.boss);
  roundRectPath(ctx, 28, y, 532, 31, 8);
  ctx.fillStyle = cleared ? 'rgba(90,140,70,0.4)' : unlocked ? 'rgba(255,176,58,0.22)' : 'rgba(80,70,80,0.35)';
  ctx.fill();
  ctx.strokeStyle = cleared ? '#9fd86b' : unlocked ? COLOURS.amber : '#8d8570';
  ctx.lineWidth = unlocked && !cleared ? 2.6 : 1.6;
  ctx.stroke();
  drawText(ctx, map.id + '. ' + map.name, 42, y + 21, 16.5, COLOURS.parchment, 'left');
  drawText(ctx, boss.name + ' - par ' + map.par, 430, y + 21, 12.5, COLOURS.parchmentDim, 'right', 'normal');
  drawText(ctx, cleared ? 'CLEARED' : unlocked ? 'PLAY >' : 'LOCKED', 546, y + 21, 14,
   cleared ? '#b8e986' : unlocked ? COLOURS.gold : COLOURS.parchmentDim, 'right');
  if (unlocked) view.buttons.push({ x: 28, y, w: 532, h: 31, action: 'map', mapId: map.id });
 });

 panelBox(ctx, 588, 150, 678, 322);
 drawText(ctx, 'LANTERN CREW - 6 CLASSES', 604, 178, 17, COLOURS.gold, 'left');
 CLASSES.forEach((cls, i) => {
  const col = i % 2;
  const row = Math.floor(i / 2);
  const x = 604 + col * 338;
  const y = 188 + row * 94;
  const level = campaign.crewLevels[cls.id] || 1;
  const stats = classStatsAtLevel(cls.id, level);
  const unit = makeCrewUnit(cls.id, 0, 0, level);
  roundRectPath(ctx, x, y, 326, 86, 9);
  ctx.fillStyle = 'rgba(255,240,210,0.07)';
  ctx.fill();
  ctx.strokeStyle = cls.colour;
  ctx.lineWidth = 2;
  ctx.stroke();
  drawUnitSprite(ctx, unit, x + 42, y + 44, 62, t, { scale: 1.05 });
  drawText(ctx, CREW_NAMES[cls.id] + ' - ' + cls.name, x + 82, y + 27, 16.5, COLOURS.gold, 'left');
  drawText(ctx, 'Lv' + level + ' HP' + stats.hp + ' ATK' + stats.atk + ' DEF' + stats.def +
   ' MOV' + stats.move + ' RNG' + stats.range, x + 82, y + 50, 13.5, COLOURS.parchment, 'left');
  drawText(ctx, cls.abilities.map((id) => ABILITIES[id].name).join('  +  '),
   x + 82, y + 72, 13, '#9fd8e8', 'left', 'normal');
 });

 panelBox(ctx, 14, 482, 1252, 186);
 drawText(ctx, '96 MEDALS - ' + medalCount(campaign.stats) + '/96 EARNED',
  30, 516, 23, COLOURS.gold, 'left');
 const rows = medalWallRows(campaign.stats);
 rows.forEach((row, i) => {
  const col = i % 4;
  const line = Math.floor(i / 4);
  const x = 30 + col * 312;
  const y = 528 + line * 44;
  drawText(ctx, row.category.name, x, y + 16, 14.5, COLOURS.parchment, 'left');
  for (let tier = 0; tier < 8; tier += 1) {
   const cx = x + 158 + tier * 17;
   ctx.beginPath();
   ctx.arc(cx, y + 10, 6.8, 0, Math.PI * 2);
   ctx.fillStyle = tier < row.earned
    ? ['#c98a5a', '#d9dee2', '#ffd76e', '#f2e8f0', '#ff9d7a', '#ffb03a', '#ffe9a8', '#7fd4e8'][tier]
    : 'rgba(120,105,95,0.4)';
   ctx.fill();
   ctx.strokeStyle = 'rgba(43,26,32,0.7)';
   ctx.lineWidth = 1;
   ctx.stroke();
  }
  drawText(ctx, row.earned + '/8' + (row.next ? ' next ' + formatScore(row.next) : ' MAX'),
   x + 158, y + 34, 11.5, COLOURS.parchmentDim, 'left', 'normal');
 });
 drawText(ctx, 'Click an unlocked map to play. Esc returns to title.', 640, 700, 14,
  COLOURS.parchmentDim, 'center', 'normal');
}

export function drawLedgerPanel(ctx, state, campaign, x, y, w, h, heading) {
 panelBox(ctx, x, y, w, h);
 const finale = (heading || '').includes('FINALE') || (heading || '').includes('VICTORY');
 drawText(ctx, finale ? 'VICTORY IN SIGHT' : (heading || 'RESULTS LEDGER'), x + 16, y + (finale ? 40 : 28), finale ? 34 : 17, COLOURS.gold, 'left');
 drawText(ctx, 'SCORE ' + formatScore(state.score), x + w - 16, y + (finale ? 66 : 28), finale ? 21 : 18, '#ffe9a8', 'right');
 drawText(ctx, state.mapDef.name + ' - round ' + state.round + ' - ' +
  (state.over ? state.endReason : 'battle in progress'), x + 16, y + 64, 13.5,
  COLOURS.parchment, 'left', 'normal');
 let lineY = y + 92;
 const entries = state.ledger.slice(-8);
 for (const entry of entries) {
  drawText(ctx, entry.label, x + 16, lineY, 14.5, COLOURS.parchment, 'left', 'normal');
  drawText(ctx, '+' + formatScore(entry.points), x + w - 16, lineY, 14.5, '#ffe9a8', 'right');
  lineY += 19;
  const math = entry.math.length > 68 ? entry.math.slice(0, 67) + '...' : entry.math;
  drawText(ctx, math, x + 28, lineY, 12, '#9fd8e8', 'left', 'normal');
  lineY += 23;
  if (lineY > y + h - 86) break;
 }
 const crewLeft = state.units.filter((u) => u.alive && u.side === 'crew').length;
 const courtLeft = state.units.filter((u) => u.alive && u.side === 'court').length;
 drawText(ctx, 'Crew standing ' + crewLeft + '/6 - Court remaining ' + courtLeft +
  ' - Medals ' + medalCount(campaign.stats) + '/96', x + 16, y + h - 52, 13.5, COLOURS.parchment, 'left');
 drawText(ctx, 'Victories ' + campaign.stats.victories + ' - Bosses felled ' + campaign.stats.bossesFelled +
  '/8 - Flood kills ' + campaign.stats.floodKills + ' - High shots ' + campaign.stats.highShots,
  x + 16, y + h - 32, 12.5, COLOURS.parchmentDim, 'left', 'normal');
 drawText(ctx, 'Enter: continue   Esc: title', x + 16, y + h - 12, 12, COLOURS.parchmentDim, 'left', 'normal');
}

export function drawHelpOverlay(ctx) {
 ctx.fillStyle = 'rgba(24,14,28,0.82)';
 ctx.fillRect(0, 0, LAYOUT.width, LAYOUT.height);
 panelBox(ctx, 240, 70, 800, 580);
 drawText(ctx, 'HOW TO PLAY TIDEFALL TACTICS', 640, 116, 26, COLOURS.gold, 'center');
 drawRuleBanner(ctx, 290, 132, 700);
 const lines = [
  'Turn order runs by speed, shown across the top. On a crew turn:',
  '1. Move: click an amber tile (or arrows + Enter). Climbing and wading cost more.',
  '2. Act: click a red-range enemy to attack, use an ability button, or Space to wait.',
  'The damage preview itemises hit chance, damage and counterattack first.',
  'Cover, tide spray and shooting uphill make shots miss, and the log says why.',
  '',
  'Height is power: +1 range, +1 damage and +5% hit per height above a target.',
  'The tide rises every 2 rounds. Sand floods at tide 1, grass and reef at',
  'tide 2, rock at tide 3. Amber chevrons warn which tiles flood next.',
  'Standing in flood water costs 3 HP a round. Push enemies in and let',
  'the sea do the killing: flood kills score 40,000.',
  '',
  'Combos: Wren marks (+3 damage taken), Sef pierces cover, Iona pushes',
  'and pulls, Bram nets and roots, Tomas shields, Mara mends and lights.',
  'Bosses enter phase 2 at half health with a named special move.',
  '',
  'Keys: arrows/WASD cursor, Enter confirm, Tab cycle foes, Space wait,',
  '1/2 abilities, Esc cancel or title, H help, M mute.',
  'Win by defeating the whole enemy force before the tide takes the map.',
 ];
 lines.forEach((line, i) => {
  drawText(ctx, line, 300, 204 + i * 24, 15.5, COLOURS.parchment, 'left', 'normal');
 });
 drawText(ctx, 'Press H or Esc to close', 640, 628, 14, COLOURS.parchmentDim, 'center', 'normal');
}

export { MEDALS };
