// Keyboard + mouse input, read once per frame by the game loop.
// WASD or arrows steer, Space or click dashes, P pauses, M mutes, R restarts,
// Enter starts. Keys are tracked as a held set so diagonal steering works.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.dashQueued = false;
    this.enterQueued = false;
    this.restartQueued = false;
    this.pauseQueued = false;
    this.muteQueued = false;
    this.mouse = { x: 0, y: 0, down: false };

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (e.repeat) return;
      this.keys.add(e.key.toLowerCase());
      if (e.key === ' ') this.dashQueued = true;
      if (e.key === 'Enter') this.enterQueued = true;
      if (e.key.toLowerCase() === 'r') this.restartQueued = true;
      if (e.key.toLowerCase() === 'p') this.pauseQueued = true;
      if (e.key.toLowerCase() === 'm') this.muteQueued = true;
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });
    canvas.addEventListener('pointerdown', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
      this.mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
      this.mouse.down = true;
      this.dashQueued = true;
    });
    window.addEventListener('pointerup', () => {
      this.mouse.down = false;
    });
    canvas.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
      this.mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
    });
  }

  steerVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  consumeDash() {
    const d = this.dashQueued;
    this.dashQueued = false;
    return d;
  }

  consumeEnter() {
    const v = this.enterQueued;
    this.enterQueued = false;
    return v;
  }

  consumeRestart() {
    const v = this.restartQueued;
    this.restartQueued = false;
    return v;
  }

  consumePause() {
    const v = this.pauseQueued;
    this.pauseQueued = false;
    return v;
  }

  consumeMute() {
    const v = this.muteQueued;
    this.muteQueued = false;
    return v;
  }
}
