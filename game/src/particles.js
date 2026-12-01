// Particles, floating score text and screen shake. Purely cosmetic, but
// it is where the game's feel lives: every kill bursts, every hit shakes.

export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.floaters = [];
    this.shake = 0;
  }

  burst(x, y, color, count, speed = 180) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.7);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0.5 + Math.random() * 0.4,
        maxLife: 0.9,
        size: 2 + Math.random() * 3,
        color,
      });
    }
  }

  trail(x, y, color) {
    this.particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 20,
      vy: 60 + Math.random() * 40,
      life: 0.35,
      maxLife: 0.35,
      size: 2.5,
      color,
    });
  }

  floater(x, y, text, color = '#eaf6ff') {
    this.floaters.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
  }

  addShake(amount) {
    this.shake = Math.min(12, this.shake + amount);
  }

  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 26);
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) {
      f.y -= 42 * dt;
      f.life -= dt;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }

  // Offset applied to the whole scene while the shake decays.
  // Random each frame so the shake reads as vibration, not drift.
  offset() {
    if (this.shake <= 0.1) return { x: 0, y: 0 };
    const s = this.shake;
    return {
      x: (Math.random() * 2 - 1) * s,
      y: (Math.random() * 2 - 1) * s,
    };
  }

  draw(ctx) {
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px monospace';
    for (const f of this.floaters) {
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }
}
