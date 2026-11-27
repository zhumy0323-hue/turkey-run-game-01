// Gobble & Go — tuning, stages and the autumn palette, all in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size. Distances are in metres:
// 1 metre = 40 world pixels of scrolling ground.

export const FIELD = { width: 1280, height: 720, groundY: 600 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** Pixels of ground scroll that make one metre of escape. */
export const PX_PER_METRE = 40;

/** The turkey runs at a fixed spot on screen; the world scrolls past it. */
export const TURKEY_X = 300;

export const TURKEY = {
  width: 56,
  height: 62,
  standHeight: 62,
  slideHeight: 34,
  gravity: 2200,
  jumpVelocity: 1050,
  slideTime: 0.95,
  stumbleTime: 0.55,
  invulnerable: 1.4,
};

/** The farmer starts this far behind the turkey, in pixels. Caught at 46 or less. */
export const FARMER = {
  startGap: 230,
  maxGap: 270,
  catchGap: 46,
  stumbleGain: 78,
  recoverPerSecond: 14,
};

export const LIVES = 3;

/** How far the turkey must run to be free: past the kitchen door. */
export const ESCAPE_DISTANCE = 1200;

/** Stages of the escape, by distance in metres. The kitchen is where the oven lives. */
export const STAGES = [
  { name: 'The Farmyard', from: 0, to: 350, sky: ['#f7c873', '#f2a35e'], hill: '#c98a3d' },
  { name: 'The Barnyard', from: 350, to: 750, sky: ['#f0b45c', '#dd7f45'], hill: '#a86a2e' },
  { name: 'The Kitchen', from: 750, to: 1200, sky: ['#e89a52', '#b4552d'], hill: '#7e4a22' },
];

export const RUN = {
  baseSpeed: 330,
  speedPerMetre: 0.16,
  maxSpeed: 560,
  slowFactor: 0.82,
  fastFactor: 1.14,
  cornPoints: 10,
  featherPoints: 50,
  dodgePoints: 2,
};

/** Obstacle kinds. Jump the hay, fence, oven and pumpkin; slide under the knife rack. */
export const KIND_HAY = 0;
export const KIND_FENCE = 1;
export const KIND_OVEN = 2;
export const KIND_RACK = 3;
export const KIND_PUMPKIN = 4;
export const KIND_CORN = 5;
export const KIND_FEATHER = 6;

export const OBSTACLES = {
  [KIND_HAY]: { width: 74, height: 66, jump: true },
  [KIND_FENCE]: { width: 46, height: 96, jump: true },
  [KIND_OVEN]: { width: 110, height: 88, jump: true },
  [KIND_RACK]: { width: 96, height: 120, jump: false },
  [KIND_PUMPKIN]: { width: 52, height: 52, jump: true },
};

export const SPAWN = {
  firstGapMetres: 14,
  minGapMetres: 9,
  maxGapMetres: 17,
  cornChance: 0.42,
  featherChance: 0.07,
};

/** How many moving things can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 48;

export const PALETTE = {
  backdrop: '#241708',
  ground: '#8a5a28',
  groundTop: '#a9743a',
  dirt: '#6e4519',
  text: '#fff6e3',
  muted: '#f3d9a4',
  accent: '#ffb02e',
  danger: '#e5484d',
  panel: 'rgba(43, 24, 6, 0.92)',
  panelEdge: '#ffb02e',
  turkeyBody: '#8a5230',
  turkeyWing: '#6e3f22',
  tail: ['#b4552d', '#d2691e', '#e8a33c', '#f2c94c'],
  head: '#e8e0d0',
  wattle: '#e5484d',
  beak: '#f2a33c',
  farmerShirt: '#3e6b8e',
  farmerApron: '#f3ead2',
  farmerHat: '#c9a227',
  farmerSkin: '#e8b98a',
  hay: '#e0aa3e',
  hayDark: '#b9832a',
  fence: '#7a4a26',
  oven: '#4a4a52',
  ovenGlow: '#ff7a1a',
  knife: '#dfe5ec',
  knifeHandle: '#5a2d12',
  pumpkin: '#e8762a',
  corn: '#f2c94c',
  feather: '#ffd94d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best distance is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-and-go.best';
