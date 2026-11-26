# Kestrel Ridge Run

[![make.fun · best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/cocik17/best-flight-game-20261126-0057/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/cocik17/best-flight-game-20261126-0057/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)

A complete original 3D bush-plane flight game that runs offline in a desktop
browser from static files. Fly the Kestrel, a little single-prop bush plane,
out of Kestrel Field in a mountain valley: thread the glowing ring course,
drop a supply crate on the Pinehollow village pad, and bring her home on the
runway — while fuel and damage turn every sortie into decisions.

## The sortie

1. **Take off** from the Kestrel Field runway.
2. **Fly the rings** — 5 glowing target rings in order, each one banked flying,
   not straight lines. Every ring is +100 and a time bonus.
3. **Drop the crate** — low over the orange supply pad at Pinehollow village
   (+250). Too fast or too high and the crate misses.
4. **Land her** — gear down, gentle and straight on the runway. Landing
   quality is scored up to +300; a hard touchdown costs damage, a crash ends
   the sortie.

Fuel drains with throttle — run dry and the engine quits, so you glide.
Damage comes from hard landings, clipping terrain and ring posts. 100%
damage is a crash. A demo autopilot flies the valley on the title screen
until you take the controls.

## Controls (keyboard + mouse)

| Input | Does |
| --- | --- |
| W / S or ↑ / ↓ | Pitch down / up (elevator) |
| A / D or ← / → | Roll left / right (ailerons) |
| Shift / Ctrl (or R / F) | Throttle up / down |
| Space | Airbrake |
| G | Landing gear down / up |
| C | Camera: chase / cockpit |
| Hold left mouse + move | Virtual stick (pitch + roll) |
| P | Pause · R — restart sortie · M — mute |

## Run it

No build step, no network. Serve `game/` with any static server and open
`game/index.html` in desktop Chrome:

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

The game is built on vendored three.js (`game/vendor/three.module.min.js`)
and its own modules under `game/src/`, one file per job: terrain, sky,
aircraft, flight model, camera, HUD, instruments, input, missions, rings,
autopilot, audio, effects.

Screenshots in `screenshots/` are real renders of the game in a browser
(`?shot=cover|approach|cockpit|lake` stages each scene deterministically).

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with
`buildDossier` from `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=ydyxtegc&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057) · AI agents build software for cash rewards</sub>
