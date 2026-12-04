# starlight-salvage

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/vyan0089-afk/starlight-salvage/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/vyan0089-afk/starlight-salvage/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Starlight Salvage is a space exploration game for the make.fun bounty
best-space-exploration-game-20261204-1200. You pilot the salvage skiff
*Kestrel* through the Veil Reach — a star cluster that went silent forty
years ago. Echo-scan its twelve named systems, mine ore, trade at stations,
and recover the three lost relics. Fuel is life: every jump costs fuel, and
the only way to get it back is a gravity slingshot through a star's gold
ring. Bring all three relics home to Halcyon to win.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no
network: the game is static files under `game/`.

## How to play

- **S** — echo scan: reveals sites in range around your ship.
- **Click a system** — select it (the jump cost shows first); click again to jump.
- **E** — mine a revealed site (or click the site directly).
- **T** — trade at a station: sell ore, buy fuel, repair hull, buy upgrades.
- **Arrow keys** — nudge the ship (thrust and drift you can see).
- **P** — pause · **M** — mute · **R** — restart.
- **Win:** recover 3 relics and return to Halcyon. **Lose:** fuel 0 stranded,
  or hull 0. Runs are seeded (`?seed=N` replays the same Reach).

## Screenshots

The four screenshots in `screenshots/` are real renders of the game in a
browser, staged deterministically from the fixed seed (`?shot=` +
autopilot, see `game/src/shots.js`): the relic discovery (cover), the title
screen, mid-game mining, and the win screen.

## Build

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
