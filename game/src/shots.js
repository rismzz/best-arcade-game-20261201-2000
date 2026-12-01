// Player shots, enemy shots and the HEAT system. Firing builds heat;
// at 100 the cannon overheats and locks until it vents below 35.
// A hot cannon still cools fast when the trigger is released — venting
// on purpose is a real skill, not a punishment.

import { CFG } from './config.js';

export function makeShotPools() {
  return { player: [], enemy: [] };
}

// Fire one volley from the player. Spread level adds side shots, rapid
// fire is handled by the cooldown in world.js. Returns heat added.
export function firePlayerShot(pools, player, spreadLevel, heat) {
  const cx = player.x;
  const cy = player.y - player.radius - 6;
  const angles = spreadLevel <= 1 ? [0] : spreadLevel === 2 ? [-0.09, 0, 0.09] : [-0.16, -0.08, 0, 0.08, 0.16];
  for (const a of angles) {
    pools.player.push({
      x: cx,
      y: cy,
      vx: Math.sin(a) * CFG.playerBulletSpeed,
      vy: -Math.cos(a) * CFG.playerBulletSpeed,
      radius: 4,
      damage: CFG.playerBulletDamage,
      hot: heat > 70,
    });
  }
  return CFG.heatPerShot;
}

export function updateShots(pools, dt) {
  for (const b of pools.player) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  pools.player = pools.player.filter((b) => b.y > -20 && b.x > -20 && b.x < CFG.width + 20);
  for (const b of pools.enemy) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  pools.enemy = pools.enemy.filter((b) => b.y < CFG.height + 20 && b.x > -20 && b.x < CFG.width + 20);
  return pools;
}

// Heat bookkeeping for one frame. Firing pauses passive cooling, so the
// cannon only vents while the trigger is released. Returns the new heat
// and lock state.
export function updateHeat(heat, overheated, firing, dt) {
  if (firing && !overheated) {
    // Firing pauses passive cooling; the cannon only cools while venting.
    return { heat, overheated };
  }
  const rate = CFG.heatCoolRate + (firing ? 0 : CFG.heatVentBonus);
  const next = Math.max(0, heat - rate * dt);
  const unlocked = overheated && next <= CFG.heatUnlockAt ? false : overheated;
  return { heat: next, overheated: unlocked };
}
