// All sound is generated here, so there are no audio files to download.
// The music is muffled out on the street and opens up towards the dance floor.
const STEP = 60 / 126 / 4;                      // a sixteenth note; 126 bpm matches her dancing
const BASS = [55, 55, 65.41, 49];               // one note per bar
const MUTE_KEY = 'atb-muted';

let ctx = null, master, music, filter, noise, next = 0, n = 0;
let muted = false;
try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (e) { /* storage unavailable */ }

export const output = () => (ctx ? { ctx, master, noise } : null);   // for song.js
export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted;
  if (ctx) master.gain.value = muted ? 0 : 0.5;
  try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (e) { /* ignore */ }
  return muted;
}

// must be called from a tap or key press, or the browser keeps it silent
export function unlock() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ctx) {
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination);
    filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 200;
    music = ctx.createGain(); music.gain.value = 0.3;
    music.connect(filter); filter.connect(master);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}

function tone(out, type, from, to, at, len, vol) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + len);
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.001, at + len);
  o.connect(g); g.connect(out); o.start(at); o.stop(at + len);
}
function hat(at) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; f.type = 'highpass'; f.frequency.value = 7000;
  g.gain.setValueAtTime(0.35, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.05);
  s.connect(f); f.connect(g); g.connect(music); s.start(at); s.stop(at + 0.06);
}

// call every frame; k is how close you are to the dance floor (0..1)
export function playMusic(k) {
  if (!ctx || ctx.state !== 'running') return;
  filter.frequency.setTargetAtTime(200 * Math.pow(60, k), ctx.currentTime, 0.15);
  music.gain.setTargetAtTime(0.3 + 0.5 * k, ctx.currentTime, 0.15);
  if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
  while (next < ctx.currentTime + 0.15) {
    const s = n % 16, root = BASS[Math.floor(n / 16) % BASS.length];
    if (s % 4 === 0) tone(music, 'sine', 140, 45, next, 0.22, 0.9);
    if (s % 4 === 2) { hat(next); tone(music, 'sawtooth', root, root, next, 0.16, 0.3); }
    if (s === 3 || s === 6 || s === 11) for (const m of [4, 4.76, 6]) tone(music, 'triangle', root * m, root * m, next, 0.18, 0.12);
    next += STEP; n++;
  }
}

export function chime() {
  if (!ctx) return;
  tone(master, 'sine', 880, 880, ctx.currentTime, 0.12, 0.3);
  tone(master, 'sine', 1320, 1320, ctx.currentTime + 0.08, 0.22, 0.3);
}
export function sizzle() {
  if (!ctx) return;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), at = ctx.currentTime;
  s.buffer = noise; s.loop = true; f.type = 'highpass'; f.frequency.value = 4500;
  g.gain.setValueAtTime(0.25, at); g.gain.exponentialRampToValueAtTime(0.001, at + 1.4);
  s.connect(f); f.connect(g); g.connect(master); s.start(at); s.stop(at + 1.4);
}
export function thud() { if (ctx) tone(master, 'triangle', 180, 50, ctx.currentTime, 0.3, 0.7); }
