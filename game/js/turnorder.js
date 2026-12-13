// turnorder.js - initiative: who acts, in what order, every round.
// Speed decides, ties break by name so the order is stable and readable.
// The strip across the top of the screen is this queue, drawn as portraits:
// current unit lit, the next five previewed, the rest waiting in shadow.

export function buildTurnQueue(units) {
  return units
    .filter((u) => u.alive)
    .slice()
    .sort((a, b) => (b.speed - a.speed) || a.name.localeCompare(b.name))
    .map((u) => u.id);
}

export function currentUnit(state) {
  if (!state.queue.length) return null;
  const id = state.queue[state.queueIndex];
  return state.units.find((u) => u.id === id && u.alive) || null;
}

export function upcomingUnits(state, count) {
  const upcoming = [];
  for (let i = state.queueIndex; i < state.queue.length && upcoming.length < count; i += 1) {
    const unit = state.units.find((u) => u.id === state.queue[i]);
    if (unit && unit.alive) upcoming.push(unit);
  }
  return upcoming;
}

// Full display order for the strip: everyone still to act this round first,
// then those who already acted, dimmed, so the whole round is visible.
export function turnStripUnits(state) {
  const strip = [];
  const seen = new Set();
  for (let i = 0; i < state.queue.length; i += 1) {
    const unit = state.units.find((u) => u.id === state.queue[i]);
    if (!unit || !unit.alive || seen.has(unit.id)) continue;
    seen.add(unit.id);
    strip.push({ unit, current: i === state.queueIndex, done: i < state.queueIndex });
  }
  return strip;
}

export function sideToAct(state) {
  const unit = currentUnit(state);
  return unit ? unit.side : null;
}
