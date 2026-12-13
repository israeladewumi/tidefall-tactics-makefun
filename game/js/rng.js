// rng.js - deterministic seeded randomness and small numeric helpers.
// Every battle, skirmish map and staged screenshot uses a named seed, so a
// result can always be replayed and a screenshot always shows the same fight.

export function makeRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  function nextFloat() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  }
  return {
    next: nextFloat,
    int(min, max) {
      return min + Math.floor(nextFloat() * (max - min + 1));
    },
    pick(list) {
      return list[Math.floor(nextFloat() * list.length)];
    },
    chance(percent) {
      return nextFloat() * 100 < percent;
    },
    shuffle(list) {
      const copy = list.slice();
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(nextFloat() * (i + 1));
        const held = copy[i];
        copy[i] = copy[j];
        copy[j] = held;
      }
      return copy;
    },
    get state() {
      return state;
    },
  };
}

export function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

export function manhattan(ax, ay, bx, by) {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

export function formatScore(points) {
  return Math.round(points).toLocaleString('en-GB');
}

export function tileKey(x, y) {
  return x + ',' + y;
}

export function hashString(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
