// Gobble Dash — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 600 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How many pixels of scrolling make one metre of escape distance. */
export const PX_PER_METRE = 50;

/** Distance that wins the game: reach the woods and the turkey is free. */
export const ESCAPE_METRES = 2000;

export const TURKEY = {
  x: 240,
  width: 62,
  height: 66,
  duckHeight: 36,
  jumpVelocity: -950,
  doubleJumpVelocity: -920,
  gravity: 2100,
  // A longer breather after a hit: one mistake must not cascade into the
  // next hazard before the turkey can see it.
  invulnerableSeconds: 2.2,
};

export const LIVES = 3;

/** Base scroll speed (px/s) and how it grows as the turkey gets further. */
export const SPEED = {
  base: 300,
  perStage: 28,
  sprint: 1.35,
  slow: 0.7,
  stumble: 0.55,
  stumbleSeconds: 0.8,
  dash: 1.5,
  dashSeconds: 3,
};

/** The farmer behind the turkey. gap is in pixels; 0 means caught. His pace
 * sits just above the turkey's base speed, so a steady runner is slowly
 * caught — sprinting, corn and pie are what open the distance again. */
export const FARMER = {
  startGap: 340,
  pace: 306,
  pacePerStage: 26,
  warnGap: 150,
  hitPenalty: 70,
  cornBonus: 9,
  pieBonus: 130,
};

/** Stages of the escape: farmyard, then the barn, then the kitchen. */
export const STAGES = [
  { name: 'THE FARMYARD', fromMetres: 0, sky: ['#f7b267', '#e07a5f'], ground: '#7a5a2e' },
  { name: 'THE BARN', fromMetres: 600, sky: ['#e07856', '#8d4a6b'], ground: '#5d4126' },
  { name: 'THE KITCHEN', fromMetres: 1300, sky: ['#c96f4a', '#5b3a5e'], ground: '#4a2f28' },
];

export const SPAWN = {
  interval: 1.65,
  intervalPerStage: -0.15,
  minInterval: 1.0,
  doubleChance: 0.14,
};

export const POINTS = { metre: 10, corn: 25, dodge: 5, feather: 50, pie: 40, cranberry: 100 };

/** Seconds a golden feather's shield lasts. */
export const SHIELD_SECONDS = 6;

export const PALETTE = {
  skyTop: '#f7b267',
  skyBottom: '#e07a5f',
  sun: '#ffd166',
  cloud: '#fff3e0',
  hillFar: '#a9713f',
  hillNear: '#8a5a2e',
  ground: '#7a5a2e',
  grass: '#5e8c3a',
  leaf: ['#e07a2f', '#c94f2e', '#e8a33c', '#8a5a2e'],
  turkeyBody: '#8a5230',
  turkeyDark: '#6b3f24',
  turkeyWing: '#a0663a',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#7a3b1e', '#c97b2d'],
  head: '#d9a066',
  beak: '#e8a33c',
  wattle: '#e5534b',
  eye: '#1d1a16',
  farmerShirt: '#3f6fb5',
  farmerOveralls: '#2e4a6b',
  farmerSkin: '#e8b88a',
  farmerHat: '#c9a227',
  fence: '#8a6a42',
  hay: '#e8c95a',
  pumpkin: '#e07a1e',
  oven: '#3a3f4a',
  ovenDoor: '#22242c',
  knifeBlade: '#dfe3ea',
  knifeHandle: '#5a3a22',
  corn: '#f2c94c',
  cornHusk: '#5e8c3a',
  featherGold: '#ffd166',
  pie: '#a0663a',
  text: '#fff7e8',
  textDark: '#2b1d12',
  panel: 'rgba(43, 29, 18, 0.82)',
  danger: '#e5534b',
  heart: '#e5534b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best escape is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-dash.best';
