// Entities: lumen shards (spawned in chains), void mines, ember comets,
// the Void Maw boss, and the particle sparks every impact leaves behind.
// Each entity is plain data plus an update step; the wave director owns
// when they appear, the renderer owns how they look.
import { CONFIG } from './config.js';
import { rangeRng } from './rng.js';

export function makeShard(x, y, chainId, chainStep) {
  return {
    kind: 'shard', x, y, chainId, chainStep,
    r: 9, bob: Math.random() * Math.PI * 2, taken: false,
  };
}

export function spawnShardChain(rng, chainId, count) {
  // A chain is an arc of shards across open space: follow the arc, bank the bonus.
  const cx = rangeRng(rng, 140, CONFIG.width - 140);
  const cy = rangeRng(rng, 140, CONFIG.height - 140);
  const angle = rng() * Math.PI * 2;
  const radius = rangeRng(rng, 70, 150);
  const shards = [];
  for (let i = 0; i < count; i++) {
    const a = angle + (i / count) * Math.PI * 0.9;
    shards.push(makeShard(
      cx + Math.cos(a) * radius,
      cy + Math.sin(a) * radius * 0.6,
      chainId, i,
    ));
  }
  return shards;
}

export function makeMine(rng, wave) {
  const edge = Math.floor(rng() * 4);
  let x, y;
  if (edge === 0) { x = rangeRng(rng, 40, CONFIG.width - 40); y = -20; }
  else if (edge === 1) { x = rangeRng(rng, 40, CONFIG.width - 40); y = CONFIG.height + 20; }
  else if (edge === 2) { x = -20; y = rangeRng(rng, 40, CONFIG.height - 40); }
  else { x = CONFIG.width + 20; y = rangeRng(rng, 40, CONFIG.height - 40); }
  const tx = rangeRng(rng, 80, CONFIG.width - 80);
  const ty = rangeRng(rng, 80, CONFIG.height - 80);
  const speed = CONFIG.mineBaseSpeed + wave * CONFIG.mineSpeedPerWave;
  const dx = tx - x;
  const dy = ty - y;
  const len = Math.hypot(dx, dy) || 1;
  return {
    kind: 'mine', x, y,
    vx: (dx / len) * speed, vy: (dy / len) * speed,
    r: 15, pulse: rng() * Math.PI * 2,
    driftAngle: rng() * Math.PI * 2, driftSpeed: rangeRng(rng, 0.4, 1.1),
    grazed: false,
  };
}

export function updateMine(mine, dt) {
  mine.pulse += dt * 3;
  mine.driftAngle += mine.driftSpeed * dt;
  mine.x += mine.vx * dt + Math.cos(mine.driftAngle) * 14 * dt;
  mine.y += mine.vy * dt + Math.sin(mine.driftAngle) * 14 * dt;
  // Mines bounce softly off the walls and keep patrolling.
  if (mine.x < 16 || mine.x > CONFIG.width - 16) mine.vx *= -1;
  if (mine.y < 16 || mine.y > CONFIG.height - 16) mine.vy *= -1;
  mine.x = Math.max(14, Math.min(CONFIG.width - 14, mine.x));
  mine.y = Math.max(14, Math.min(CONFIG.height - 14, mine.y));
}

export function makeComet(rng, wave) {
  // A comet streaks across the playfield on a telegraphed line: the warning
  // line shows first, the comet follows it, outrunning it pays cometValue.
  const fromLeft = rng() < 0.5;
  const y = rangeRng(rng, 70, CONFIG.height - 70);
  const speed = CONFIG.cometSpeed + wave * 18;
  return {
    kind: 'comet',
    x: fromLeft ? -40 : CONFIG.width + 40, y,
    vx: (fromLeft ? 1 : -1) * speed, vy: rangeRng(rng, -60, 60),
    r: 12, warn: 0.7, age: 0, scored: false,
    trail: [],
  };
}

export function updateComet(comet, dt) {
  comet.age += dt;
  if (comet.age < comet.warn) return; // still telegraphing: hold position
  comet.trail.push({ x: comet.x, y: comet.y });
  if (comet.trail.length > 14) comet.trail.shift();
  comet.x += comet.vx * dt;
  comet.y += comet.vy * dt;
}

export function makeBoss() {
  // The Void Maw: a huge drifting mouth that swallows the field's light.
  // It sweeps side to side and spits mines; breaking it pays bossValue.
  return {
    kind: 'boss',
    x: CONFIG.width / 2, y: 150,
    vx: 70, r: 58,
    hp: 12, maxHp: 12,
    spitTimer: 1.4, sweepDir: 1,
    mouth: 0, // 0 shut .. 1 wide open
  };
}

export function updateBoss(boss, dt, onSpit) {
  boss.x += boss.vx * dt * boss.sweepDir;
  if (boss.x < 120 || boss.x > CONFIG.width - 120) boss.sweepDir *= -1;
  boss.mouth = 0.55 + 0.45 * Math.sin(boss.spitTimer * 2.4);
  boss.spitTimer -= dt;
  if (boss.spitTimer <= 0) {
    boss.spitTimer = 1.4;
    onSpit(boss.x, boss.y + boss.r * 0.6);
  }
}

export function makeParticle(x, y, color, speed, life) {
  const a = Math.random() * Math.PI * 2;
  return {
    x, y, color,
    vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
    life, maxLife: life, r: 2 + Math.random() * 2.5,
  };
}

export function burst(particles, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    particles.push(makeParticle(x, y, color, speed * (0.4 + Math.random() * 0.8), 0.4 + Math.random() * 0.5));
  }
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
  }
}
