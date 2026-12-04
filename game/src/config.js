// Every tuning number, colour and name in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size. HUD zones: top bar 0..64, map viewport 64..596,
// bottom log/objective panel 596..720.

export const FIELD = { width: 1280, height: 720 };
export const HUD = { top: 64, bottom: 596 };
export const STEP = 1 / 60;

/** Seed shown in the HUD; the same seed always builds the same Reach. */
export const DEFAULT_SEED = 20261204;

/** How many systems the Reach holds, and how many relics hide in it. */
export const SYSTEMS = 12;
export const RELICS = 3;

export const FUEL = {
  max: 100,
  start: 68,
  /** One unit of distance costs this much fuel per pixel travelled. */
  perPixel: 1 / 27,
  minCost: 3,
  /** Fuel a slingshot through a star's gold ring gives back, once per trip. */
  slingshotRefund: 5,
  slingshotRadius: 78,
  price: 5,
};

export const HULL = { max: 100, start: 100, price: 2 };

export const CARGO = { max: 20, start: 0, orePrice: 9 };

export const CREDITS = { start: 60 };

export const SCAN = {
  range: 260,
  rangePerLevel: 90,
  cooldown: 1.0,
  /** Seconds the echo ring stays visible after a ping. */
  pulseSeconds: 1.6,
};

export const MINE = {
  /** Seconds a mining pass takes at a site. */
  seconds: 3,
  /** Hull damage a hazard site can deal on a bad roll (seeded). */
  hazardDamage: 10,
  hazardChance: 0.35,
};

export const TRAVEL = {
  /** Pixels per second the Kestrel flies between systems. */
  speed: 340,
  /** Chance a belt crossing scrapes the hull (seeded roll at departure). */
  beltChance: 0.4,
  beltDamage: 12,
};

export const FLARE = {
  /** Seconds of play between solar flares. */
  every: 38,
  /** Seconds a flare warning lasts before it bites. */
  warnSeconds: 8,
  /** Hull damage for travelling while a flare is live. */
  damage: 10,
};

/** Days advance by action: travel and mining each take a day of the voyage. */
export const DAYS = { travel: 1, mine: 1 };

export const SCORE = { perRelic: 500, perDiscovery: 200, perDay: -10 };

export const UPGRADES = {
  tank: { name: 'TANK +25', cost: 180, max: 2, desc: '+25 max fuel' },
  scanner: { name: 'SCANNER +90', cost: 150, max: 2, desc: '+90 scan range' },
  engine: { name: 'ENGINE −1', cost: 170, max: 2, desc: '−1 fuel per jump' },
  cargo: { name: 'CARGO +10', cost: 120, max: 2, desc: '+10 cargo hold' },
};

/** Semantic palette: one colour, one meaning, everywhere (Pioneer-style tokens). */
export const PALETTE = {
  backdrop: '#050810',
  panel: '#0b1026',
  panelEdge: '#1d2a4a',
  text: '#e8eef7',
  muted: '#8a94a6',
  cyan: '#4dd0e1',
  gold: '#f2c94c',
  green: '#4ade80',
  amber: '#fbbf24',
  red: '#f87171',
  star: '#ffd9a0',
  ship: '#e8eef7',
  thrust: '#ff9a3d',
};

export const FONT = {
  display: 'Orbitron, "Rajdhani", sans-serif',
  hud: 'Rajdhani, "Inter", sans-serif',
  mono: '"Share Tech Mono", monospace',
};

export const BEST_KEY = 'starlight-salvage.best';

/** Original system names for the Reach; the home port is always first. */
export const SYSTEM_NAMES = [
  'Halcyon',
  'Varn Hollow',
  "Ilyssa's Tear",
  'The Brass Choir',
  'Kestrel’s Wake',
  'Marrow Deep',
  'Sable Choir',
  'The Long Quiet',
  'Ember Choir',
  'Widow’s Lantern',
  'Salt Meridian',
  'The Pale Door',
];

/** Site-name parts, combined seeded so every run reads differently. */
export const SITE_PREFIX = ['Cinder', 'Hollow', 'Vesper', 'Quartz', 'Umbral', 'Pale', 'Iron', 'Silent', 'Gilded', 'Broken', 'Far', 'Low'];
export const SITE_SUFFIX = ['Reach', 'Maw', 'Harbour', 'Drift', 'Relic', 'Field', 'Spire', 'Garden', 'Vault', 'Watch', 'Gate', 'Shelf'];

export const RELIC_NAMES = ['The First Lantern', 'The Dead-Star Compass', 'A Letter from Halcyon'];

export const SITE_KINDS = {
  planet: { label: 'PLANET', ore: 2 },
  moon: { label: 'MOON', ore: 2 },
  station: { label: 'STATION', ore: 0 },
  derelict: { label: 'DERELICT', ore: 3 },
  anomaly: { label: 'ANOMALY', ore: 4 },
};
