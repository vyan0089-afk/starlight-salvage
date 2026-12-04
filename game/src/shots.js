// The screenshot scenes behind ?shot=start|play|discover|end. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by the same greedy pilot a player could imitate, so the frame is
// what a short game really looks like and the same seed always gives the
// same frame. No screenshot is staged by hand: the discover scene only
// chooses which real relic moment to keep — the one at a planet system,
// the way a trailer picks a level to show.

import { STEP } from './config.js';
import { EVENT_DISCOVER, EVENT_RELIC } from './world.js';
import { pilotAction } from './autopilot.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const PLAY_SECONDS = 12;
const DISCOVER_LIMIT_SECONDS = 900;
const END_LIMIT_SECONDS = 1500;
const SAMPLE = STEP;

/** Step the world forward `seconds` of game time with the pilot deciding. */
function playForward(world, seconds) {
  const steps = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    if (world.state.phase !== 'play') break;
    pilotAction(world);
    world.step(SAMPLE, { x: 0, y: 0 });
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Names: start (title), play (mid-game), discover
 * (the moment a relic is recovered), end (the win screen).
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'discover' && name !== 'end') {
    return { screen: SCREEN_TITLE, best: 0 };
  }

  if (name === 'play') {
    playForward(world, PLAY_SECONDS);
    // Fire one more echo ping so the frame shows the scan answering. The
    // cooldown is cleared first so the pulse is guaranteed, not luck.
    if (world.state.phase === 'play' && world.state.mode === 'map') {
      world.state.scanCooldown = 0;
      world.requestScan();
      for (let i = 0; i < Math.floor(0.5 / SAMPLE); i += 1) world.step(SAMPLE, { x: 0, y: 0 });
    }
    return { screen: SCREEN_PLAY, best: 0 };
  }

  if (name === 'discover') {
    // The cover frame: the relic recovered at a planet system, so the
    // dossier shows a real planet. The pilot still plays for real — this
    // only chooses WHICH relic moment the trailer keeps. If no relic ever
    // comes from a planet system, the last relic is the frame instead.
    const steps = Math.floor(DISCOVER_LIMIT_SECONDS / SAMPLE);
    for (let i = 0; i < steps; i += 1) {
      if (world.state.phase !== 'play') break;
      pilotAction(world);
      const events = world.step(SAMPLE, { x: 0, y: 0 });
      if (events & EVENT_RELIC) {
        const here = world.currentSystem();
        if (here.sites.some((s) => s.kind === 'planet')) break;
        if (world.state.ship.relics >= 3) break;
      }
    }
    // Let the banner settle for a few frames so it reads, not flashes.
    for (let i = 0; i < Math.floor(0.3 / SAMPLE); i += 1) world.step(SAMPLE, { x: 0, y: 0 });
    return { screen: SCREEN_PLAY, best: 0 };
  }

  // end: play to the win. The greedy pilot is expected to win on the fixed
  // seed; if it loses, the frame still shows the real end screen (a loss).
  const steps = Math.floor(END_LIMIT_SECONDS / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    if (world.state.phase !== 'play') break;
    pilotAction(world);
    world.step(SAMPLE, { x: 0, y: 0 });
  }
  return { screen: SCREEN_OVER, best: world.score() };
}
