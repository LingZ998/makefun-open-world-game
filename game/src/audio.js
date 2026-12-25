// All sound is synthesized with WebAudio: no files, no network.
let ctx = null, master = null, musicTimer = 0, step = 0;
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659];

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
  } catch { ctx = null; }
}

function tone(freq, dur, type = 'sine', vol = 0.2, slide = 0, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}

export const sfx = {
  swing: () => tone(620, 0.14, 'triangle', 0.12, -420),
  hit: () => tone(180, 0.16, 'square', 0.14, -90),
  hurt: () => tone(240, 0.25, 'sawtooth', 0.16, -140),
  coin: () => { tone(988, 0.1, 'sine', 0.16); tone(1319, 0.22, 'sine', 0.16, 0, 0.08); },
  shard: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.3, 'sine', 0.15, 0, i * 0.09)),
  shrine: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.7, 'triangle', 0.18, 0, i * 0.13)),
  talk: () => tone(520, 0.09, 'sine', 0.1, 120),
  dash: () => tone(300, 0.18, 'triangle', 0.1, 380),
  ride: () => { tone(196, 0.2, 'triangle', 0.16); tone(294, 0.3, 'triangle', 0.16, 0, 0.12); },
  roar: () => tone(98, 0.9, 'sawtooth', 0.24, 60),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.5, 'triangle', 0.18, 0, i * 0.16)),
};

// Gentle plucked loop; night swaps to a slower, lower pattern.
export function updateMusic(dt, night) {
  if (!ctx) return;
  musicTimer -= dt;
  if (musicTimer > 0) return;
  musicTimer = night ? 0.62 : 0.42;
  const pattern = night ? [0, 2, 4, 2, 5, 4, 2, 1] : [0, 2, 4, 7, 4, 5, 4, 2];
  const note = SCALE[pattern[step % pattern.length]] * (night ? 0.5 : 1);
  tone(note, 0.5, 'triangle', 0.055);
  if (step % 8 === 0) tone(note / 2, 1.6, 'sine', 0.07);
  step++;
}
