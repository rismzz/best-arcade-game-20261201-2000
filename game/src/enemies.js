// Enemy types and the mini-boss. Each enemy is a plain object with a kind,
// a position, a velocity, hit points and a small update closure in its kind
// table. Spawning is driven by the wave director in world.js.

import { CFG, PALETTE } from './config.js';
import { range } from './random.js';

// kind -> base stats. hp and speed scale with the wave in spawnEnemy().
export const ENEMY_KINDS = {
  drifter: { hp: 1, speed: 55, radius: 18, score: 100, scrap: 10, color: PALETTE.enemyDrifter, fireRate: 0 },
  weaver: { hp: 2, speed: 80, radius: 16, score: 150, scrap: 15, color: PALETTE.enemyWeaver, fireRate: 0.4 },
  diver: { hp: 2, speed: 70, radius: 17, score: 200, scrap: 20, color: PALETTE.enemyDiver, fireRate: 0 },
  splitter: { hp: 3, speed: 48, radius: 22, score: 250, scrap: 25, color: PALETTE.enemySplitter, fireRate: 0 },
  splitterMini: { hp: 1, speed: 130, radius: 10, score: 50, scrap: 5, color: PALETTE.enemySplitter, fireRate: 0 },
  boss: { hp: 60, speed: 40, radius: 52, score: 2000, scrap: 150, color: PALETTE.enemyBoss, fireRate: 1.6 },
};

export function spawnEnemy(rng, kind, wave, x, y) {
  const base = ENEMY_KINDS[kind];
  // HP grows one extra point every four waves so late waves stay threatening.
  const hpScale = 1 + Math.floor((wave - 1) / 4);
  const enemy = {
    kind,
    x: x ?? range(rng, 40, CFG.width - 40),
    y: y ?? -30,
    vx: 0,
    vy: base.speed * (1 + wave * 0.03),
    hp: base.hp * hpScale,
    maxHp: base.hp * hpScale,
    radius: base.radius,
    color: base.color,
    t: 0,
    phase: rng() * Math.PI * 2,
    fireTimer: range(rng, 1, 2.5),
    // Diver state: 0 = descending, 1 = locked on, 2 = diving.
    diveState: 0,
    diveTimer: 0,
    // Weaver sine amplitude.
    amp: range(rng, 40, 90),
    baseX: 0,
    // Boss state.
    bossDir: 1,
    bossPattern: 0,
    entered: false,
  };
  enemy.baseX = enemy.x;
  return enemy;
}

// Pick the next kind for a wave: early waves are drifters and weavers,
// divers join at wave 2, splitters at wave 3, and the mix skews harder
// as the wave number climbs.
export function pickWaveKind(rng, wave) {
  const pool = ['drifter', 'drifter', 'weaver', 'weaver'];
  if (wave >= 2) pool.push('diver', 'diver');
  if (wave >= 3) pool.push('splitter');
  if (wave >= 4) pool.push('weaver', 'diver');
  if (wave >= 6) pool.push('splitter', 'diver');
  return pool[Math.floor(rng() * pool.length)];
}

// Advance one enemy one frame. Returns 'offscreen' when it left the play
// field (a leaked enemy costs the player nothing but ends the wave's count).
export function updateEnemy(e, dt, player, rng) {
  e.t += dt;
  switch (e.kind) {
    case 'drifter': {
      e.y += e.vy * dt;
      e.x += Math.sin(e.t * 1.2 + e.phase) * 12 * dt;
      break;
    }
    case 'weaver': {
      e.y += e.vy * dt;
      e.x = e.baseX + Math.sin(e.t * 2.4 + e.phase) * e.amp;
      break;
    }
    case 'diver': {
      if (e.diveState === 0) {
        e.y += e.vy * dt;
        if (e.y > 140) { e.diveState = 1; e.diveTimer = 0.7; }
      } else if (e.diveState === 1) {
        e.diveTimer -= dt;
        e.x += Math.sin(e.t * 6) * 8 * dt;
        if (e.diveTimer <= 0) {
          e.diveState = 2;
          const dx = player.x - e.x;
          const dy = player.y - e.y;
          const len = Math.hypot(dx, dy) || 1;
          e.vx = (dx / len) * 330;
          e.vy = (dy / len) * 330;
        }
      } else {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
      }
      break;
    }
    case 'splitter':
    case 'splitterMini': {
      e.y += e.vy * dt;
      e.x += Math.sin(e.t * 1.8 + e.phase) * 22 * dt;
      break;
    }
    case 'boss': {
      // The boss slides in from the top, then strafes and fires fans.
      if (!e.entered) {
        e.y += 60 * dt;
        if (e.y >= 130) e.entered = true;
      } else {
        e.x += e.bossDir * 110 * dt;
        if (e.x < 90) { e.x = 90; e.bossDir = 1; }
        if (e.x > CFG.width - 90) { e.x = CFG.width - 90; e.bossDir = -1; }
        e.y = 130 + Math.sin(e.t * 0.8) * 18;
        e.bossPattern += dt;
      }
      break;
    }
    default:
      e.y += e.vy * dt;
  }
  if (e.y > CFG.height + 80 || e.x < -90 || e.x > CFG.width + 90) return 'offscreen';
  return 'alive';
}

// Enemy shooting: weavers pepper single aimed shots, the boss fans three.
// Returns an array of new enemy-bullet descriptors (or empty).
export function enemyFire(e, dt, player) {
  const out = [];
  e.fireTimer -= dt;
  if (e.fireTimer > 0) return out;
  const base = ENEMY_KINDS[e.kind];
  if (e.kind === 'weaver') {
    e.fireTimer = 1 / base.fireRate + 1.2;
    const dx = player.x - e.x;
    const dy = player.y - e.y;
    const len = Math.hypot(dx, dy) || 1;
    out.push({ x: e.x, y: e.y + e.radius, vx: (dx / len) * CFG.enemyBulletSpeed, vy: (dy / len) * CFG.enemyBulletSpeed, radius: 5 });
  } else if (e.kind === 'boss' && e.entered) {
    e.fireTimer = 1 / base.fireRate;
    const spread = [-0.35, 0, 0.35];
    const angles = e.bossPattern > 6 ? spread : [0];
    if (e.bossPattern > 6) e.bossPattern = 0;
    for (const a of angles) {
      out.push({
        x: e.x, y: e.y + e.radius,
        vx: Math.sin(a) * CFG.enemyBulletSpeed,
        vy: Math.cos(a) * CFG.enemyBulletSpeed,
        radius: 6,
      });
    }
  }
  return out;
}
