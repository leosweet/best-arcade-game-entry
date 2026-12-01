// The wave director: decides what each wave throws at the player and when
// the wave is done. Waves last waveDuration seconds; clearing the field's
// mines early also ends the wave. Boss waves add the Void Maw on top.
import { CONFIG, WAVE } from './config.js';
import { makeMine, makeComet, makeBoss, spawnShardChain } from './entities.js';

export class WaveDirector {
  constructor(rng) {
    this.rng = rng;
    this.wave = 0;
    this.timeLeft = 0;
    this.mineTimer = 0;
    this.cometTimer = 0;
    this.shardTimer = 0;
    this.chainId = 0;
    this.betweenWaves = 0;
    this.boss = null;
  }

  startWave(wave, state) {
    this.wave = wave;
    state.wave = wave;
    this.timeLeft = WAVE.waveDuration;
    this.mineTimer = 0.5;
    this.cometTimer = 3;
    this.shardTimer = 0.2;
    this.boss = WAVE.isBossWave(wave) ? makeBoss() : null;
    state.boss = this.boss;
    // Open every wave with one shard chain so there is always a goal.
    this.spawnChain(state);
  }

  spawnChain(state) {
    this.chainId++;
    const shards = spawnShardChain(this.rng, this.chainId, CONFIG.shardChainLength);
    for (const s of shards) state.shards.push(s);
  }

  update(dt, state) {
    if (this.betweenWaves > 0) {
      this.betweenWaves -= dt;
      if (this.betweenWaves <= 0) {
        this.startWave(this.wave + 1, state);
        state.onWaveStart(this.wave);
      }
      return;
    }
    this.timeLeft -= dt;
    this.mineTimer -= dt;
    this.cometTimer -= dt;
    this.shardTimer -= dt;

    const mineTarget = WAVE.minesForWave(this.wave);
    if (this.mineTimer <= 0 && state.mines.length < mineTarget) {
      this.mineTimer = 1.1;
      state.mines.push(makeMine(this.rng, this.wave));
    }
    const cometTarget = WAVE.cometsForWave(this.wave);
    if (this.cometTimer <= 0 && state.comets.length < cometTarget) {
      this.cometTimer = 4.5;
      state.comets.push(makeComet(this.rng, this.wave));
    }
    if (this.shardTimer <= 0 && state.shards.length < CONFIG.maxShards) {
      this.shardTimer = 5;
      this.spawnChain(state);
    }

    const fieldClear = state.mines.length === 0 && state.comets.length === 0 && !this.boss;
    if (this.timeLeft <= 0 || fieldClear) {
      state.onWaveClear(this.wave);
      this.betweenWaves = WAVE.clearPause;
    }
  }
}
