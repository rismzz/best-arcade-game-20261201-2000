// STARFORGE — every tuning number in one place.
// Canvas is 960 x 720 logical pixels; the page scales it to the window.

export const CFG = {
  width: 960,
  height: 720,

  // Player ship
  playerSpeed: 340,
  playerRadius: 16,
  playerLives: 3,
  playerFireCooldown: 0.14, // seconds between shots at fire-rate level 1
  playerBulletSpeed: 640,
  playerBulletDamage: 1,

  // HEAT — firing builds heat; full heat forces a cooldown lockout.
  // Venting (not firing) cools the cannon faster than passive cooling.
  heatPerShot: 7,
  heatCoolRate: 26, // heat lost per second while not firing
  heatOverheatAt: 100,
  heatUnlockAt: 35, // heat must fall below this before firing again
  heatVentBonus: 12, // extra cooling while the ship is not firing

  // Waves
  waveClearBonus: 250,
  waveSpawnInterval: 0.85, // seconds between spawns, shrinks per wave
  waveSpawnFloor: 0.28,
  enemiesPerWave: 8, // + 2 per wave
  bossEvery: 5,

  // Combo: kills chained inside the window raise the multiplier.
  comboWindow: 3.0,
  comboStep: 0.25,
  comboMax: 4,

  // Scrap economy (spent on upgrades between waves)
  scrapDrifter: 10,
  scrapWeaver: 15,
  scrapDiver: 20,
  scrapSplitter: 25,
  scrapBoss: 150,
  upgradeCostBase: 60,
  upgradeCostGrowth: 1.6,

  // Power-ups
  powerupDropChance: 0.16,
  powerupFallSpeed: 90,
  powerupDuration: 12, // seconds a timed power-up lasts

  // Enemy bullets
  enemyBulletSpeed: 210,

  // Feel
  shakeMax: 9,
  starCount: 110,
};

// Score values per enemy type.
export const SCORE = {
  drifter: 100,
  weaver: 150,
  diver: 200,
  splitter: 250,
  splitterMini: 50,
  boss: 2000,
};

// Neon palette — high contrast so the nearest threat always reads.
export const PALETTE = {
  bg: '#04060f',
  bgDeep: '#02030a',
  player: '#00f0ff',
  playerCore: '#e8feff',
  bullet: '#ffe14d',
  bulletHot: '#ff7a1a',
  enemyDrifter: '#ff4d6d',
  enemyWeaver: '#c26bff',
  enemyDiver: '#ff9f1c',
  enemySplitter: '#4dff88',
  enemyBoss: '#ff2e63',
  enemyBullet: '#ff5c8a',
  scrap: '#ffd166',
  shield: '#4dc9ff',
  spread: '#ff6bff',
  rapid: '#7dff5c',
  text: '#eaf6ff',
  dim: '#7d8db0',
  heatCool: '#00e5a0',
  heatWarm: '#ffc53d',
  heatHot: '#ff3b30',
  grid: '#0d1530',
};
