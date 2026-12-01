// Staged screenshot scenes, driven by ?shot=start|play|boss|end.
// Each scene builds its picture through the game's own rules (real
// enemies, real HUD, real state) with a fixed seed, so a screenshot is a
// deterministic render of the game itself — never a mock-up. The staged
// world does not advance in main.js; only its starfield and particles
// animate a touch so the frame is alive.

import { CFG } from './config.js';
import { createWorld, startRun, PHASES } from './world.js';
import { spawnEnemy } from './enemies.js';

function seedFromQuery(params) {
  const s = parseInt(params.get('seed') || '1', 10);
  return Number.isFinite(s) ? s : 1;
}

export function buildScene(shot, params) {
  const seed = seedFromQuery(params);
  const world = createWorld(seed);
  world.phase = PHASES.TITLE;

  if (shot === 'start') {
    // Title screen over a living starfield.
    world.time = 3.2;
    return world;
  }

  if (shot === 'play') {
    startRun(world);
    // A busy mid-wave-2 fight: enemies on screen, bullets flying, heat
    // part-used, combo alive, scrap already banked.
    world.wave = 2;
    world.score = 2450;
    world.scrap = 130;
    world.kills = 17;
    world.combo = 2.5;
    world.comboTimer = 2.0;
    world.player.heat = 58;
    world.player.x = CFG.width / 2 - 40;
    world.player.y = CFG.height - 110;
    const kinds = ['drifter', 'weaver', 'diver', 'splitter', 'weaver', 'drifter'];
    const spots = [
      [180, 150], [420, 110], [640, 190], [820, 130], [300, 240], [720, 260],
    ];
    kinds.forEach((kind, i) => {
      const e = spawnEnemy(world.rng, kind, 2, spots[i][0], spots[i][1]);
      e.t = 1.5 + i * 0.4;
      world.enemies.push(e);
    });
    world.bullets.player.push(
      { x: 440, y: 480, vx: 0, vy: -640, radius: 4, damage: 1, hot: false },
      { x: 480, y: 430, vx: 0, vy: -640, radius: 4, damage: 1, hot: false },
      { x: 500, y: 380, vx: -60, vy: -640, radius: 4, damage: 1, hot: false },
    );
    world.bullets.enemy.push({ x: 620, y: 300, vx: -40, vy: 210, radius: 5 });
    world.particles.burst(420, 130, '#ff4d6d', 14, 160);
    world.particles.floater(420, 110, '+250', '#ffe14d');
    world.banner = '';
    world.bannerTimer = 0;
    world.spawnQueue = 0;
    world.waveActive = true;
    return world;
  }

  if (shot === 'boss') {
    startRun(world);
    // Wave 5 mini-boss: the Void Herald strafing with its health bar,
    // escorts around it, player low on lives for drama.
    world.wave = 5;
    world.score = 12350;
    world.scrap = 340;
    world.kills = 46;
    world.lives = 1;
    world.combo = 3.25;
    world.comboTimer = 2.4;
    world.player.heat = 71;
    world.player.x = CFG.width / 2 + 120;
    world.player.y = CFG.height - 100;
    const boss = spawnEnemy(world.rng, 'boss', 5, CFG.width / 2, 175);
    boss.entered = true;
    boss.hp = 38;
    boss.t = 2.0;
    world.enemies.push(boss);
    world.boss = boss;
    const escort1 = spawnEnemy(world.rng, 'weaver', 5, 220, 200);
    const escort2 = spawnEnemy(world.rng, 'diver', 5, 760, 220);
    world.enemies.push(escort1, escort2);
    world.bullets.player.push(
      { x: 560, y: 420, vx: 0, vy: -640, radius: 4, damage: 1, hot: true },
      { x: 600, y: 380, vx: 30, vy: -640, radius: 4, damage: 1, hot: true },
    );
    world.bullets.enemy.push(
      { x: 430, y: 260, vx: -60, vy: 210, radius: 6 },
      { x: 480, y: 260, vx: 0, vy: 210, radius: 6 },
      { x: 530, y: 260, vx: 60, vy: 210, radius: 6 },
    );
    world.particles.burst(480, 130, '#ff2e63', 24, 220);
    world.banner = '';
    world.bannerTimer = 0;
    world.spawnQueue = 0;
    world.waveActive = true;
    return world;
  }

  if (shot === 'end') {
    startRun(world);
    // Game over after a real run: wave 4, a score worth showing.
    world.phase = PHASES.GAMEOVER;
    world.wave = 4;
    world.score = 8450;
    world.finalScore = 8450;
    world.kills = 38;
    world.bestCombo = 3.5;
    world.scrap = 210;
    world.lives = 0;
    world.time = 5;
    return world;
  }

  return world;
}
