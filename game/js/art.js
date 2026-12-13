// art.js - the board itself: warm dusk coast, textured tiles, overlays.
// Amber sand, teal water, plum cliffs: never neon on black. Height reads
// through colour and pips, flood through animated water, danger through
// amber warning chevrons on tiles that flood at the next tide rise. Move
// and attack overlays are translucent washes with bold borders, so the
// board and every unit stay readable underneath them.

import { BOARD_H, BOARD_W, terrainAt } from './terrain.js';
import { warningTiles } from './tide.js';

export const LAYOUT = {
  width: 1280, height: 720,
  headerH: 50,
  stripY: 50, stripH: 56,
  boardX: 14, boardY: 114, tile: 62,
  panelX: 772, panelY: 114, panelW: 494, panelH: 556,
  hudY: 678, hudH: 36,
};
LAYOUT.boardW = BOARD_W * LAYOUT.tile;
LAYOUT.boardH = BOARD_H * LAYOUT.tile;

export const COLOURS = {
  ink: '#2b1a20',
  parchment: '#f7e8c8',
  parchmentDim: '#d9c49a',
  panel: 'rgba(43,26,36,0.92)',
  panelEdge: '#c98a4b',
  amber: '#ffb03a',
  gold: '#ffd76e',
  teal: '#2e8f96',
  moveWash: 'rgba(64,196,214,0.34)',
  moveEdge: '#7fe8f4',
  attackWash: 'rgba(255,84,64,0.30)',
  attackEdge: '#ff7a5e',
  warn: '#ffb03a',
};

function tileRandom(x, y, salt) {
  let h = (x * 374761393 + y * 668265263 + salt * 2246822519) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

export function drawBackdrop(ctx, t) {
  const gradient = ctx.createLinearGradient(0, 0, 0, LAYOUT.height);
  gradient.addColorStop(0, '#33203c');
  gradient.addColorStop(0.42, '#5c2c40');
  gradient.addColorStop(0.75, '#8a4a3c');
  gradient.addColorStop(1, '#b06a3c');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, LAYOUT.width, LAYOUT.height);
  // Low sun and its glitter path, top right behind the panel.
  const sun = ctx.createRadialGradient(1130, 90, 8, 1130, 90, 190);
  sun.addColorStop(0, 'rgba(255,196,96,0.9)');
  sun.addColorStop(0.25, 'rgba(255,160,80,0.45)');
  sun.addColorStop(1, 'rgba(255,140,70,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(900, 0, 380, 300);
  // Distant headland silhouettes.
  ctx.fillStyle = 'rgba(46,28,52,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, 108);
  ctx.quadraticCurveTo(180, 62, 380, 96);
  ctx.quadraticCurveTo(560, 122, 760, 88);
  ctx.quadraticCurveTo(980, 56, 1280, 100);
  ctx.lineTo(1280, 130);
  ctx.lineTo(0, 130);
  ctx.closePath();
  ctx.fill();
  // Early stars.
  ctx.fillStyle = 'rgba(255,240,210,0.8)';
  for (let i = 0; i < 46; i += 1) {
    const x = tileRandom(i, 3, 7) * LAYOUT.width;
    const y = tileRandom(i, 9, 11) * 96;
    const twinkle = 0.5 + Math.sin(t * 2 + i) * 0.5;
    ctx.globalAlpha = 0.25 + twinkle * 0.55;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
}

const TILE_BASE = {
  '~': ['#14586b', '#1a6b80'],
  ',': ['#2e8f96', '#3aa3a8'],
  '.': ['#e8c288', '#dcb276'],
  'p': ['#a87c4f', '#97703f'],
  'g': ['#7a9b4a', '#6b8a3e'],
  'f': ['#c97a6b', '#b8685a'],
  'w': ['#8a6b4a', '#7a5c3e'],
  'L': ['#8a9b5a', '#7a8a4e'],
  'r': ['#9b7a6e', '#8a6a5e'],
  'c': ['#7a5a72', '#6b4c64'],
};

function drawTileTexture(ctx, code, x, y, px, py, size, t) {
  const r = (salt) => tileRandom(x, y, salt);
  ctx.save();
  ctx.beginPath();
  ctx.rect(px, py, size, size);
  ctx.clip();
  if (code === '~' || code === ',') {
    ctx.strokeStyle = 'rgba(220,250,250,0.5)';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 3; i += 1) {
      const wy = py + 12 + i * 18 + Math.sin(t * 1.6 + x + i * 2) * 2;
      ctx.beginPath();
      for (let wx = 0; wx <= size; wx += 8) {
        const yy = wy + Math.sin((wx / size) * Math.PI * 2 + t * 2.4 + x * 1.3) * 2.2;
        if (wx === 0) ctx.moveTo(px + wx, yy);
        else ctx.lineTo(px + wx, yy);
      }
      ctx.stroke();
    }
    if (code === ',') {
      ctx.fillStyle = 'rgba(232,194,136,0.35)';
      ctx.beginPath();
      ctx.ellipse(px + size * (0.3 + r(1) * 0.4), py + size * 0.7, 16, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (code === '.') {
    ctx.fillStyle = 'rgba(160,110,60,0.4)';
    for (let i = 0; i < 7; i += 1) {
      ctx.beginPath();
      ctx.arc(px + r(i + 2) * size, py + r(i + 20) * size, 1.4 + r(i + 40) * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,240,205,0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(px + 6, py + size - 10);
    ctx.quadraticCurveTo(px + size / 2, py + size - 16, px + size - 6, py + size - 9);
    ctx.stroke();
  } else if (code === 'p') {
    ctx.strokeStyle = 'rgba(70,45,22,0.65)';
    ctx.lineWidth = 2;
    for (let i = 1; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(px, py + (size / 4) * i);
      ctx.lineTo(px + size, py + (size / 4) * i);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(60,38,18,0.8)';
    for (const [nx, ny] of [[8, 8], [size - 8, 8], [8, size - 8], [size - 8, size - 8]]) {
      ctx.beginPath();
      ctx.arc(px + nx, py + ny, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (code === 'g' || code === 'L') {
    ctx.strokeStyle = 'rgba(52,84,32,0.8)';
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    for (let i = 0; i < 9; i += 1) {
      const gx = px + 6 + r(i + 3) * (size - 12);
      const gy = py + 14 + r(i + 30) * (size - 18);
      const sway = Math.sin(t * 1.8 + gx * 0.05) * 1.6;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + sway, gy - 6, gx + sway * 1.7, gy - 10);
      ctx.stroke();
    }
    if (r(99) > 0.55) {
      ctx.fillStyle = '#ffd76e';
      ctx.beginPath();
      ctx.arc(px + 12 + r(5) * 36, py + 14 + r(6) * 30, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (code === 'f') {
    for (let i = 0; i < 6; i += 1) {
      const fx = px + 8 + r(i + 4) * (size - 16);
      const fy = py + size - 8 - r(i + 24) * 12;
      const fh = 12 + r(i + 44) * 16;
      ctx.beginPath();
      ctx.moveTo(fx - 5, fy);
      ctx.lineTo(fx, fy - fh);
      ctx.lineTo(fx + 5, fy);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? '#e08a72' : '#d4755f';
      ctx.fill();
      ctx.strokeStyle = 'rgba(120,52,40,0.7)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  } else if (code === 'w') {
    ctx.strokeStyle = 'rgba(66,42,22,0.8)';
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(px + 8 + i * 20, py + size - 6);
      ctx.quadraticCurveTo(px + 14 + i * 20, py + size * 0.4, px + 10 + i * 20, py + 8 + r(i) * 8);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(240,220,180,0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(px + 6, py + size - 14);
    ctx.lineTo(px + size - 6, py + 12);
    ctx.stroke();
  } else if (code === 'r' || code === 'c') {
    const facets = 4;
    for (let i = 0; i < facets; i += 1) {
      const fx = px + (size / facets) * i;
      ctx.beginPath();
      ctx.moveTo(fx, py + size);
      ctx.lineTo(fx + size / facets / 2, py + 8 + r(i + 8) * 14);
      ctx.lineTo(fx + size / facets, py + size);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? 'rgba(255,220,190,0.16)' : 'rgba(40,22,36,0.18)';
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,235,205,0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(px + 4, py + 12);
    ctx.lineTo(px + size * 0.45, py + 6);
    ctx.lineTo(px + size - 6, py + 14);
    ctx.stroke();
    if (code === 'c') {
      ctx.fillStyle = 'rgba(255,240,215,0.85)';
      ctx.beginPath();
      ctx.ellipse(px + size / 2, py + 9, 13, 4.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawLanternPost(ctx, px, py, size, t) {
  const cx = px + size / 2;
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, py + size - 8);
  ctx.lineTo(cx, py + 16);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, py + 16);
  ctx.lineTo(cx + 12, py + 12);
  ctx.stroke();
  const glowR = 26 + Math.sin(t * 3 + px) * 3;
  const glow = ctx.createRadialGradient(cx + 13, py + 20, 2, cx + 13, py + 20, glowR);
  glow.addColorStop(0, 'rgba(255,216,120,0.8)');
  glow.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx + 13, py + 20, glowR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd76e';
  ctx.fillRect(cx + 9, py + 13, 9, 13);
  ctx.strokeStyle = '#6b4214';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(cx + 9, py + 13, 9, 13);
}

export function tileOrigin(x, y) {
  return { px: LAYOUT.boardX + x * LAYOUT.tile, py: LAYOUT.boardY + y * LAYOUT.tile };
}

export function tileCentre(x, y) {
  const { px, py } = tileOrigin(x, y);
  return { cx: px + LAYOUT.tile / 2, cy: py + LAYOUT.tile / 2 };
}

export function drawBoard(ctx, state, view, t) {
  const { boardX, boardY, tile } = LAYOUT;
  // Wooden frame around the battlefield.
  ctx.fillStyle = '#4a2c1e';
  ctx.fillRect(boardX - 7, boardY - 7, LAYOUT.boardW + 14, LAYOUT.boardH + 14);
  ctx.strokeStyle = '#c98a4b';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(boardX - 7, boardY - 7, LAYOUT.boardW + 14, LAYOUT.boardH + 14);
  const warnings = new Set(warningTiles(state.board, state.tide).map((w) => w.x + ',' + w.y));

  for (let y = 0; y < BOARD_H; y += 1) {
    for (let x = 0; x < BOARD_W; x += 1) {
      const terrain = terrainAt(state.board, x, y);
      const { px, py } = tileOrigin(x, y);
      const base = TILE_BASE[terrain.code] || TILE_BASE['.'];
      ctx.fillStyle = base[(x + y) % 2];
      ctx.fillRect(px, py, tile, tile);
      // Height shading: higher tiles catch more dusk light.
      if (terrain.height >= 3) {
        ctx.fillStyle = 'rgba(255,190,110,' + (terrain.height - 2) * 0.09 + ')';
        ctx.fillRect(px, py, tile, tile);
      }
      drawTileTexture(ctx, terrain.code, x, y, px, py, tile, t);
      if (terrain.code === 'L') drawLanternPost(ctx, px, py, tile, t);

      const flooded = terrain.height <= state.tide && terrain.code !== '~';
      if (flooded) {
        ctx.fillStyle = 'rgba(24,110,140,0.55)';
        ctx.fillRect(px, py, tile, tile);
        ctx.strokeStyle = 'rgba(200,245,250,0.75)';
        ctx.lineWidth = 1.8;
        for (let i = 0; i < 2; i += 1) {
          const wy = py + 16 + i * 26 + Math.sin(t * 2 + x * 1.4 + i) * 2;
          ctx.beginPath();
          for (let wx = 0; wx <= tile; wx += 8) {
            const yy = wy + Math.sin((wx / tile) * Math.PI * 2 + t * 3 + x) * 2;
            if (wx === 0) ctx.moveTo(px + wx, yy);
            else ctx.lineTo(px + wx, yy);
          }
          ctx.stroke();
        }
      }
      // Height pips, top-left: one dot per height level.
      if (terrain.height > 0) {
        for (let i = 0; i < terrain.height; i += 1) {
          ctx.beginPath();
          ctx.arc(px + 7 + i * 7, py + 7, 2.4, 0, Math.PI * 2);
          ctx.fillStyle = terrain.height >= 3 ? '#ffd76e' : 'rgba(255,248,234,0.75)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(43,26,32,0.6)';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }
      // Warning chevrons: this tile floods at the next rise.
      if (warnings.has(x + ',' + y)) {
        ctx.fillStyle = 'rgba(255,176,58,0.92)';
        for (let i = 0; i < 2; i += 1) {
          const cy = py + tile - 13 + i * 7;
          ctx.beginPath();
          ctx.moveTo(px + tile / 2 - 9, cy + 5);
          ctx.lineTo(px + tile / 2, cy - 3);
          ctx.lineTo(px + tile / 2 + 9, cy + 5);
          ctx.lineTo(px + tile / 2 + 4.5, cy + 5);
          ctx.lineTo(px + tile / 2, cy + 0.5);
          ctx.lineTo(px + tile / 2 - 4.5, cy + 5);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.strokeStyle = 'rgba(43,26,32,0.34)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, tile - 1, tile - 1);
    }
  }

  // Move overlay: teal wash with a bright rim and cost dots.
  if (view.moveTiles) {
    for (const node of view.moveTiles.values()) {
      if (node.cost === 0) continue;
      const { px, py } = tileOrigin(node.x, node.y);
      ctx.fillStyle = COLOURS.moveWash;
      ctx.fillRect(px + 2, py + 2, tile - 4, tile - 4);
      ctx.strokeStyle = COLOURS.moveEdge;
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 2, py + 2, tile - 4, tile - 4);
    }
  }
  // Attack overlay: red wash, drawn only where a foe stands or as a rim on
  // empty tiles, so range reads without hiding the board.
  if (view.attackTiles) {
    for (const tilePos of view.attackTiles) {
      const { px, py } = tileOrigin(tilePos.x, tilePos.y);
      const occupied = state.units.some((u) => u.alive && u.x === tilePos.x && u.y === tilePos.y && u.side === 'court');
      if (occupied) {
        ctx.fillStyle = COLOURS.attackWash;
        ctx.fillRect(px + 2, py + 2, tile - 4, tile - 4);
        ctx.strokeStyle = COLOURS.attackEdge;
        ctx.lineWidth = 2.6;
        ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);
      } else {
        // Empty in-range tiles get corner ticks only: range reads clearly
        // without a dashed grid hiding the board underneath.
        ctx.strokeStyle = 'rgba(255,122,94,0.85)';
        ctx.lineWidth = 2.2;
        const tick = 9;
        ctx.beginPath();
        ctx.moveTo(px + 3, py + 3 + tick); ctx.lineTo(px + 3, py + 3); ctx.lineTo(px + 3 + tick, py + 3);
        ctx.moveTo(px + tile - 3 - tick, py + 3); ctx.lineTo(px + tile - 3, py + 3); ctx.lineTo(px + tile - 3, py + 3 + tick);
        ctx.moveTo(px + tile - 3, py + tile - 3 - tick); ctx.lineTo(px + tile - 3, py + tile - 3); ctx.lineTo(px + tile - 3 - tick, py + tile - 3);
        ctx.moveTo(px + 3 + tick, py + tile - 3); ctx.lineTo(px + 3, py + tile - 3); ctx.lineTo(px + 3, py + tile - 3 - tick);
        ctx.stroke();
      }
    }
  }
  // Cursor and hover rings.
  if (view.cursor) {
    const { px, py } = tileOrigin(view.cursor.x, view.cursor.y);
    ctx.strokeStyle = '#fff3d0';
    ctx.lineWidth = 3;
    ctx.strokeRect(px + 2, py + 2, tile - 4, tile - 4);
  }
  if (view.previewTarget) {
    const { cx, cy } = tileCentre(view.previewTarget.x, view.previewTarget.y);
    ctx.strokeStyle = '#ff5e4a';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(cx, cy, tile * 0.46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      ctx.moveTo(cx + dx * tile * 0.4, cy + dy * tile * 0.4);
      ctx.lineTo(cx + dx * tile * 0.54, cy + dy * tile * 0.54);
    }
    ctx.stroke();
  }
}

export function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function panelBox(ctx, x, y, w, h) {
  roundRectPath(ctx, x, y, w, h, 10);
  ctx.fillStyle = COLOURS.panel;
  ctx.fill();
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
}
