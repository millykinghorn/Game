// The song for level 5: an original seaside pop tune, played by the browser, and the dance steps that go with it.
import * as sound from './sound.js?5';

export const BPM = 128;
export const BEAT = 60 / BPM;
const STEP = BEAT / 4, BARS = 32;                // STEP is a sixteenth note
export const LENGTH = (BARS * 4 + 4) * BEAT;     // seconds, with the last chord ringing out

// ---------- the dance ----------
// One string per bar, eight half-beats each. L D U R are the arrows, X is left + right, Y is down + up.
const DANCE = [
  '........', '........', 'L.......', 'R.......',                                                          // intro
  'L...R...', 'D...U...', 'L.R.L...', 'U...D...', 'L...R.U.', 'D.D.U...', 'R.L.R.L.', 'U...D...',          // verse
  'L.R.D.U.', 'L.L.R.R.', 'D.U.L.R.', 'U...D...', 'L.R.D.U.', 'R.R.L.L.', 'U.D.R.L.', 'D...X...',          // chorus
  'X.......', 'Y.......', 'X...Y...', 'L.R.L.R.',                                                          // break
  'L.RL.R..', 'D.U.X...', 'R.LR.L..', 'U.D.Y...', 'LRL.D.U.', 'RLR.U.D.', 'L.R.D.U.', 'LRLR....',          // last chorus
  'X.......',                                                                                              // big finish
];
const LANES = { L: [0], D: [1], U: [2], R: [3], X: [0, 3], Y: [1, 2] };
export const NOTES = DANCE.flatMap((bar, b) => [...bar].flatMap((c, i) => (LANES[c] || []).map((lane) => ({ t: (b * 4 + i / 2) * BEAT, lane }))));

// ---------- the tune ----------
// Notes are MIDI numbers (60 = middle C); tunes are [sixteenth, note] pairs, one list per bar.
const VERSE = { chords: [[57, 60, 64], [53, 57, 60], [55, 60, 64], [55, 59, 62]], bass: [45, 41, 48, 43], tune: [
  [[0, 76], [4, 76], [7, 74], [10, 72]], [[0, 69], [4, 72], [8, 72], [11, 74]], [[0, 76], [4, 79], [7, 76], [10, 74]], [[0, 74], [4, 71], [8, 67]]] };
const CHORUS = { chords: [[57, 60, 65], [59, 62, 67], [55, 59, 64], [57, 60, 64]], bass: [41, 43, 40, 45], tune: [
  [[0, 69], [3, 72], [6, 74], [8, 72], [11, 69], [14, 67]], [[0, 71], [3, 74], [6, 76], [8, 74], [12, 71]],
  [[0, 67], [3, 71], [6, 74], [8, 76], [10, 74], [12, 71]], [[0, 72], [4, 72], [6, 74], [8, 76], [12, 81]]] };
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

let out = null, bus, t0 = 0, n = 0, playing = false;

function note(type, m, at, len, vol, dest = bus, bright = 0) {
  const { ctx } = out, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = hz(m);
  g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + 0.008); g.gain.exponentialRampToValueAtTime(0.001, at + len);
  if (bright) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(bright, at); f.frequency.exponentialRampToValueAtTime(bright / 4, at + len); o.connect(f); f.connect(g); } else o.connect(g);
  g.connect(dest); o.start(at); o.stop(at + len + 0.02);
}
function kick(at) {
  const { ctx, master } = out, o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(150, at); o.frequency.exponentialRampToValueAtTime(45, at + 0.12);
  g.gain.setValueAtTime(0.75, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.24);
  o.connect(g); g.connect(master); o.start(at); o.stop(at + 0.25);
  bus.gain.setValueAtTime(1, at); bus.gain.linearRampToValueAtTime(2, at + BEAT * 0.6);   // everything else ducks under the kick
}
function hiss(at, len, vol, type, freq) {
  const { ctx, master, noise } = out, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.001, at + len);
  s.connect(f); f.connect(g); g.connect(master); s.start(at); s.stop(at + len + 0.01);
}
const clap = (at) => { for (const d of [0, 0.012, 0.024]) hiss(at + d, 0.12, 0.28, 'bandpass', 1700); };

function playStep(i, at) {
  const bar = i >> 4, s = i & 15;
  if (bar >= BARS) {                             // the last chord
    if (i === BARS * 16) { kick(at); hiss(at, 1.4, 0.25, 'highpass', 5000); for (const m of [48, 60, 64, 67, 72, 76]) note('sawtooth', m, at, 1.7, 0.1, bus, 4000); }
    return;
  }
  const intro = bar < 4, verse = bar >= 4 && bar < 12, rest = bar >= 20 && bar < 24, chorus = !intro && !verse && !rest;
  const part = verse || intro ? VERSE : CHORUS, k = bar % 4;
  if (s % 4 === 0 && (!rest || s === 0) && !(bar === 23 && s)) kick(at);
  if (s % 8 === 4 && !intro) clap(at);
  if (bar === 23 && s >= 8) hiss(at, 0.07, 0.1 + (s - 8) * 0.03, 'bandpass', 1900);   // drum roll back into the chorus
  if (s % 4 === 2) hiss(at, 0.07, 0.2, 'highpass', 7500);
  else if (chorus && s % 2 === 0) hiss(at, 0.03, 0.08, 'highpass', 9000);
  if (chorus && k === 0 && s === 0 && bar % 8 === 4) hiss(at, 1.2, 0.2, 'highpass', 5500);
  if (!rest && s % 4 !== 0 && s % 2 === 0) note('sawtooth', part.bass[k] + (s % 8 === 6 ? 12 : 0), at, 0.2, 0.34, bus, 900);
  if ([0, 3, 6, 10, 12].includes(s) && !(intro && bar < 2)) {                          // piano stabs
    for (const m of part.chords[k]) { note('triangle', m, at, 0.26, 0.15); note('sawtooth', m + 12, at, 0.14, 0.035, bus, 3500); }
  }
  if (rest && s % 2 === 0) note('triangle', part.chords[k][(s >> 1) % 3] + 24, at, 0.2, 0.13);
  if (!intro) for (const [when, m] of part.tune[k]) if (when === s && (!rest || k > 1)) {
    note('square', m, at, 0.3, chorus ? 0.12 : 0.08, bus, chorus ? 5000 : 2600);
    if (chorus) { note('sawtooth', m, at, 0.3, 0.06, bus, 4500); note('sine', m + 12, at, 0.34, 0.08); }
  }
}

// ---------- playing it ----------
export function play() {
  stop(); out = sound.output?.(); n = 0;
  if (!out) return;
  bus = out.ctx.createGain(); bus.gain.value = 2; bus.connect(out.master);
  t0 = out.ctx.currentTime + 0.25; playing = true;
}
export function stop() { playing = false; if (bus) { bus.disconnect(); bus = null; } }
// where the song has got to as you hear it, in seconds; null if there's no sound to follow
export function heard() {
  if (!playing || out.ctx.state !== 'running') return null;
  return out.ctx.currentTime - t0 - (out.ctx.outputLatency || out.ctx.baseLatency || 0);
}
// call every frame
export function schedule() {
  if (!playing || out.ctx.state !== 'running') return;
  const now = out.ctx.currentTime;
  for (; n < BARS * 16 + 1 && t0 + n * STEP < now + 0.2; n++) if (t0 + n * STEP > now - 0.02) playStep(n, Math.max(now, t0 + n * STEP));
}
export function pause(on) { if (out) (on ? out.ctx.suspend() : out.ctx.resume()).catch(() => {}); }
