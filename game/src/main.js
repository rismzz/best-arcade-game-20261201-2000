// STARFORGE — entry point. Owns the animation loop, the phase machine
// (title -> play -> upgrade -> game over) and the ?shot= staged scenes.
// Game rules live in world.js; drawing lives in render.js.

import { CFG } from './config.js';
import { Input } from './input.js';
import { AudioEngine } from './audio.js';
import { createWorld, startRun, updateWorld, nextWave, buyUpgrade, debugSnapshot, PHASES, UPGRADE_DEFS } from './world.js';
import { render } from './render.js';
import { buildScene } from './scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sr = document.getElementById('sr');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = parseInt(params.get('seed') || '7', 10) || 7;

const input = new Input(canvas);
const audio = new AudioEngine();

let world;
let staged = false;

if (shot) {
  // Staged screenshot scene: build it, draw one frame, signal readiness.
  world = buildScene(shot, params);
  staged = true;
} else {
  world = createWorld(seed);
}

// Expose live state for playtesting and debugging (read-only snapshot).
window.__game = {
  snapshot: () => debugSnapshot(world),
  world,
};

// Keep the screen-reader line in step with the game state.
function announce() {
  if (!sr) return;
  sr.textContent = `STARFORGE — ${world.phase}, score ${world.score}, wave ${world.wave}, lives ${world.lives}`;
}

let last = performance.now();
let announcedAt = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (!staged) {
    handlePhaseKeys();
    updateWorld(world, input, audio, dt);
    if (now - announcedAt > 2000) {
      announcedAt = now;
      announce();
    }
  } else {
    // Staged scenes still animate their starfield/particles a touch so the
    // render is alive, but the staged state itself does not advance.
    world.time += dt;
    world.particles.update(dt);
  }

  render(ctx, world);

  if (staged && !window.__shotReady) {
    window.__shotReady = true;
  }
  input.endFrame();
  requestAnimationFrame(frame);
}

function handlePhaseKeys() {
  if (input.consume('Enter')) {
    audio.ensure();
    if (world.phase === PHASES.TITLE) startRun(world);
    else if (world.phase === PHASES.UPGRADE) nextWave(world);
  }
  if (input.consume('r', 'R')) {
    if (world.phase === PHASES.GAMEOVER) {
      audio.ensure();
      startRun(world);
    }
  }
  if (input.consume('m', 'M')) audio.toggleMute();
  if (world.phase === PHASES.UPGRADE) {
    UPGRADE_DEFS.forEach((def, i) => {
      if (input.consume(String(i + 1))) buyUpgrade(world, def.id, audio);
    });
  }
  // Any first gesture unlocks audio (autoplay policy).
  if (input.firing || input.down('Enter', ' ')) audio.ensure();
}

requestAnimationFrame(frame);
