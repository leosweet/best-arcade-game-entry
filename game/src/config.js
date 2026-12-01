// LUMEN DRIFT tuning: every number that shapes difficulty lives here.
export const CONFIG = {
  width: 960,
  height: 600,
  playerRadius: 13,
  playerSpeed: 330,          // px per second at full thrust
  playerAccel: 2600,         // px per second squared
  playerDrag: 4.2,           // velocity damping per second
  dashSpeed: 780,            // dash burst speed
  dashTime: 0.16,            // seconds of dash
  dashCooldown: 1.6,         // seconds between dashes
  dashInvuln: 0.28,          // seconds of invulnerability while dashing
  startLives: 3,
  hitInvuln: 1.6,            // seconds of mercy invulnerability after a hit
  shardValue: 50,            // base points per lumen shard
  chainBonus: 25,            // extra points per shard inside one chain
  surgeMultiplier: 2,        // score multiplier while SURGE runs
  surgeTime: 8,              // seconds of SURGE after a full chain
  grazeValue: 15,            // points for a near miss on a mine
  grazeRadius: 46,           // near-miss band outside the mine radius
  cometValue: 120,           // points for outrunning a comet streak
  bossValue: 1500,           // points for breaking the Void Maw
  waveClearBonus: 200,       // points per wave cleared, times wave number
  mineBaseSpeed: 42,
  mineSpeedPerWave: 6,
  cometSpeed: 520,
  shardChainLength: 6,       // shards per chain
  maxShards: 14,
  maxMines: 26,
};

export const WAVE = {
  // How each wave is composed. Mines grow with the wave, comets join at wave 2,
  // the Void Maw boss arrives every 5th wave.
  minesForWave: (wave) => Math.min(4 + wave * 2, CONFIG.maxMines),
  cometsForWave: (wave) => (wave < 2 ? 0 : Math.min(wave - 1, 5)),
  isBossWave: (wave) => wave % 5 === 0,
  waveDuration: 26,          // seconds a wave lasts before the next one
  clearPause: 2.2,           // seconds of breather between waves
};

export const COLORS = {
  bg: '#04050d',
  grid: 'rgba(90, 130, 255, 0.07)',
  ship: '#7fe7ff',
  shipCore: '#eafcff',
  shard: '#ffd75e',
  shardRing: 'rgba(255, 215, 94, 0.35)',
  mine: '#ff4d6d',
  mineCore: '#ff8fa3',
  comet: '#ff9f43',
  boss: '#b388ff',
  bossCore: '#e3ccff',
  text: '#eaf2ff',
  dim: '#8fa3d9',
  danger: '#ff5c5c',
  surge: '#7dffb0',
};
