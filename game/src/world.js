// World: the whole game state and its rules — waves, kills, combo, scrap,
// power-ups, the between-wave upgrade shop, and every collision.
// Renderers read this state; they never mutate it.

import { CFG, SCORE, PALETTE } from './config.js';
import { mulberry32, range } from './random.js';
import { spawnEnemy, pickWaveKind, updateEnemy, enemyFire, ENEMY_KINDS } from './enemies.js';
import { makeShotPools, firePlayerShot, updateShots, updateHeat } from './shots.js';
import { ParticleSystem } from './particles.js';

export const PHASES = {
  TITLE: 'title',
  PLAY: 'play',
  UPGRADE: 'upgrade',
  GAMEOVER: 'gameover',
};

export const POWERUP_KINDS = ['spread', 'shield', 'rapid'];

export const UPGRADE_DEFS = [
  { id: 'rate', name: 'OVERDRIVE COILS', desc: 'Fire rate +18%', max: 5 },
  { id: 'spread', name: 'TRIPLE FORGE', desc: 'Extra shot stream', max: 2 },
  { id: 'shield', name: 'AEGIS PLATING', desc: 'Start each wave shielded', max: 3 },
];

export function upgradeCost(def, level) {
  return Math.round(CFG.upgradeCostBase * Math.pow(CFG.upgradeCostGrowth, level));
}

export function createWorld(seed = 1337) {
  const rng = mulberry32(seed);
  return {
    rng,
    seed,
    phase: PHASES.TITLE,
    time: 0,
    score: 0,
    scrap: 0,
    lives: CFG.playerLives,
    wave: 1,
    combo: 1,
    comboTimer: 0,
    kills: 0,
    shotsFired: 0,
    player: {
      x: CFG.width / 2,
      y: CFG.height - 90,
      radius: CFG.playerRadius,
      fireTimer: 0,
      heat: 0,
      overheated: false,
      invuln: 0,
      shield: 0,
      shieldLevel: 0,
    },
    upgrades: { rate: 0, spread: 0, shield: 0 },
    powerups: { spread: 0, rapid: 0 }, // remaining seconds
    enemies: [],
    bullets: makeShotPools(),
    pickups: [],
    particles: new ParticleSystem(),
    stars: makeStars(rng),
    // Wave director state.
    spawnQueue: 0,
    spawnTimer: 0,
    waveActive: false,
    bossSpawned: false,
    boss: null,
    banner: '',
    bannerTimer: 0,
    gameOverAt: 0,
    finalScore: 0,
    bestCombo: 1,
  };
}

function makeStars(rng) {
  const stars = [];
  for (let i = 0; i < CFG.starCount; i++) {
    stars.push({
      x: rng() * CFG.width,
      y: rng() * CFG.height,
      speed: 12 + rng() * 42,
      size: rng() < 0.85 ? 1 : 2,
      tw: rng() * Math.PI * 2,
    });
  }
  return stars;
}

export function startRun(world) {
  const seed = world.seed;
  const fresh = createWorld(seed);
  Object.assign(world, fresh);
  world.phase = PHASES.PLAY;
  beginWave(world);
}

export function beginWave(world) {
  const wave = world.wave;
  const isBoss = wave % CFG.bossEvery === 0;
  world.spawnQueue = isBoss ? 6 : CFG.enemiesPerWave + (wave - 1) * 2;
  world.spawnTimer = 0.6;
  world.waveActive = true;
  world.bossSpawned = false;
  world.boss = null;
  if (isBoss) {
    world.banner = `WAVE ${wave} — VOID HERALD INBOUND`;
  } else {
    world.banner = `WAVE ${wave}`;
  }
  world.bannerTimer = 2.2;
  if (world.upgrades.shield > 0) world.player.shield = world.upgrades.shield;
}

function spawnBoss(world) {
  const boss = spawnEnemy(world.rng, 'boss', world.wave, CFG.width / 2, -60);
  world.enemies.push(boss);
  world.boss = boss;
  world.bossSpawned = true;
}

// One frame of play. `input` is the Input instance, `audio` the AudioEngine.
export function updateWorld(world, input, audio, dt) {
  world.time += dt;
  for (const s of world.stars) {
    s.y += s.speed * dt;
    s.tw += dt * 2;
    if (s.y > CFG.height) { s.y = -2; s.x = world.rng() * CFG.width; }
  }
  world.particles.update(dt);
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  if (world.phase !== PHASES.PLAY) return;

  const p = world.player;
  if (p.invuln > 0) p.invuln -= dt;
  // Shield is a hit count, not a timer: it only drops when it absorbs a hit.
  for (const k of ['spread', 'rapid']) {
    if (world.powerups[k] > 0) world.powerups[k] -= dt;
  }
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 1;
  }

  movePlayer(world, input, dt);
  firePlayer(world, input, audio, dt);
  spawnDirector(world, dt);
  updateEnemies(world, audio, dt);
  updateShots(world.bullets, dt);
  updatePickups(world, dt);
  checkCollisions(world, audio);
  checkWaveEnd(world, audio);
}

function movePlayer(world, input, dt) {
  const p = world.player;
  const mv = input.moveVector();
  const speed = CFG.playerSpeed;
  if (mv.x !== 0 || mv.y !== 0) {
    p.x += mv.x * speed * dt;
    p.y += mv.y * speed * dt;
  } else if (input.mouse.active) {
    // Mouse steering: ease toward the cursor, keyboard always wins.
    const dx = input.mouse.x - p.x;
    const dy = input.mouse.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 6) {
      const step = Math.min(dist, speed * 1.25 * dt);
      p.x += (dx / dist) * step;
      p.y += (dy / dist) * step;
    }
  }
  p.x = Math.max(20, Math.min(CFG.width - 20, p.x));
  p.y = Math.max(CFG.height * 0.35, Math.min(CFG.height - 40, p.y));
}

function firePlayer(world, input, audio, dt) {
  const p = world.player;
  const rateLevel = world.upgrades.rate;
  const rapid = world.powerups.rapid > 0;
  const cooldown = CFG.playerFireCooldown * Math.pow(0.82, rateLevel) * (rapid ? 0.55 : 1);
  p.fireTimer -= dt;
  const wantFire = input.firing;
  const heatState = updateHeat(p.heat, p.overheated, wantFire, dt);
  const wasOverheated = p.overheated;
  p.heat = heatState.heat;
  p.overheated = heatState.overheated;
  if (p.overheated && !wasOverheated && audio) audio.overheat();
  if (!wantFire || p.overheated || p.fireTimer > 0) return;
  p.fireTimer = cooldown;
  const spreadLevel = 1 + world.upgrades.spread + (world.powerups.spread > 0 ? 1 : 0);
  const added = firePlayerShot(world.bullets, p, spreadLevel, p.heat);
  p.heat = Math.min(CFG.heatOverheatAt, p.heat + added);
  if (p.heat >= CFG.heatOverheatAt) p.overheated = true;
  world.shotsFired += 1;
  if (audio) audio.shoot();
  world.particles.trail(p.x, p.y - p.radius, PALETTE.bullet);
}

function spawnDirector(world, dt) {
  if (!world.waveActive) return;
  const isBossWave = world.wave % CFG.bossEvery === 0;
  if (isBossWave && !world.bossSpawned && world.spawnQueue <= 0 && world.enemies.length === 0) {
    spawnBoss(world);
    return;
  }
  if (world.spawnQueue <= 0) return;
  world.spawnTimer -= dt;
  if (world.spawnTimer > 0) return;
  const interval = Math.max(CFG.waveSpawnFloor, CFG.waveSpawnInterval - world.wave * 0.05);
  world.spawnTimer = interval;
  const kind = pickWaveKind(world.rng, world.wave);
  world.enemies.push(spawnEnemy(world.rng, kind, world.wave));
  world.spawnQueue -= 1;
}

function updateEnemies(world, audio, dt) {
  const p = world.player;
  for (const e of world.enemies) {
    updateEnemy(e, dt, p, world.rng);
    const shots = enemyFire(e, dt, p);
    for (const s of shots) world.bullets.enemy.push(s);
  }
  world.enemies = world.enemies.filter((e) => e.y < CFG.height + 80 && e.x > -90 && e.x < CFG.width + 90);
}

function updatePickups(world, dt) {
  for (const pk of world.pickups) {
    pk.y += CFG.powerupFallSpeed * dt;
    pk.t += dt;
  }
  world.pickups = world.pickups.filter((pk) => pk.y < CFG.height + 20);
}

function killEnemy(world, e, audio) {
  const kind = e.kind;
  const baseScore = SCORE[kind] ?? 100;
  const gained = Math.round(baseScore * world.combo);
  world.score += gained;
  world.scrap += ENEMY_KINDS[kind].scrap;
  world.kills += 1;
  world.combo = Math.min(CFG.comboMax, world.combo + CFG.comboStep);
  world.bestCombo = Math.max(world.bestCombo, world.combo);
  world.comboTimer = CFG.comboWindow;
  world.particles.burst(e.x, e.y, e.color, kind === 'boss' ? 60 : 18, kind === 'boss' ? 320 : 180);
  world.particles.addShake(kind === 'boss' ? 10 : 3);
  world.particles.floater(e.x, e.y - 10, `+${gained}`, '#ffe14d');
  if (audio) audio.enemyDie();
  if (kind === 'splitter') {
    for (const side of [-1, 1]) {
      const mini = spawnEnemy(world.rng, 'splitterMini', world.wave, e.x + side * 24, e.y);
      mini.vy = 90;
      world.enemies.push(mini);
    }
  }
  if (kind === 'boss') {
    world.boss = null;
    world.particles.burst(e.x, e.y, '#ffffff', 80, 380);
  }
  maybeDropPowerup(world, e);
}

function maybeDropPowerup(world, e) {
  if (world.rng() > CFG.powerupDropChance) return;
  const kind = POWERUP_KINDS[Math.floor(world.rng() * POWERUP_KINDS.length)];
  world.pickups.push({ x: e.x, y: e.y, kind, t: 0 });
}

function hurtPlayer(world, audio) {
  const p = world.player;
  if (p.invuln > 0) return;
  if (p.shield > 0) {
    p.shield -= 1;
    p.invuln = 1.2;
    world.particles.burst(p.x, p.y, PALETTE.shield, 22, 220);
    world.particles.addShake(5);
    if (audio) audio.playerHit();
    return;
  }
  world.lives -= 1;
  world.combo = 1;
  world.comboTimer = 0;
  p.invuln = 2.0;
  p.heat = 0;
  p.overheated = false;
  world.particles.burst(p.x, p.y, PALETTE.player, 40, 300);
  world.particles.addShake(9);
  if (audio) audio.playerHit();
  if (world.lives <= 0) {
    world.phase = PHASES.GAMEOVER;
    world.finalScore = world.score;
    world.gameOverAt = world.time;
    if (audio) audio.gameOver();
  }
}

function checkCollisions(world, audio) {
  const p = world.player;
  // Player bullets vs enemies.
  for (const b of world.bullets.player) {
    for (const e of world.enemies) {
      const dx = b.x - e.x;
      const dy = b.y - e.y;
      const rr = b.radius + e.radius;
      if (dx * dx + dy * dy < rr * rr) {
        b.y = -9999; // mark spent
        e.hp -= b.damage;
        world.particles.burst(b.x, b.y, '#ffffff', 3, 90);
        if (e.hp <= 0) killEnemy(world, e, audio);
        break;
      }
    }
  }
  world.bullets.player = world.bullets.player.filter((b) => b.y > -100);
  world.enemies = world.enemies.filter((e) => e.hp > 0);
  // Enemy bullets vs player.
  for (const b of world.bullets.enemy) {
    const dx = b.x - p.x;
    const dy = b.y - p.y;
    const rr = b.radius + p.radius - 4;
    if (dx * dx + dy * dy < rr * rr) {
      b.y = CFG.height + 999;
      hurtPlayer(world, audio);
    }
  }
  world.bullets.enemy = world.bullets.enemy.filter((b) => b.y < CFG.height + 100);
  // Enemies vs player (ramming).
  for (const e of world.enemies) {
    const dx = e.x - p.x;
    const dy = e.y - p.y;
    const rr = e.radius + p.radius - 4;
    if (dx * dx + dy * dy < rr * rr) {
      e.hp = 0;
      killEnemy(world, e, audio);
      hurtPlayer(world, audio);
    }
  }
  world.enemies = world.enemies.filter((e) => e.hp > 0);
  // Pickups vs player.
  for (const pk of world.pickups) {
    const dx = pk.x - p.x;
    const dy = pk.y - p.y;
    if (dx * dx + dy * dy < 34 * 34) {
      pk.y = CFG.height + 999;
      applyPowerup(world, pk.kind, audio);
    }
  }
  world.pickups = world.pickups.filter((pk) => pk.y < CFG.height + 100);
}

function applyPowerup(world, kind, audio) {
  if (kind === 'spread') world.powerups.spread = CFG.powerupDuration;
  if (kind === 'rapid') world.powerups.rapid = CFG.powerupDuration;
  if (kind === 'shield') world.player.shield = Math.min(3, world.player.shield + 1);
  world.particles.floater(world.player.x, world.player.y - 30, kind.toUpperCase() + '!', PALETTE.scrap);
  if (audio) audio.powerup();
}

function checkWaveEnd(world, audio) {
  if (!world.waveActive) return;
  if (world.spawnQueue > 0 || world.enemies.length > 0) return;
  world.waveActive = false;
  world.score += CFG.waveClearBonus;
  world.particles.floater(CFG.width / 2, CFG.height / 2 - 60, `WAVE BONUS +${CFG.waveClearBonus}`, PALETTE.scrap);
  if (audio) audio.waveClear();
  world.phase = PHASES.UPGRADE;
  world.banner = 'WAVE CLEAR — FORGE UPGRADES';
  world.bannerTimer = 3;
}

export function nextWave(world) {
  world.wave += 1;
  world.phase = PHASES.PLAY;
  beginWave(world);
}

export function buyUpgrade(world, defId, audio) {
  const def = UPGRADE_DEFS.find((d) => d.id === defId);
  if (!def) return false;
  const level = world.upgrades[defId];
  if (level >= def.max) return false;
  const cost = upgradeCost(def, level);
  if (world.scrap < cost) return false;
  world.scrap -= cost;
  world.upgrades[defId] = level + 1;
  if (defId === 'shield') world.player.shield = Math.min(3, world.player.shield + 1);
  if (audio) audio.upgrade();
  return true;
}

// Debug snapshot for the playtest harness (and window.__game).
export function debugSnapshot(world) {
  return {
    phase: world.phase,
    score: world.score,
    scrap: world.scrap,
    lives: world.lives,
    wave: world.wave,
    combo: Number(world.combo.toFixed(2)),
    enemies: world.enemies.length,
    playerBullets: world.bullets.player.length,
    heat: Math.round(world.player.heat),
    overheated: world.player.overheated,
    kills: world.kills,
    shotsFired: world.shotsFired,
  };
}
