// input.js - mouse and keyboard for the tactics board.
// Click tiles to move and attack, hover foes for the damage preview,
// arrows or WASD move a cursor, Enter confirms, Tab cycles enemy targets,
// Space waits, 1 and 2 arm abilities, Esc cancels, H help, M mute.

import { LAYOUT } from './art.js';

export function tileFromEvent(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = LAYOUT.width / rect.width;
  const scaleY = LAYOUT.height / rect.height;
  const px = (event.clientX - rect.left) * scaleX;
  const py = (event.clientY - rect.top) * scaleY;
  return { px, py };
}

export function boardTileAt(px, py) {
  const x = Math.floor((px - LAYOUT.boardX) / LAYOUT.tile);
  const y = Math.floor((py - LAYOUT.boardY) / LAYOUT.tile);
  if (x < 0 || y < 0 || x >= 12 || y >= 9) return null;
  return { x, y };
}

export function buttonAt(buttons, px, py) {
  return buttons.find((b) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) || null;
}

export function attachInput(canvas, handlers) {
  canvas.addEventListener('mousemove', (event) => {
    const { px, py } = tileFromEvent(canvas, event);
    handlers.onHover(px, py, boardTileAt(px, py));
  });
  canvas.addEventListener('click', (event) => {
    const { px, py } = tileFromEvent(canvas, event);
    canvas.focus();
    handlers.onClick(px, py, boardTileAt(px, py));
  });
  canvas.addEventListener('keydown', (event) => {
    const key = event.key;
    const handled = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab', 'Enter'];
    if (handled.includes(key)) event.preventDefault();
    handlers.onKey(key, event);
  });
}

export const CURSOR_KEYS = {
  ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
  ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
  ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
  ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
};
