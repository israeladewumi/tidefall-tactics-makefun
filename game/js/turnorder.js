// turnorder.js - initiative: who acts, in what order, every round.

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
