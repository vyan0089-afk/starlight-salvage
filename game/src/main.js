// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens: title,
// play, paused and game over.
//
// ?seed=N fixes the Reach. ?shot=start|play|discover|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY, DEFAULT_SEED, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_ARRIVE, EVENT_DISCOVER, EVENT_HIT, EVENT_LOSE, EVENT_RELIC, EVENT_SLINGSHOT, EVENT_TRADE, EVENT_WIN } from './world.js';
import { ACTION_CONFIRM, ACTION_MINE, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, ACTION_SCAN, ACTION_TRADE, createInput } from './input.js';
import { BUTTONS, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, TRADE_ROWS, createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { isMuted, sfx, toggleMute, unlockAudio } from './audio.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : DEFAULT_SEED;

const canvas = document.getElementById('game');
const status = document.getElementById('status');

/** Load the embedded images; a missing one is a blank backdrop, never a crash. */
function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function loadAssets() {
  const [nebula, bubble, earth, ship, shipDmg1, shipDmg2, shipDmg3, ufo, enemy, meteorBrown, meteorGrey, laser, star, fire0, fire1, fire2, fire3, bgPurple, planetJupiter, planetSaturn, planetMars, planetNeptune, planetUranus, planetMercury, planetMoon] = await Promise.all([
    loadImage('./images/nebula.jpg'),
    loadImage('./images/bubble.jpg'),
    loadImage('./images/earth.jpg'),
    loadImage('./images/kenney/ship_blue.png'),
    loadImage('./images/kenney/ship_dmg1.png'),
    loadImage('./images/kenney/ship_dmg2.png'),
    loadImage('./images/kenney/ship_dmg3.png'),
    loadImage('./images/kenney/ufo.png'),
    loadImage('./images/kenney/enemy.png'),
    loadImage('./images/kenney/meteor_brown.png'),
    loadImage('./images/kenney/meteor_grey.png'),
    loadImage('./images/kenney/laser.png'),
    loadImage('./images/kenney/star.png'),
    loadImage('./images/kenney/fire0.png'),
    loadImage('./images/kenney/fire1.png'),
    loadImage('./images/kenney/fire2.png'),
    loadImage('./images/kenney/fire3.png'),
    loadImage('./images/kenney/bg_purple.png'),
    loadImage('./images/planets/jupiter.jpg'),
    loadImage('./images/planets/saturn.jpg'),
    loadImage('./images/planets/mars.jpg'),
    loadImage('./images/planets/neptune.jpg'),
    loadImage('./images/planets/uranus.jpg'),
    loadImage('./images/planets/mercury.jpg'),
    loadImage('./images/planets/moon.jpg'),
  ]);
  try {
    await Promise.all([
      document.fonts.load('700 17px Orbitron'),
      document.fonts.load('600 14px Rajdhani'),
      document.fonts.load('400 14px "Share Tech Mono"'),
    ]);
  } catch {
    // Embedded fonts failing still leaves the system-font fallback stack.
  }
  return { nebula, bubble, earth, ship, shipDmg1, shipDmg2, shipDmg3, ufo, enemy, meteorBrown, meteorGrey, laser, star, fire0, fire1, fire2, fire3, bgPurple, planetJupiter, planetSaturn, planetMars, planetNeptune, planetUranus, planetMercury, planetMoon };
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score lasts this visit.
  }
}

function runShot(world, renderer) {
  const scene = stageShot(shot, world);
  let painted = 0;
  function paint() {
    const view = { selectedId: world.state.selectedId, hoverId: null, hoverButton: null };
    renderer.draw(world, scene.screen, scene.best, view);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else {
      window.__shotReady = true;
      document.title = 'shot-ready';
    }
  }
  requestAnimationFrame(paint);
}

function runGame(world, renderer) {
  const input = createInput(canvas);
  // Read-only handle for automated playtests (and curious players): the live
  // world object. It changes nothing about the game.
  window.__starlight = world;
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    input.takeClick();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Scan the Reach, recover three relics, come home.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    const finalScore = world.score();
    if (finalScore > best) {
      best = finalScore;
      saveBest(best);
    }
    announce(world.state.phase === 'won'
      ? `Home at last. Score ${finalScore}. Best ${best}.`
      : `Run over. Score ${finalScore}. Best ${best}.`);
  }

  function playEvents(events) {
    if (events & EVENT_RELIC) sfx.relic();
    else if (events & EVENT_DISCOVER) sfx.discover();
    if (events & EVENT_ARRIVE) sfx.arrive();
    if (events & EVENT_SLINGSHOT) sfx.slingshot();
    if (events & EVENT_TRADE) sfx.trade();
    if (events & EVENT_HIT) sfx.hit();
    if (events & EVENT_WIN) {
      sfx.win();
      endGame();
    } else if (events & EVENT_LOSE) {
      sfx.lose();
      endGame();
    }
  }

  function tradeRowAction(rowId) {
    const st = world.state;
    if (!st.tradeOpen) return;
    let events = 0;
    if (rowId === 'sell') events = world.doSellCargo();
    else if (rowId === 'fuel') events = world.doBuyFuel();
    else if (rowId === 'repair') events = world.doRepair();
    else events = world.doBuyUpgrade(rowId);
    playEvents(events);
  }

  function handleClick(click) {
    if (!click || screen !== SCREEN_PLAY) return;
    const st = world.state;
    const panel = renderer.tradePanelRect();
    if (st.tradeOpen) {
      if (click.x >= panel.x && click.x <= panel.x + panel.w && click.y >= panel.y && click.y <= panel.y + panel.h) {
        TRADE_ROWS.forEach((row, i) => {
          const y = panel.y + 84 + i * 44;
          if (click.y >= y && click.y <= y + 36) tradeRowAction(row.id);
        });
      } else {
        world.closeTrade();
      }
      return;
    }
    for (const b of BUTTONS) {
      if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
        if (b.id === 'scan') {
          const events = world.requestScan();
          if (events) sfx.scan();
        } else if (b.id === 'mine') {
          const site = world.currentSystem().sites.find((s) => s.scanned && !s.discovered);
          if (site) world.requestMine(site.id);
        } else if (b.id === 'trade') {
          world.openTrade();
          sfx.click();
        }
        return;
      }
    }
    const site = world.siteAt(click.x, click.y);
    if (site) {
      world.requestMine(site.id);
      return;
    }
    const system = world.systemAt(click.x, click.y);
    if (system) {
      if (system.id === st.systemId) return;
      if (st.selectedId === system.id) {
        const events = world.requestTravel(system.id);
        if (events) sfx.travel();
        else sfx.deny();
      } else {
        st.selectedId = system.id;
        sfx.click();
      }
    } else {
      st.selectedId = null;
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    const digit = input.takeDigit();
    if (actions & ACTION_MUTE) {
      const nowMuted = toggleMute();
      announce(nowMuted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && screen !== SCREEN_TITLE) {
      startGame();
      return;
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      if (actions & ACTION_CONFIRM) {
        unlockAudio();
        startGame();
      }
      return;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (world.state.tradeOpen) {
      if (digit !== null) tradeRowAction(TRADE_ROWS[digit - 1].id);
      if (actions & ACTION_TRADE) world.closeTrade();
      handleClick(input.takeClick());
      return;
    }
    if (actions & ACTION_SCAN) {
      const events = world.requestScan();
      if (events) sfx.scan();
    }
    if (actions & ACTION_MINE) {
      const site = world.currentSystem().sites.find((s) => s.scanned && !s.discovered);
      if (site) world.requestMine(site.id);
    }
    if (actions & ACTION_TRADE) {
      if (world.stationHere()) {
        world.openTrade();
        sfx.click();
      }
    }
    const click = input.takeClick();
    handleClick(click);
  }

  function step() {
    if (screen === SCREEN_TITLE) return;
    const events = world.step(STEP, input.thrust());
    playEvents(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    // Defensive guard: if the world ended outside a loop step, still show it.
    if (screen === SCREEN_PLAY && world.state.phase !== 'play') endGame();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    // Hover state for the renderer: which system and button sit under the mouse.
    const mouse = input.mousePosition();
    const hoverSystem = world.systemAt(mouse.x, mouse.y);
    world.state.hoverId = hoverSystem ? hoverSystem.id : null;
    let hoverButton = null;
    for (const b of BUTTONS) {
      if (mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h) hoverButton = b.id;
    }
    const view = { selectedId: world.state.selectedId, hoverId: world.state.hoverId, hoverButton };
    renderer.draw(world, screen, best, view);
  }

  // Leaving the tab pauses a running game rather than letting the flare timer run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  // A click anywhere on the title screen starts the run.
  canvas.addEventListener('mousedown', () => {
    if (screen === SCREEN_TITLE) {
      unlockAudio();
      startGame();
    } else if (screen === SCREEN_OVER) {
      startGame();
    }
  });

  announce('Starlight Salvage. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

loadAssets().then((images) => {
  const world = createWorld(createRandom(seed), seed);
  const renderer = createRenderer(canvas, images);
  if (shot) runShot(world, renderer);
  else runGame(world, renderer);
});
