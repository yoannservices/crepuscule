/* Clavier AZERTY (event.code), souris, manette Xbox : un seul état lu par le jeu. */
const MAP = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyQ: 'a', KeyE: 'e', KeyF: 'use', Space: 'jump', ShiftLeft: 'shift', ShiftRight: 'shift' };
const PAD = { 0: 'jump', 1: 'back', 2: 'use', 4: 'shift', 9: 'pause', 12: 'padUp', 13: 'padDown', 14: 'padLeft', 15: 'padRight' };
export class Input {
  constructor(canvas) {
    this.down = {}; this.hit = {}; this.dx = this.dy = this.wheel = 0; this.active = false; this.pad = {}; this.mute = 0; this.canLock = false; this.onPause = () => {}; this.canvas = canvas;
    addEventListener('keydown', (e) => {
      if (e.code === 'Escape' || e.code === 'Tab') { if (this.active) { e.preventDefault(); this.onPause(); } return; }
      const k = MAP[e.code]; if (!k || !this.active) return; e.preventDefault(); if (!e.repeat) { if (!this.down[k]) this.hit[k] = true; this.down[k] = true; }
    });
    addEventListener('keyup', (e) => { const k = MAP[e.code]; if (k) this.down[k] = false; });
    addEventListener('blur', () => { this.down = {}; });
    addEventListener('mousemove', (e) => { const x = e.movementX || 0, y = e.movementY || 0; if (this.active && performance.now() > this.mute && Math.abs(x) + Math.abs(y) < 400) { this.dx += x; this.dy += y; } }); // saut du pointeur à la capture : ignoré
    canvas.addEventListener('mousedown', (e) => { if (!this.active) return; const free = document.pointerLockElement !== canvas; this.lock(); if (free && this.canLock) return; /* premier clic : il reprend la souris, sans tirer */ this.hit[e.button === 2 ? 'scope' : 'fire'] = true; });
    addEventListener('contextmenu', (e) => { if (this.active) e.preventDefault(); });
    addEventListener('wheel', (e) => { if (this.active) this.wheel += Math.sign(e.deltaY); }, { passive: true });
    let had = false; // Chrome sort de la capture sur Échap sans envoyer la touche
    document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === canvas; if (had && !on && this.active) this.onPause(); had = on; if (on) this.canLock = true; this.mute = performance.now() + 120; });
  }
  lock() { if (document.pointerLockElement === this.canvas) return; try { this.canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* capture refusée : le jeu marche sans */ } }
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); }
  start() { this.active = true; this.flush(); this.lock(); }
  stop() { this.active = false; this.flush(); this.unlock(); }
  flush() { this.hit = {}; this.down = {}; this.dx = this.dy = this.wheel = 0; }
  // appelé au début de chaque image
  poll(dt) {
    const g = [...(navigator.getGamepads?.() || [])].find((p) => p && p.connected); const A = { x: 0, y: 0, lx: 0, ly: 0 };
    if (g && this.active) {
      const dz = (v) => (Math.abs(v) < 0.14 ? 0 : (v - Math.sign(v) * 0.14) / 0.86); A.x = dz(g.axes[0]); A.y = dz(g.axes[1]); A.lx = dz(g.axes[2]); A.ly = dz(g.axes[3]);
      const b = (i) => g.buttons[i]?.pressed, P = this.pad;
      for (const i in PAD) { const on = b(i); if (on && !P[i]) { if (PAD[i] === 'pause') this.onPause(); else this.hit[PAD[i]] = true; } if (on !== P[i]) this.down[PAD[i]] = on; P[i] = on; }
      if (b(7) && !P[7]) this.hit.fire = true; P[7] = b(7);
      if (b(6) !== P[6] && (b(6) || P[6])) this.hit.scope = true; P[6] = b(6); // LT maintenu = lunette
      this.dx += A.lx * Math.abs(A.lx) * 900 * dt; this.dy += A.ly * Math.abs(A.ly) * 700 * dt;
    }
    const d = this.down;
    this.mx = Math.max(-1, Math.min(1, (d.right ? 1 : 0) - (d.left ? 1 : 0) + A.x)); this.my = Math.max(-1, Math.min(1, (d.up ? 1 : 0) - (d.down ? 1 : 0) - A.y));
  }
  end() { this.hit = {}; this.dx = this.dy = this.wheel = 0; }
}
