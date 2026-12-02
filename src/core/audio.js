/* Son entièrement synthétisé : vagues, vent, nappes, coups de feu feutrés, carillons. */
const CHORDS = [[110, 164.8, 220, 277.2, 329.6], [92.5, 138.6, 220, 277.2, 329.6], [73.4, 146.8, 220, 277.2, 370], [82.4, 164.8, 207.7, 246.9, 329.6]];
const PENTA = [440, 493.9, 554.4, 659.3, 740, 880, 987.8, 1108.7];
export class Sound {
  constructor() { this.c = null; this.vol = 0.7; this.n = 0; }
  init() {
    if (this.c) { if (this.c.state === 'suspended') this.c.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.c = new C(); this.out = c.createGain(); this.out.gain.value = this.vol; const lim = c.createDynamicsCompressor(); this.out.connect(lim).connect(c.destination);
    const nb = this.noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 3.6, c.sampleRate); for (let k = 0; k < 2; k++) { const r = ir.getChannelData(k); for (let i = 0; i < r.length; i++) r[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / r.length, 2.6); }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.5; this.rev.connect(rg).connect(this.out);
    // vagues : bruit grave qui respire ; vent : bruit plus haut, réglé par wind()
    const loop = (type, f, q, g) => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const a = c.createGain(); a.gain.value = g; s.connect(fl).connect(a).connect(this.out); s.start(0, Math.random() * 3); return { fl, a }; };
    for (const [f, r] of [[420, 0.09], [620, 0.13]]) { const w = loop('lowpass', f, 0.4, 0.06), l = c.createOscillator(), lg = c.createGain(); l.frequency.value = r; lg.gain.value = 0.045; l.connect(lg).connect(w.a.gain); l.start(); }
    this.w = loop('bandpass', 500, 0.8, 0.015);
    this.pad = c.createBiquadFilter(); this.pad.type = 'lowpass'; this.pad.frequency.value = 900; const pg = c.createGain(); pg.gain.value = 0.6; this.pad.connect(pg); pg.connect(this.out); pg.connect(this.rev); this.next = c.currentTime + 0.3; this.ci = 0;
  }
  setVolume(v) { this.vol = v; if (this.c) this.out.gain.setTargetAtTime(v, this.c.currentTime, 0.05); }
  wind(speed) { if (!this.c) return; const t = this.c.currentTime; this.w.a.gain.setTargetAtTime(0.012 + speed * 0.0045, t, 0.3); this.w.fl.frequency.setTargetAtTime(380 + speed * 26, t, 0.3); }
  update() { // nappe : un accord toutes les 9 s, fondu
    const c = this.c; if (!c || c.currentTime < this.next) return;
    const t = Math.max(this.next, c.currentTime); this.next = t + 9; const ch = CHORDS[this.ci++ % 4];
    ch.forEach((f, i) => { for (const det of [-4, 5]) { const o = c.createOscillator(), g = c.createGain(); o.type = i < 2 ? 'triangle' : 'sine'; o.frequency.value = f; o.detune.value = det; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.02, t + 3.5); g.gain.setValueAtTime(0.02, t + 7); g.gain.linearRampToValueAtTime(0, t + 12); o.connect(g).connect(this.pad); o.start(t); o.stop(t + 12.1); } });
    for (let i = 0; i < 2; i++) if (Math.random() < 0.7) this.bell(PENTA[Math.random() * 8 | 0] / 2, 0.018, 1 + Math.random() * 7);
  }
  bell(f, v = 0.09, delay = 0) {
    const c = this.c; if (!c) return; const t = c.currentTime + delay;
    [[1, 1, 2.6], [2.01, 0.35, 1.6], [3.98, 0.14, 0.7]].forEach(([m, a, d]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(this.out); g.connect(this.rev); o.start(t); o.stop(t + d); });
  }
  chime() { const i = this.n++ % 5; this.bell(PENTA[i]); this.bell(PENTA[i + 2], 0.06, 0.09); }
  fanfare() { [0, 2, 4, 5, 7].forEach((k, i) => this.bell(PENTA[k], 0.08, i * 0.14)); }
  burst(f0, f1, d, v, type = 'lowpass', wet = true) {
    const c = this.c; if (!c) return; const t = c.currentTime, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; fl.type = type; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(fl).connect(g); g.connect(this.out); if (wet) g.connect(this.rev); s.start(t, Math.random() * 2, d);
  }
  thump(f0, f1, d, v) { const c = this.c; if (!c) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(this.out); o.start(t); o.stop(t + d); }
  ring(n) { this.bell(PENTA[(n * 2 - 2) % 8] / 2, 0.16); }
  wrong() { this.burst(700, 180, 0.3, 0.2); this.bell(155, 0.09); this.bell(164, 0.09, 0.02); }
  clank() { this.burst(3000, 900, 0.18, 0.25, 'bandpass'); this.bell(1400, 0.04); }
  reload() { for (const [t, f] of [[200, 1300], [900, 1700], [1500, 2400]]) setTimeout(() => this.burst(f, f * 0.6, 0.07, 0.12, 'bandpass', false), t); }
  shot(quiet) { if (quiet) { this.burst(1400, 200, 0.16, 0.28); this.thump(110, 50, 0.12, 0.2); } else { this.burst(3200, 160, 0.5, 0.55); this.thump(150, 38, 0.3, 0.55); } }
  bolt() { this.burst(2600, 1800, 0.05, 0.1, 'bandpass', false); setTimeout(() => this.burst(1900, 1300, 0.06, 0.12, 'bandpass', false), 190); }
  whoosh() { this.burst(300, 1500, 1.4, 0.12, 'bandpass'); }
  splash() { this.burst(900, 250, 0.4, 0.05); }
  pop() { this.burst(2400, 300, 0.4, 0.22); this.thump(220, 60, 0.25, 0.25); }
  paper() { this.burst(5200, 2200, 0.16, 0.1, 'bandpass', false); setTimeout(() => this.burst(3800, 1800, 0.12, 0.06, 'bandpass', false), 90); }
  rustle() { this.burst(4200, 2600, 0.07, 0.03, 'bandpass', false); }
  stamp() { this.burst(500, 120, 0.14, 0.5, 'lowpass', false); this.thump(120, 45, 0.16, 0.5); }
  alarm() { this.bell(330, 0.07); this.bell(311, 0.07, 0.16); }
}
