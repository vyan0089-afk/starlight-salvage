// Balance simulator (dev tool, NOT part of the entry): runs the greedy pilot
// and a careless pilot headlessly across seeds and reports win rates.
// Run: node notes/balance.mjs [seeds] [maxSeconds]
import { createRandom } from '../game/src/random.js';
import { createWorld } from '../game/src/world.js';
import { simulate, simulateIdle } from '../game/src/autopilot.js';

const seeds = Number(process.argv[2] ?? 100);
const maxSeconds = Number(process.argv[3] ?? 1500);

let greedyWins = 0;
let greedyLosses = 0;
let greedyTimeouts = 0;
let greedyDays = [];
let greedyScores = [];
let greedyRelics = [];
let lossReasons = {};
let idleWins = 0;
let idleLosses = 0;

for (let i = 0; i < seeds; i += 1) {
  const seed = 20261204 + i;
  const world = createWorld(createRandom(seed), seed);
  const result = simulate(world, maxSeconds);
  if (result.won) {
    greedyWins += 1;
    greedyDays.push(result.days);
    greedyScores.push(result.score);
  } else if (result.lost) {
    greedyLosses += 1;
    lossReasons[result.reason] = (lossReasons[result.reason] || 0) + 1;
  } else {
    greedyTimeouts += 1;
  }
  greedyRelics.push(result.relics);

  const idleWorld = createWorld(createRandom(seed), seed);
  const idle = simulateIdle(idleWorld, maxSeconds, createRandom(seed + 777));
  if (idle.won) idleWins += 1;
  if (idle.lost) idleLosses += 1;
}

const avg = (arr) => (arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1) : 'n/a');
console.log(`seeds: ${seeds}, maxSeconds: ${maxSeconds}`);
console.log(`GREEDY: wins ${greedyWins}/${seeds} (${(100 * greedyWins / seeds).toFixed(0)}%), losses ${greedyLosses}, timeouts ${greedyTimeouts}`);
console.log(`  loss reasons: ${JSON.stringify(lossReasons)}`);
console.log(`  winning runs: avg days ${avg(greedyDays)}, avg score ${avg(greedyScores)}`);
console.log(`  avg relics per run: ${avg(greedyRelics)}`);
console.log(`IDLE: wins ${idleWins}/${seeds}, losses ${idleLosses}`);

// The fixed default seed, in detail (this is the screenshot seed).
const world = createWorld(createRandom(20261204), 20261204);
const detail = simulate(world, maxSeconds);
console.log(`DEFAULT SEED 20261204: ${JSON.stringify(detail)}`);
