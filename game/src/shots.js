// Deterministic screenshot states: ?shot=title|play|surge|gameover renders a
// fixed, seeded scene so the screenshots are reproducible renders of the
// game's own code. Normal play (no ?shot=) never touches this.
import { CONFIG } from './config.js';
import { makeRng, rangeRng } from './rng.js';
import { makeMine, makeComet, spawnShardChain } from './entities.js';

export function applyShotState(state, director, sound) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return;

  // Silence the music in screenshot mode: headless captures need no audio.
  sound.muted = true;
  const rng = makeRng(987654321);

  if (shot === 'title') {
    state.mode = 'title';
    state.best = 12340;
    state.shards = spawnShardChain(rng, 1, CONFIG.shardChainLength);
    state.shards.push(...spawnShardChain(rng, 2, 4));
    return;
  }

  if (shot === 'play') {
    state.mode = 'playing';
    state.score = 2480;
    state.lives = 3;
    state.combo = 5;
    state.chainTaken = 4;
    director.startWave(3, state);
    state.player.x = 480;
    state.player.y = 330;
    state.player.angle = -0.6;
    for (let i = 0; i < 5; i++) state.mines.push(makeMine(rng, 3));
    const comet = makeComet(rng, 3);
    comet.age = 1.2; // already streaking
    comet.x = 700;
    comet.y = 200;
    comet.trail = [{ x: 760, y: 205 }, { x: 820, y: 210 }, { x: 880, y: 215 }];
    state.comets.push(comet);
    return;
  }

  if (shot === 'surge') {
    state.mode = 'playing';
    state.score = 7310;
    state.lives = 2;
    state.combo = 12;
    state.chainTaken = 2;
    state.surge = 5.5;
    state.banner = null;
    state.bannerTime = 0; // no banner: the SURGE meter under the score says it
    director.startWave(5, state); // boss wave: the Void Maw is in play
    state.player.x = 420;
    state.player.y = 420;
    state.player.angle = -1.2;
    state.player.dashCooldown = 0;
    for (let i = 0; i < 6; i++) state.mines.push(makeMine(rng, 5));
    // Park a few mines near the ship so the danger reads in the frame.
    state.mines[0].x = 560; state.mines[0].y = 380;
    state.mines[1].x = 300; state.mines[1].y = 300;
    return;
  }

  if (shot === 'gameover') {
    state.mode = 'gameover';
    state.score = 8420;
    state.wave = 7;
    state.best = 8420; // new best: the game-over screen shows NEW BEST!
    state.lives = 0;
    state.shardsCollected = 41;
    state.grazes = 9;
    state.deathCause = 'the Void Maw';
    state.player.x = 480;
    state.player.y = 300;
    return;
  }
}
