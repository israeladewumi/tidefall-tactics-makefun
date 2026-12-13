// log.js - the combat log: every hit, miss and flood, explained.
// A miss always names its reason (reef cover, tide spray, ink blindness),
// because feedback that says why is half of tactics feel.

export function makeLog() {
  return [];
}

export function logLine(state, text, kind) {
  state.log.push({ round: state.round, text, kind: kind || 'info' });
  if (state.log.length > 80) state.log.splice(0, state.log.length - 80);
}

export function recentLog(state, count) {
  return state.log.slice(-count);
}

export function logKindColour(kind) {
  switch (kind) {
    case 'hit': return '#ffd27a';
    case 'miss': return '#9fd8e8';
    case 'kill': return '#ff9d6b';
    case 'flood': return '#7fd4c9';
    case 'heal': return '#b8e986';
    case 'boss': return '#ff7a8a';
    case 'score': return '#ffe9a8';
    default: return '#e8dcc3';
  }
}
