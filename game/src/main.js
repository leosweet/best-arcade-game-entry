// LUMEN DRIFT core loop: state machine (title / playing / paused / gameover),
// steering + dash, shard chains + SURGE, mine/comet/boss collisions, graze
// scoring, and the wave flow. The ship fires nothing: the game is about
// threading light through danger, and every death names its cause.
import { CONFIG, WAVE } from './config.js';
import { makeRng } from './rng.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { Renderer } from './render.js';
import { WaveDirector } from './waves.js';
import { makeShard, updateMine, updateComet, updateBoss, burst, updateParticles } from './entities.js';
import { applyShotState } from './shots.js';

const canvas = document.getElementById('game');
const renderer = new Renderer(canvas);
const input = new Input(canvas);
const sound = new SoundBank();

const BEST_KEY = 'lumen-drift-best';

function loadBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // Private mode or blocked storage: the score still shows this run.
  }
}

export function newRunState(seed) {
  return {
    mode: 'title', // title | playing | paused | gameover
    score: 0,
    lives: CONFIG.startLives,
    wave: 0,
    combo: 0,
    chainTaken: 0,
    chainId: 0,
    surge: 0,
    shardsCollected: 0,
    grazes: 0,
    minesBroken: 0,
    best: loadBest(),
    muted: false,
    banner: null,
    bannerTime: 0,
    player: {
      x: CONFIG.width / 2, y: CONFIG.height - 120,
      vx: 0, vy: 0, angle: -Math.PI / 2,
      dashTime: 0, dashCooldown: 0, invuln: 0, thrusting: false,
    },
    shards: [],
    mines: [],
    comets: [],
    particles: [],
    boss: null,
    seed,
    deathCause: '',
  };
}

let state = newRunState(20261201);
let director = new WaveDirector(makeRng(state.seed));
let lastTime = performance.now();
let elapsed = 0;

function startGame() {
  state = newRunState((Math.random() * 1e9) | 0);
  director = new WaveDirector(makeRng(state.seed));
  state.mode = 'playing';
  director.startWave(1, state);
  state.banner = 'WAVE 1';
  state.bannerTime = 1.6;
  sound.ensure();
  sound.startMusic();
}

function endGame(cause) {
  state.mode = 'gameover';
  state.deathCause = cause;
  sound.stopMusic();
  sound.gameOver();
  if (state.score > state.best) {
    state.best = state.score;
    saveBest(state.score);
  }
}

function addScore(base) {
  const mult = state.surge > 0 ? CONFIG.surgeMultiplier : 1;
  state.score += base * mult;
}

function collectShard(shard) {
  shard.taken = true;
  state.shardsCollected++;
  state.chainTaken++;
  state.combo = Math.min(state.combo + 1, 24);
  const step = shard.chainStep;
  addScore(CONFIG.shardValue + CONFIG.chainBonus * step);
  sound.pickup(step);
  burst(state.particles, shard.x, shard.y, '#ffd75e', 10, 160);
  if (state.chainTaken >= CONFIG.shardChainLength) {
    state.chainTaken = 0;
    state.surge = CONFIG.surgeTime;
    sound.surge();
    state.banner = 'SURGE x2';
    state.bannerTime = 1.4;
  }
}

function hitPlayer(cause) {
  if (state.player.invuln > 0 || state.player.dashTime > 0) return;
  state.lives--;
  state.combo = 0;
  state.surge = 0;
  state.player.invuln = CONFIG.hitInvuln;
  sound.hit();
  burst(state.particles, state.player.x, state.player.y, '#ff4d6d', 26, 260);
  // Knock the skiff away from the blow so the death always reads.
  state.player.vx = -state.player.vx * 0.4;
  state.player.vy = -state.player.vy * 0.4;
  if (state.lives <= 0) endGame(cause);
}

function updatePlaying(dt) {
  const p = state.player;
  const steer = input.steerVector();
  p.thrusting = steer.x !== 0 || steer.y !== 0;

  // Dash: a burst in the steering direction (or the facing direction when
  // steering nowhere), with mercy invulnerability while it lasts.
  if (input.consumeDash() && p.dashCooldown <= 0) {
    const dx = steer.x !== 0 || steer.y !== 0 ? steer.x : Math.cos(p.angle);
    const dy = steer.x !== 0 || steer.y !== 0 ? steer.y : Math.sin(p.angle);
    const len = Math.hypot(dx, dy) || 1;
    p.vx = (dx / len) * CONFIG.dashSpeed;
    p.vy = (dy / len) * CONFIG.dashSpeed;
    p.dashTime = CONFIG.dashTime;
    p.dashCooldown = CONFIG.dashCooldown;
    p.invuln = Math.max(p.invuln, CONFIG.dashInvuln);
    sound.dash();
    burst(state.particles, p.x, p.y, '#7fe7ff', 8, 120);
  }
  if (p.dashTime > 0) {
    p.dashTime -= dt;
  } else {
    p.vx += steer.x * CONFIG.playerAccel * dt;
    p.vy += steer.y * CONFIG.playerAccel * dt;
    const damp = Math.exp(-CONFIG.playerDrag * dt);
    p.vx *= damp;
    p.vy *= damp;
    const speed = Math.hypot(p.vx, p.vy);
    if (speed > CONFIG.playerSpeed) {
      p.vx = (p.vx / speed) * CONFIG.playerSpeed;
      p.vy = (p.vy / speed) * CONFIG.playerSpeed;
    }
  }
  p.x = Math.max(16, Math.min(CONFIG.width - 16, p.x + p.vx * dt));
  p.y = Math.max(16, Math.min(CONFIG.height - 16, p.y + p.vy * dt));
  if (Math.hypot(p.vx, p.vy) > 30) p.angle = Math.atan2(p.vy, p.vx);
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  p.invuln = Math.max(0, p.invuln - dt);
  if (state.surge > 0) state.surge = Math.max(0, state.surge - dt);
  if (state.bannerTime > 0) state.bannerTime -= dt;

  // Wave callbacks live on the run state so the director always writes to
  // the real state object (never a spread copy).
  state.onWaveStart = (wave) => {
    state.banner = WAVE.isBossWave(wave) ? `WAVE ${wave} — VOID MAW` : `WAVE ${wave}`;
    state.bannerTime = 1.8;
  };
  state.onWaveClear = (wave) => {
    const bonus = CONFIG.waveClearBonus * wave;
    addScore(bonus);
    state.banner = `WAVE ${wave} CLEAR  +${bonus}`;
    state.bannerTime = 1.6;
    sound.waveClear();
  };
  director.update(dt, state);

  // Shards: collect on touch, chain by chain id.
  for (const s of state.shards) {
    if (s.taken) continue;
    if (Math.hypot(s.x - p.x, s.y - p.y) < CONFIG.playerRadius + s.r + 4) {
      collectShard(s);
    }
  }
  state.shards = state.shards.filter((s) => !s.taken);

  // Mines: a touch costs a hull; a near miss pays a graze bonus once.
  for (let i = state.mines.length - 1; i >= 0; i--) {
    const m = state.mines[i];
    updateMine(m, dt);
    const d = Math.hypot(m.x - p.x, m.y - p.y);
    if (d < m.r + CONFIG.playerRadius) {
      state.mines.splice(i, 1);
      burst(state.particles, m.x, m.y, '#ff4d6d', 22, 240);
      hitPlayer('a void mine');
      continue;
    }
    if (!m.grazed && d < m.r + CONFIG.grazeRadius) {
      m.grazed = true;
      state.grazes++;
      addScore(CONFIG.grazeValue);
      sound.graze();
      burst(state.particles, p.x, p.y, '#7fe7ff', 4, 90);
    }
  }

  // Comets: touching the head costs a hull; crossing behind one pays.
  for (let i = state.comets.length - 1; i >= 0; i--) {
    const c = state.comets[i];
    updateComet(c, dt);
    if (c.age >= c.warn && !c.scored) {
      const behind = c.vx > 0 ? p.x < c.x - 30 : p.x > c.x + 30;
      const close = Math.abs(p.y - c.y) < 40;
      if (behind && close) {
        c.scored = true;
        state.grazes++;
        addScore(CONFIG.cometValue);
        sound.graze();
      }
    }
    if (c.age >= c.warn && Math.hypot(c.x - p.x, c.y - p.y) < c.r + CONFIG.playerRadius) {
      state.comets.splice(i, 1);
      burst(state.particles, c.x, c.y, '#ff9f43', 22, 240);
      hitPlayer('an ember comet');
      continue;
    }
    if (c.x < -80 || c.x > CONFIG.width + 80) state.comets.splice(i, 1);
  }

  // Boss: touching the maw costs a hull; dashing through it breaks it.
  // (Dash = the only weapon: ramming the maw at dash speed cracks its shell.)
  if (state.boss) {
    const b = state.boss;
    updateBoss(b, dt, (x, y) => {
      state.mines.push({
        kind: 'mine', x, y, vx: (Math.random() - 0.5) * 90, vy: 60,
        r: 13, pulse: 0, driftAngle: 0, driftSpeed: 0.8, grazed: false,
      });
    });
    const d = Math.hypot(b.x - p.x, b.y - p.y);
    if (d < b.r + CONFIG.playerRadius) {
      if (p.dashTime > 0) {
        b.hp--;
        p.vx = -p.vx * 0.6;
        p.vy = -p.vy * 0.6;
        p.dashTime = 0;
        burst(state.particles, p.x, p.y, '#b388ff', 18, 220);
        sound.hit();
        if (b.hp <= 0) {
          addScore(CONFIG.bossValue);
          state.minesBroken++;
          burst(state.particles, b.x, b.y, '#b388ff', 60, 320);
          sound.bossDown();
          state.boss = null;
          director.boss = null;
          state.banner = `VOID MAW BROKEN  +${CONFIG.bossValue}`;
          state.bannerTime = 1.8;
        }
      } else {
        hitPlayer('the Void Maw');
      }
    }
  }

  updateParticles(state.particles, dt);
}

function frame(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  elapsed += dt;

  if (input.consumeMute()) {
    sound.ensure();
    state.muted = sound.toggleMute();
  }

  if (state.mode === 'title') {
    if (input.consumeEnter() || input.consumeDash()) {
      sound.ensure();
      startGame();
    }
  } else if (state.mode === 'playing') {
    if (input.consumePause()) {
      state.mode = 'paused';
      sound.stopMusic();
    } else {
      updatePlaying(dt);
    }
  } else if (state.mode === 'paused') {
    if (input.consumePause() || input.consumeEnter()) {
      state.mode = 'playing';
      sound.ensure();
      sound.startMusic();
    }
  } else if (state.mode === 'gameover') {
    if (input.consumeRestart() || input.consumeEnter()) startGame();
  }
  input.consumeDash();

  // ---- draw ----
  renderer.drawBackground(elapsed);
  if (state.mode === 'title') {
    renderer.drawShards(state.shards, elapsed);
    renderer.drawHud(state);
    renderer.drawTitle(state, elapsed);
  } else {
    renderer.drawShards(state.shards, elapsed);
    renderer.drawMines(state.mines, elapsed);
    renderer.drawComets(state.comets);
    renderer.drawBoss(state.boss, elapsed);
    renderer.drawParticles(state.particles);
    if (state.mode !== 'gameover') renderer.drawShip(state.player, elapsed);
    renderer.drawHud(state);
    if (state.bannerTime > 0 && state.banner) {
      renderer.drawWaveBanner(state.banner, state.mode === 'playing' ? '' : null);
    }
    if (state.mode === 'paused') renderer.drawPaused();
    if (state.mode === 'gameover') renderer.drawGameOver(state);
  }

  requestAnimationFrame(frame);
}

// Screenshot states: ?shot=title|play|surge|gameover renders a fixed,
// seeded scene so screenshots are reproducible. Normal play ignores it.
applyShotState(state, director, sound);
requestAnimationFrame(frame);
