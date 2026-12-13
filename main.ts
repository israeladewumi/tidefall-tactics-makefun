// Tidefall Tactics hand-in program (Node 22, standard library only).
// The game is the game/ folder beside this file: plain static files a
// desktop browser plays offline. This program copies game/ and
// screenshots/ to /output (MAKEFUN_OUTPUT_DIR stands in outside the
// grader) and writes /output/dossier.json with buildDossier from the
// kit's vendor/makefun-game.ts, unchanged. It runs twice and must write
// identical bytes both times, so nothing here reads the clock or random.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: dossier text 160 KiB, at most 4 screenshots of at
// most 256 KiB each, game/ at most 993 entries and 48 MiB, paths at most
// 1000 bytes. buildDossier refuses anything over them.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('Tidefall Tactics: game, screenshots and dossier.json written to ' + out);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('Dossier refused: ' + err.message);
    process.exit(1);
  }
  throw err;
}
