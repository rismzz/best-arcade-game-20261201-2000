// Rendering: every sprite is drawn procedurally on the canvas — neon
// geometry, glow via shadowBlur, no image assets. The HUD is drawn here
// too, so a screenshot always shows SCORE, LIVES, WAVE and the HEAT bar.

import { CFG, PALETTE } from './config.js';
import { PHASES, UPGRADE_DEFS, upgradeCost } from './world.js';

function glow(ctx, color, blur) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function drawShip(ctx, x, y, angle, scale, color, core) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  glow(ctx, color, 14);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(13, 12);
  ctx.lineTo(6, 8);
  ctx.lineTo(0, 13);
  ctx.lineTo(-6, 8);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(5, 6);
  ctx.lineTo(-5, 6);
  ctx.closePath();
  ctx.fill();
  // Engine flame.
  ctx.fillStyle = '#ff9f1c';
  const flame = 8 + Math.sin(Date.now() / 60) * 3;
  ctx.beginPath();
  ctx.moveTo(-4, 13);
  ctx.lineTo(0, 13 + flame);
  ctx.lineTo(4, 13);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawEnemy(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  glow(ctx, e.color, 16);
  ctx.fillStyle = e.color;
  ctx.strokeStyle = e.color;
  ctx.lineWidth = 2;
  switch (e.kind) {
    case 'drifter': {
      ctx.rotate(Math.sin(e.t * 0.8) * 0.2);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const r = i % 2 === 0 ? e.radius : e.radius * 0.55;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'weaver': {
      ctx.rotate(e.t * 1.5);
      ctx.beginPath();
      ctx.moveTo(0, -e.radius);
      ctx.lineTo(e.radius * 0.9, e.radius * 0.7);
      ctx.lineTo(-e.radius * 0.9, e.radius * 0.7);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'diver': {
      const ang = e.diveState === 2 ? Math.atan2(e.vy, e.vx) + Math.PI / 2 : 0;
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, -e.radius - 6);
      ctx.lineTo(e.radius, e.radius);
      ctx.lineTo(0, e.radius * 0.5);
      ctx.lineTo(-e.radius, e.radius);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'splitter':
    case 'splitterMini': {
      ctx.rotate(e.t * 0.9);
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'boss': {
      drawBoss(ctx, e);
      break;
    }
    default:
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      ctx.fill();
  }
  ctx.restore();
  // HP bar for tough enemies.
  if (e.maxHp > 2 && e.kind !== 'boss') {
    const w = e.radius * 2;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 12, w, 4);
    ctx.fillStyle = e.color;
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 12, w * (e.hp / e.maxHp), 4);
  }
}

function drawBoss(ctx, e) {
  ctx.fillStyle = e.color;
  ctx.beginPath();
  ctx.moveTo(0, -e.radius);
  ctx.lineTo(e.radius * 0.9, -e.radius * 0.2);
  ctx.lineTo(e.radius * 0.6, e.radius * 0.8);
  ctx.lineTo(0, e.radius * 0.45);
  ctx.lineTo(-e.radius * 0.6, e.radius * 0.8);
  ctx.lineTo(-e.radius * 0.9, -e.radius * 0.2);
  ctx.closePath();
  ctx.fill();
  // Glowing core eye.
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, -e.radius * 0.15, 11 + Math.sin(e.t * 4) * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff2e63';
  ctx.beginPath();
  ctx.arc(0, -e.radius * 0.15, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
}

function drawPickup(ctx, pk) {
  const colors = { spread: PALETTE.spread, shield: PALETTE.shield, rapid: PALETTE.rapid };
  const color = colors[pk.kind] || PALETTE.scrap;
  const bob = Math.sin(pk.t * 5) * 3;
  ctx.save();
  ctx.translate(pk.x, pk.y + bob);
  glow(ctx, color, 12);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#04060f';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pk.kind === 'spread' ? 'S' : pk.kind === 'shield' ? 'A' : 'R', 0, 1);
  ctx.restore();
}

export function drawBackground(ctx, world) {
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, CFG.width, CFG.height);
  // Faint perspective grid drifting downward.
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  const drift = (world.time * 24) % 48;
  for (let x = 0; x <= CFG.width; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CFG.height);
    ctx.stroke();
  }
  for (let y = -48 + drift; y <= CFG.height; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CFG.width, y);
    ctx.stroke();
  }
  // Stars.
  for (const s of world.stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfe8ff';
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

// ---- HUD: SCORE top-center, LIVES top-left, WAVE top-right, HEAT bar. ----
export function drawHUD(ctx, world) {
  const p = world.player;
  ctx.textBaseline = 'alphabetic';
  // Score, top center.
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px monospace';
  glow(ctx, '#ffffff', 8);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`SCORE ${String(world.score).padStart(6, '0')}`, CFG.width / 2, 38);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 14px monospace';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(`SCRAP ${world.scrap}   COMBO x${world.combo.toFixed(2)}`, CFG.width / 2, 60);

  // Lives, top left.
  ctx.textAlign = 'left';
  ctx.font = 'bold 16px monospace';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('LIVES', 18, 30);
  for (let i = 0; i < Math.max(0, world.lives); i++) {
    drawShip(ctx, 34 + i * 28, 52, 0, 0.55, PALETTE.player, PALETTE.playerCore);
  }
  if (p.shield > 0) {
    ctx.fillStyle = PALETTE.shield;
    ctx.fillText(`SHIELD x${p.shield}`, 18, 82);
  }

  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.font = 'bold 20px monospace';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`WAVE ${world.wave}`, CFG.width - 18, 32);
  ctx.font = 'bold 14px monospace';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(`KILLS ${world.kills}`, CFG.width - 18, 54);

  // Heat bar, bottom center.
  const bw = 260;
  const bx = (CFG.width - bw) / 2;
  const by = CFG.height - 26;
  const heatFrac = p.heat / CFG.heatOverheatAt;
  const heatColor = p.overheated ? PALETTE.heatHot : heatFrac > 0.66 ? PALETTE.heatHot : heatFrac > 0.4 ? PALETTE.heatWarm : PALETTE.heatCool;
  ctx.textAlign = 'center';
  ctx.font = 'bold 13px monospace';
  ctx.fillStyle = p.overheated ? PALETTE.heatHot : PALETTE.dim;
  ctx.fillText(p.overheated ? 'OVERHEATED — VENTING…' : 'HEAT', CFG.width / 2, by - 8);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(bx, by, bw, 10);
  ctx.fillStyle = heatColor;
  ctx.fillRect(bx, by, bw * heatFrac, 10);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.strokeRect(bx, by, bw, 10);

  // Active power-up timers.
  let py = 96;
  ctx.textAlign = 'left';
  ctx.font = 'bold 14px monospace';
  if (world.powerups.spread > 0) {
    ctx.fillStyle = PALETTE.spread;
    ctx.fillText(`SPREAD ${Math.ceil(world.powerups.spread)}s`, 18, py);
    py += 20;
  }
  if (world.powerups.rapid > 0) {
    ctx.fillStyle = PALETTE.rapid;
    ctx.fillText(`RAPID ${Math.ceil(world.powerups.rapid)}s`, 18, py);
  }

  // Boss health bar.
  if (world.boss) {
    const bw2 = 420;
    const bx2 = (CFG.width - bw2) / 2;
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px monospace';
    ctx.fillStyle = PALETTE.enemyBoss;
    ctx.fillText('VOID HERALD', CFG.width / 2, 92);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(bx2, 100, bw2, 10);
    ctx.fillStyle = PALETTE.enemyBoss;
    ctx.fillRect(bx2, 100, bw2 * Math.max(0, world.boss.hp / world.boss.maxHp), 10);
  }

  // Wave banner.
  if (world.bannerTimer > 0) {
    const a = Math.min(1, world.bannerTimer);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px monospace';
    glow(ctx, PALETTE.player, 18);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(world.banner, CFG.width / 2, CFG.height / 2 - 40);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
}

function drawWorldObjects(ctx, world) {
  for (const pk of world.pickups) drawPickup(ctx, pk);
  for (const e of world.enemies) drawEnemy(ctx, e);
  for (const b of world.bullets.enemy) {
    glow(ctx, PALETTE.enemyBullet, 10);
    ctx.fillStyle = PALETTE.enemyBullet;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  for (const b of world.bullets.player) {
    glow(ctx, b.hot ? PALETTE.bulletHot : PALETTE.bullet, 8);
    ctx.fillStyle = b.hot ? PALETTE.bulletHot : PALETTE.bullet;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  const p = world.player;
  if (world.phase === PHASES.PLAY || world.phase === PHASES.UPGRADE) {
    const blink = p.invuln > 0 && Math.floor(world.time * 12) % 2 === 0;
    if (!blink) drawShip(ctx, p.x, p.y, 0, 1, PALETTE.player, PALETTE.playerCore);
    if (p.shield > 0) {
      ctx.strokeStyle = PALETTE.shield;
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  world.particles.draw(ctx);
}

// ---- Screens ----

export function drawTitle(ctx, world) {
  drawBackground(ctx, world);
  ctx.textAlign = 'center';
  glow(ctx, PALETTE.player, 26);
  ctx.font = 'bold 92px monospace';
  ctx.fillStyle = PALETTE.player;
  ctx.fillText('STARFORGE', CFG.width / 2, 250);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 22px monospace';
  ctx.fillStyle = PALETTE.bullet;
  ctx.fillText('NEON ARCADE SHOOTER', CFG.width / 2, 292);
  ctx.font = '16px monospace';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('Forge your ship. Burn the void. Mind the heat.', CFG.width / 2, 340);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '15px monospace';
  ctx.fillText('WASD / ARROWS move   •   MOUSE steers   •   SPACE / CLICK fires', CFG.width / 2, 400);
  ctx.fillText('Firing builds HEAT — overheat locks your cannon until it vents.', CFG.width / 2, 426);
  ctx.fillText('Chain kills for COMBO   •   Collect SCRAP   •   Forge upgrades between waves', CFG.width / 2, 452);
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 24px monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PRESS ENTER TO LAUNCH', CFG.width / 2, 540);
  ctx.globalAlpha = 1;
  ctx.font = '13px monospace';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('M mute   •   best played with sound on', CFG.width / 2, 620);
  // Decorative ships flanking the title.
  drawShip(ctx, CFG.width / 2 - 330, 250, 0.35, 1.1, PALETTE.enemyWeaver, '#ffffff');
  drawShip(ctx, CFG.width / 2 + 330, 250, -0.35, 1.1, PALETTE.enemyDiver, '#ffffff');
}

export function drawUpgradeScreen(ctx, world) {
  drawBackground(ctx, world);
  drawWorldObjects(ctx, world);
  ctx.fillStyle = 'rgba(2,3,10,0.72)';
  ctx.fillRect(0, 0, CFG.width, CFG.height);
  ctx.textAlign = 'center';
  ctx.font = 'bold 40px monospace';
  glow(ctx, PALETTE.scrap, 14);
  ctx.fillStyle = PALETTE.scrap;
  ctx.fillText('WAVE CLEAR — FORGE UPGRADES', CFG.width / 2, 150);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 20px monospace';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`SCRAP: ${world.scrap}`, CFG.width / 2, 192);
  const cardW = 260;
  const gap = 24;
  const totalW = cardW * 3 + gap * 2;
  const x0 = (CFG.width - totalW) / 2;
  UPGRADE_DEFS.forEach((def, i) => {
    const level = world.upgrades[def.id];
    const cost = upgradeCost(def, level);
    const maxed = level >= def.max;
    const afford = world.scrap >= cost;
    const x = x0 + i * (cardW + gap);
    const y = 240;
    ctx.fillStyle = maxed ? 'rgba(255,255,255,0.06)' : afford ? 'rgba(0,240,255,0.10)' : 'rgba(255,255,255,0.05)';
    ctx.strokeStyle = maxed ? PALETTE.dim : afford ? PALETTE.player : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    ctx.fillRect(x, y, cardW, 190);
    ctx.strokeRect(x, y, cardW, 190);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 17px monospace';
    ctx.fillText(def.name, x + cardW / 2, y + 36);
    ctx.font = '14px monospace';
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(def.desc, x + cardW / 2, y + 66);
    ctx.fillStyle = PALETTE.scrap;
    ctx.font = 'bold 16px monospace';
    ctx.fillText(maxed ? 'MAXED' : `LV ${level} → ${level + 1}   •   ${cost} SCRAP`, x + cardW / 2, y + 104);
    ctx.fillStyle = afford && !maxed ? PALETTE.player : PALETTE.dim;
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`PRESS ${i + 1}`, x + cardW / 2, y + 148);
  });
  ctx.font = 'bold 22px monospace';
  ctx.fillStyle = '#ffffff';
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillText('PRESS ENTER FOR THE NEXT WAVE', CFG.width / 2, 500);
  ctx.globalAlpha = 1;
  ctx.font = '14px monospace';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('Upgrades persist for the whole run. Scrap is earned from every kill.', CFG.width / 2, 536);
}

export function drawGameOver(ctx, world) {
  drawBackground(ctx, world);
  ctx.fillStyle = 'rgba(2,3,10,0.66)';
  ctx.fillRect(0, 0, CFG.width, CFG.height);
  ctx.textAlign = 'center';
  glow(ctx, PALETTE.enemyBoss, 22);
  ctx.font = 'bold 72px monospace';
  ctx.fillStyle = '#ff5c7a';
  ctx.fillText('GAME OVER', CFG.width / 2, 240);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 26px monospace';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`FINAL SCORE  ${String(world.finalScore).padStart(6, '0')}`, CFG.width / 2, 310);
  ctx.font = '18px monospace';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(`WAVE REACHED ${world.wave}   •   KILLS ${world.kills}   •   BEST COMBO x${world.bestCombo.toFixed(2)}`, CFG.width / 2, 352);
  ctx.fillText(`SCRAP BANKED ${world.scrap}`, CFG.width / 2, 382);
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 24px monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PRESS R TO RESTART', CFG.width / 2, 470);
  ctx.globalAlpha = 1;
  ctx.font = '14px monospace';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('The forge remembers. The void does not.', CFG.width / 2, 530);
}

export function render(ctx, world) {
  const off = world.particles.offset();
  ctx.save();
  ctx.translate(off.x, off.y);
  if (world.phase === PHASES.TITLE) {
    drawTitle(ctx, world);
  } else if (world.phase === PHASES.GAMEOVER) {
    drawGameOver(ctx, world);
  } else if (world.phase === PHASES.UPGRADE) {
    drawUpgradeScreen(ctx, world);
  } else {
    drawBackground(ctx, world);
    drawWorldObjects(ctx, world);
    drawHUD(ctx, world);
  }
  ctx.restore();
}
