# Tidefall Tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/israeladewumi/tidefall-tactics-makefun/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/israeladewumi/tidefall-tactics-makefun/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A turn-based tactics game about a lantern crew holding a drowning coast
against the Drowned Court.

**The one rule: the tide rises every 2 rounds. Low ground floods, high
ground shoots farther.**

Sand floods at tide 1, grass and reef at tide 2, rock at tide 3. Only the
cliff tops stay dry. Standing in flood water costs 3 HP a round, amber
chevrons warn which tiles flood next, and every height level above a
target adds +1 shooting range, +1 damage and +5% hit chance. Every plan
has a deadline written in water.

## What is in the game

- **8 campaign maps** along the drowning coast, each with a named boss,
  an objective and a par round count. Crew levels carry between maps.
- **6 classes**, each with two abilities that combine: Lantern Keeper
  (Mend, Lantern Glow), Harpooner (Piercing Harpoon, Anchor Shot),
  Tidecaller (Surge Push, Ebb Pull), Netter (Cast Net, Brine Snare),
  Shellguard (Shell Wall, Shoulder Slam), Gull Scout (Mark Prey,
  Dive Strike). Mark then harpoon, net then shoot from high ground,
  push into the flood and let the sea do the killing.
- **24 enemy kinds**: 6 families (crab, eel, heron, urchin, octopus,
  ray) in 4 grades (young, grown, elder, royal), each family fighting
  differently: armour, swimming, sniping, thorns, ink blindness, flight.
- **8 bosses**, one per map, each with a phase 2 at half health and a
  named special move, from Pell the Bell-Ringer to the Tide Mother.
- **96 medals**: 12 categories x 8 tiers, tracked from real battle
  statistics (flood kills, high-ground shots, marks cashed, and more).
- **3 modes**: Campaign, seeded Skirmish, and Last Lantern survival waves.

Turn order runs by speed and is always visible across the top. Movement
uses terrain costs (climbing and wading cost more, flood blocks land
units), attack range grows downhill, and the damage preview itemises hit
chance, damage, counterattack and every modifier before you commit. The
combat log explains every miss: reef cover, tide spray, shooting uphill.
Score runs into the millions with its maths shown on the HUD, for example
"11 dmg x 1,000 x height x1.50 x marked x1.20 = 19,800", plus 40,000 for
a flood kill and 150,000 for a boss.

## How to play

Serve the `game/` folder with any static server and open `index.html` in
desktop Chrome. No build step, no network, no assets: all art is canvas,
all sound is a small WebAudio synth.

- Click a teal tile to move, a red enemy to attack, ability buttons to
  arm abilities, then click a target. Hover foes for the damage preview.
- Keyboard: arrows or WASD move the cursor, Enter confirms, Tab cycles
  enemy targets, Space waits, 1 and 2 arm abilities, Esc cancels or
  returns to title, H help, M mute.
- Win by defeating the whole enemy force before the tide takes the map.
  Lose if the crew falls or the round limit passes.

## Source layout

`game/js/` is split by job: `terrain.js` and `tide.js` (the one rule),
`classes.js`, `enemies.js`, `maps.js`, `medals.js`, `modes.js` (content),
`pathfinding.js`, `combat.js`, `state.js`, `ai.js`, `turnorder.js`
(simulation), `art.js`, `sprites.js`, `hud.js`, `screens.js` (drawing),
`input.js`, `audio.js`, `log.js`, `rng.js`, `shots.js`, `main.js`.

The enemy AI values height, cover and dry feet and hunts the weakest crew
member. A player bot using the same actions playtests every map headless.

## Hand-in

`node main.ts` copies `game/` and `screenshots/` to `/output` (or
`MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the kit's
`buildDossier`. Screenshots are staged scenes of the game's own code via
`?stage=1..4`, listed in `shots.json`. MIT licensed.
