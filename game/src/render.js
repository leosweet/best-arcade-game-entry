// Rendering: one canvas, drawn fresh every frame. The HUD is drawn on the
// canvas itself so screenshots always show it: score across the top, hull
// pips (lives) top-left, wave top-right, dash and SURGE meters under the score.
import { CONFIG, COLORS } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stars = [];
    for (let i = 0; i < 130; i++) {
      this.stars.push({
        x: Math.random() * CONFIG.width,
        y: Math.random() * CONFIG.height,
        r: Math.random() * 1.6 + 0.4,
        tw: Math.random() * Math.PI * 2,
      });
    }
  }

  drawBackground(time) {
    const { ctx } = this;
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    // Drifting nebula blobs, drawn cheaply as radial gradients.
    this.nebula(220, 150, 260, 'rgba(80, 60, 180, 0.20)');
    this.nebula(760, 430, 300, 'rgba(20, 120, 160, 0.16)');
    this.nebula(520, 90, 200, 'rgba(180, 60, 120, 0.10)');
    // Twinkling starfield.
    for (const s of this.stars) {
      const a = 0.35 + 0.4 * Math.abs(Math.sin(time * 0.7 + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#cfe4ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Faint playfield grid.
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 60; x < CONFIG.width; x += 60) { ctx.moveTo(x, 0); ctx.lineTo(x, CONFIG.height); }
    for (let y = 60; y < CONFIG.height; y += 60) { ctx.moveTo(0, y); ctx.lineTo(CONFIG.width, y); }
    ctx.stroke();
  }

  nebula(x, y, r, color) {
    const { ctx } = this;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  drawShip(player, time) {
    const { ctx } = this;
    const blink = player.invuln > 0 && Math.floor(time * 14) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);
    // Engine flame, longer while thrusting.
    const flame = 10 + (player.thrusting ? 14 + Math.sin(time * 30) * 5 : 4);
    ctx.fillStyle = 'rgba(255, 170, 60, 0.85)';
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-12 - flame, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
    // Hull: a swept solar skiff.
    ctx.fillStyle = COLORS.ship;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-10, -11);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-10, 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLORS.shipCore;
    ctx.beginPath();
    ctx.arc(4, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
    // Dash cooldown ring while recharging.
    if (player.dashCooldown > 0) {
      ctx.strokeStyle = 'rgba(127, 231, 255, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(player.x, player.y, 22, -Math.PI / 2, -Math.PI / 2 + (1 - player.dashCooldown / 1.6) * Math.PI * 2);
      ctx.stroke();
    }
  }

  drawShards(shards, time) {
    const { ctx } = this;
    for (const s of shards) {
      const bob = Math.sin(time * 3 + s.bob) * 3;
      ctx.save();
      ctx.translate(s.x, s.y + bob);
      ctx.rotate(time * 1.2 + s.bob);
      ctx.fillStyle = COLORS.shardRing;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.shard;
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(6, 0);
      ctx.lineTo(0, 9);
      ctx.lineTo(-6, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff6cf';
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawMines(mines, time) {
    const { ctx } = this;
    for (const m of mines) {
      const pulse = 1 + 0.12 * Math.sin(m.pulse);
      ctx.save();
      ctx.translate(m.x, m.y);
      // Danger halo: the eye should find the nearest threat first.
      ctx.fillStyle = 'rgba(255, 77, 109, 0.14)';
      ctx.beginPath();
      ctx.arc(0, 0, m.r * 2.1 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(time * 0.8);
      ctx.fillStyle = COLORS.mine;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rr = i % 2 === 0 ? m.r * pulse : m.r * 0.62 * pulse;
        ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = COLORS.mineCore;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawComets(comets) {
    const { ctx } = this;
    for (const c of comets) {
      if (c.age < c.warn) {
        // Telegraph: a dashed warning line where the comet will streak.
        ctx.save();
        ctx.setLineDash([10, 8]);
        ctx.strokeStyle = 'rgba(255, 159, 67, 0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(c.x + c.vx * 1.6, c.y + c.vy * 1.6);
        ctx.stroke();
        ctx.restore();
        continue;
      }
      ctx.strokeStyle = 'rgba(255, 159, 67, 0.5)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      for (const t of c.trail) ctx.lineTo(t.x, t.y);
      ctx.stroke();
      ctx.fillStyle = COLORS.comet;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe1b0';
      ctx.beginPath();
      ctx.arc(c.x, c.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawBoss(boss, time) {
    if (!boss) return;
    const { ctx } = this;
    ctx.save();
    ctx.translate(boss.x, boss.y);
    ctx.fillStyle = 'rgba(179, 136, 255, 0.16)';
    ctx.beginPath();
    ctx.arc(0, 0, boss.r * 1.9, 0, Math.PI * 2);
    ctx.fill();
    // Body: a ringed maw, mouth opening with boss.mouth.
    ctx.fillStyle = COLORS.boss;
    ctx.beginPath();
    ctx.arc(0, 0, boss.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0a0618';
    ctx.beginPath();
    ctx.ellipse(0, 8, boss.r * 0.55, boss.r * 0.42 * boss.mouth + 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.bossCore;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(i * 14, -boss.r * 0.45 + Math.sin(time * 2 + i) * 2, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Health bar and name below the maw, clear of the top HUD.
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(-52, boss.r + 10, 104, 9);
    ctx.fillStyle = COLORS.boss;
    ctx.fillRect(-51, boss.r + 11, 102 * (boss.hp / boss.maxHp), 7);
    ctx.restore();
    this.text('VOID MAW', boss.x, boss.y + boss.r + 32, 13, COLORS.bossCore, 'center');
  }

  drawParticles(particles) {
    const { ctx } = this;
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  text(str, x, y, size, color, align = 'left', font = 'bold') {
    const { ctx } = this;
    ctx.font = `${font} ${size}px "Segoe UI", Verdana, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  drawHud(state) {
    const { ctx } = this;
    // Top bar: score dead centre, hull pips top-left, wave top-right.
    ctx.fillStyle = 'rgba(4, 6, 16, 0.55)';
    ctx.fillRect(0, 0, CONFIG.width, 52);
    this.text('SCORE', CONFIG.width / 2, 14, 11, COLORS.dim, 'center');
    this.text(String(state.score).padStart(6, '0'), CONFIG.width / 2, 34, 24, COLORS.text, 'center');
    // Lives: hull pips in the top-left corner.
    this.text('HULL', 18, 14, 11, COLORS.dim);
    for (let i = 0; i < Math.max(state.lives, 0); i++) {
      ctx.fillStyle = COLORS.ship;
      ctx.beginPath();
      const px = 26 + i * 24;
      ctx.moveTo(px + 8, 30);
      ctx.lineTo(px - 6, 24);
      ctx.lineTo(px - 3, 30);
      ctx.lineTo(px - 6, 36);
      ctx.closePath();
      ctx.fill();
    }
    if (state.lives <= 0) this.text('—', 26, 30, 16, COLORS.danger);
    // Wave top-right, plus the boss warning on boss waves.
    this.text(`WAVE ${state.wave || '–'}`, CONFIG.width - 18, 16, 15, COLORS.text, 'right');
    this.text(state.boss ? 'BOSS — VOID MAW' : `CHAIN ${state.chainTaken}/${CONFIG.shardChainLength}`, CONFIG.width - 18, 36, 11, state.boss ? COLORS.boss : COLORS.dim, 'right');
    // Combo + SURGE meter under the score.
    if (state.combo > 1) {
      this.text(`COMBO x${state.combo}`, CONFIG.width / 2, 62, 13, COLORS.shard, 'center');
    }
    if (state.surge > 0) {
      ctx.fillStyle = 'rgba(125, 255, 176, 0.25)';
      ctx.fillRect(CONFIG.width / 2 - 90, 72, 180, 7);
      ctx.fillStyle = COLORS.surge;
      ctx.fillRect(CONFIG.width / 2 - 90, 72, 180 * (state.surge / CONFIG.surgeTime), 7);
      this.text('SURGE x2', CONFIG.width / 2, 88, 12, COLORS.surge, 'center');
    }
    // Dash readiness, bottom-left.
    const ready = state.player.dashCooldown <= 0;
    this.text(ready ? 'DASH READY  [SPACE]' : 'DASH …', 18, CONFIG.height - 16, 12, ready ? COLORS.ship : COLORS.dim);
    if (state.muted) this.text('MUTED', CONFIG.width - 18, CONFIG.height - 16, 12, COLORS.dim, 'right');
  }

  drawTitle(state, time) {
    this.dimScreen();
    this.text('LUMEN DRIFT', CONFIG.width / 2, 168, 64, COLORS.shard, 'center');
    this.text('a solar-skiff arcade run — collect the light, dodge the dark', CONFIG.width / 2, 214, 16, COLORS.dim, 'center');
    const bob = Math.sin(time * 2) * 4;
    this.text('WASD / ARROWS — steer      SPACE / CLICK — dash', CONFIG.width / 2, 286, 16, COLORS.text, 'center');
    this.text('Chain 6 shards for SURGE x2  •  Graze a mine for +15  •  Every 5th wave: the VOID MAW', CONFIG.width / 2, 316, 14, COLORS.dim, 'center');
    this.text('PRESS ENTER TO LAUNCH', CONFIG.width / 2, 384 + bob, 20, COLORS.ship, 'center');
    if (state.best > 0) this.text(`BEST  ${state.best}`, CONFIG.width / 2, 430, 15, COLORS.shard, 'center');
    this.text('3 hulls. No checkpoints. The drift never stops.', CONFIG.width / 2, 480, 13, COLORS.dim, 'center');
  }

  drawPaused() {
    this.dimScreen();
    this.text('PAUSED', CONFIG.width / 2, 280, 44, COLORS.text, 'center');
    this.text('press P to resume', CONFIG.width / 2, 330, 16, COLORS.dim, 'center');
  }

  drawWaveBanner(text, sub) {
    this.text(text, CONFIG.width / 2, 240, 40, COLORS.text, 'center');
    if (sub) this.text(sub, CONFIG.width / 2, 282, 16, COLORS.dim, 'center');
  }

  drawGameOver(state) {
    this.dimScreen();
    this.text('GAME OVER', CONFIG.width / 2, 176, 56, COLORS.danger, 'center');
    this.text('the drift claims another skiff', CONFIG.width / 2, 220, 15, COLORS.dim, 'center');
    this.text('FINAL SCORE', CONFIG.width / 2, 292, 13, COLORS.dim, 'center');
    this.text(String(state.score).padStart(6, '0'), CONFIG.width / 2, 336, 52, COLORS.shard, 'center');
    this.text(`WAVE ${state.wave}  •  SHARDS ${state.shardsCollected}  •  GRAZES ${state.grazes}`, CONFIG.width / 2, 396, 15, COLORS.text, 'center');
    if (state.score >= state.best && state.score > 0) {
      this.text('NEW BEST!', CONFIG.width / 2, 432, 18, COLORS.surge, 'center');
    } else if (state.best > 0) {
      this.text(`BEST  ${state.best}`, CONFIG.width / 2, 432, 15, COLORS.dim, 'center');
    }
    this.text('press R or ENTER to fly again', CONFIG.width / 2, 488, 16, COLORS.ship, 'center');
  }

  dimScreen() {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(3, 4, 12, 0.72)';
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  }
}
