// Level 5: the dance mat. Hit each arrow as it reaches the bottom, in time with the song.
import * as THREE from './three.module.js';
import { danceCharacter2 } from './world.js';
import { buildArcade, DANCER_X } from './arcade.js';
import { celebrate } from './celebrate.js';
import * as sound from './sound.js?5';           // the same address as in song.js, so they share it; ?5 skips old saved copies
import * as song from './song.js';

// ---------- easy things to tweak (the song and the steps are in song.js) ----------
const TO_WIN = 60;                               // score needed, out of 100
const PERFECT = 0.08, GOOD = 0.17;               // how close to the beat a tap has to be, in seconds
const FALL = 1.7;                                // seconds an arrow takes to come down the screen; smaller is harder

const COLOURS = ['#ff4fa3', '#35c9ff', '#7dff6a', '#ffb347'];
const TURN = [-Math.PI / 2, Math.PI, 0, Math.PI / 2];   // left, down, up, right
const KEYS = { ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3, KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3 };

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search), TEST = params.has('test');
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
$('game').appendChild(renderer.domElement);
const board = document.createElement('canvas'), g = board.getContext('2d'); $('game').appendChild(board);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, 1, 0.05, 40);
camera.position.set(0, 1.9, 5.2); camera.lookAt(0, 1.45, 0);
const arcade = buildArcade(scene);

// ---------- state ----------
// intro → dance → done
const S = { mode: 'intro', clock: 0, t: 0, notes: [], points: 0, combo: 0, bestCombo: 0, perfect: 0, good: 0, missed: 0, side: 0, front: 0, dance: 1, dip: 0 };
const press = [0, 0, 0, 0], burst = [0, 0, 0, 0];
let word = { text: '', colour: '', age: 9 }, best = null;
try { const v = parseInt(localStorage.getItem('atb-dance-l5'), 10); if (v >= 0) best = v; } catch (e) { /* storage unavailable */ }
function showBest() {
  const txt = best !== null ? `Best score: ${best}` : '';
  $('best-title').textContent = txt; $('best-final').textContent = txt;
  for (const id of ['skip', 'next']) $(id).classList.toggle('hidden', !(best >= TO_WIN));   // level 6 opens once you've won
}
const score = () => Math.round(100 * S.points / (song.NOTES.length * 2));

function start() {
  $('title').classList.add('hidden'); $('complete').classList.add('hidden'); $('hud').classList.remove('hidden');
  sound.unlock();
  Object.assign(S, { mode: 'dance', t: -0.25, notes: song.NOTES.map((n) => ({ ...n, hit: false, gone: false })), points: 0, combo: 0, bestCombo: 0, perfect: 0, good: 0, missed: 0, dip: 0 });
  word.age = 9; song.play();
}
function finish() {
  S.mode = 'done'; song.stop();
  const total = score(), win = total >= TO_WIN;
  if (best === null || total > best) { best = total; try { localStorage.setItem('atb-dance-l5', String(total)); } catch (e) { /* ignore */ } }
  $('head').textContent = win ? 'Happily ever after!' : 'A thing of the past';
  $('text').textContent = `You scored ${total}, with ${S.perfect} perfect ${S.perfect === 1 ? 'step' : 'steps'} and a best streak of ${S.bestCombo}. ` + (win ? 'You danced your way into her heart for good.' : `You need ${TO_WIN} to win her over. Give it another go!`);
  showBest();
  $('hud').classList.add('hidden'); $('complete').classList.remove('hidden');
  if (win) celebrate();
}

// ---------- dancing ----------
function say(text, colour) { word = { text, colour, age: 0 }; }
function miss() { S.missed++; S.combo = 0; S.dip = 1; say('Miss', '#ff6b6b'); }
function step(lane) {
  if (S.mode !== 'dance') return;
  press[lane] = 1; arcade.step(lane);
  if (lane === 0 || lane === 3) S.side = lane ? 1 : -1; else S.front = lane === 1 ? 1 : -1;
  let near = null;
  for (const n of S.notes) if (n.lane === lane && !n.hit && !n.gone && Math.abs(n.t - S.t) <= GOOD && (!near || Math.abs(n.t - S.t) < Math.abs(near.t - S.t))) near = n;
  if (!near) return;                             // a stray tap costs nothing
  const perfect = Math.abs(near.t - S.t) <= PERFECT;
  near.hit = true; burst[lane] = 1; S.points += perfect ? 2 : 1; S.combo++; S.bestCombo = Math.max(S.bestCombo, S.combo);
  if (perfect) { S.perfect++; say('Perfect!', '#ffd166'); } else { S.good++; say('Good', '#7dff6a'); }
}

// ---------- the arrows ----------
let W = 1, H = 1, lane = 100, left = 0, line = 0, top = 0;
function arrow(x, y, size, turn, fill, stroke) {
  g.save(); g.translate(x, y); g.rotate(turn); g.scale(size / 2, size / 2);
  g.beginPath(); g.moveTo(0, -0.9); g.lineTo(0.85, -0.02); g.lineTo(0.36, -0.02); g.lineTo(0.36, 0.85); g.lineTo(-0.36, 0.85); g.lineTo(-0.36, -0.02); g.lineTo(-0.85, -0.02); g.closePath();
  g.lineJoin = 'round'; g.lineWidth = 0.16;
  if (stroke) { g.strokeStyle = stroke; g.stroke(); }
  if (fill) { g.fillStyle = fill; g.fill(); }
  g.restore();
}
function draw() {
  g.clearRect(0, 0, W, H);
  if (S.mode !== 'dance') return;
  g.fillStyle = 'rgba(16,8,34,.72)'; g.beginPath(); g.roundRect(left - 8, top, lane * 4 + 16, H - top + 30, 24); g.fill();
  const size = lane * 0.72;
  for (let i = 0; i < 4; i++) {
    const x = left + lane * (i + 0.5);
    if (press[i] > 0) { g.globalAlpha = press[i] * 0.3; g.fillStyle = COLOURS[i]; g.fillRect(left + lane * i, top, lane, H - top); g.globalAlpha = 1; }
    g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.roundRect(left + lane * i + 5, line - lane / 2 + 5, lane - 10, lane - 10, 16); g.fill();
    arrow(x, line, size * (1 - press[i] * 0.12), TURN[i], 'rgba(255,255,255,.12)', COLOURS[i]);
  }
  g.save(); g.beginPath(); g.rect(left - 8, top, lane * 4 + 16, H - top); g.clip();
  for (const n of S.notes) {
    const k = (n.t - S.t) / FALL;
    if (n.hit || k > 1.1 || k < -0.25) continue;
    g.globalAlpha = n.gone ? 0.3 : 1;
    arrow(left + lane * (n.lane + 0.5), line - k * (line - top), size, TURN[n.lane], COLOURS[n.lane], '#ffffff');
  }
  g.globalAlpha = 1; g.restore();
  for (let i = 0; i < 4; i++) if (burst[i] > 0) {
    g.globalAlpha = burst[i]; g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.beginPath(); g.arc(left + lane * (i + 0.5), line, lane * (0.45 + (1 - burst[i]) * 0.5), 0, 7); g.stroke(); g.globalAlpha = 1;
  }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const write = (text, y, px, colour) => { g.font = `900 ${px}px ui-rounded, "Nunito", system-ui, sans-serif`; g.lineWidth = px * 0.2; g.strokeStyle = 'rgba(16,8,34,.85)'; g.strokeText(text, W / 2, y); g.fillStyle = colour; g.fillText(text, W / 2, y); };
  const mid = top + (line - top) * 0.45;
  if (S.t < 2.5 * song.BEAT * 4 && S.t > -0.2 && !S.perfect && !S.good) write(S.t < song.BEAT * 4 ? 'Get ready...' : 'Hit the arrows on the beat!', mid, Math.min(30, W / 24), '#fff6e8');
  else {
    if (word.age < 0.6) { g.globalAlpha = 1 - word.age / 0.6; write(word.text, mid, lane * 0.42, word.colour); g.globalAlpha = 1; }
    if (S.combo >= 5) write(`${S.combo} in a row`, mid + lane * 0.45, lane * 0.22, '#fff6e8');
  }
}

// ---------- input ----------
window.addEventListener('pointerdown', (e) => {
  if (S.mode !== 'dance' || e.target.closest('button, a')) return;
  step(clamp(Math.floor((e.clientX - left) / lane), 0, 3));
});
window.addEventListener('keydown', (e) => {
  if (!(e.code in KEYS)) return;
  if (S.mode === 'dance') { e.preventDefault(); if (!e.repeat) step(KEYS[e.code]); }
});
window.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (S.mode === 'dance') song.pause(document.hidden); });

// opening screens: the story first, then how to play
function advanceTitle() {
  if ($('intro').classList.contains('hidden')) { $('story').classList.add('hidden'); $('intro').classList.remove('hidden'); }
  else start();
}
$('title').addEventListener('click', (e) => { if (!e.target.closest('a')) advanceTitle(); });
$('again').addEventListener('click', start);
function showMute(m) { $('mute').textContent = m ? '🔇' : '🔊'; $('mute').setAttribute('aria-label', m ? 'Turn sound on' : 'Turn sound off'); }
showMute(sound.isMuted());
$('mute').addEventListener('click', () => { showMute(sound.toggleMute()); $('mute').blur(); });

// ---------- loop ----------
function update(dt) {
  S.clock += dt;
  if (S.mode === 'dance') {
    S.t += dt;
    const heard = TEST ? null : song.heard();    // stay with the music
    if (heard !== null) S.t += Math.abs(heard - S.t) > 0.12 ? heard - S.t : (heard - S.t) * 0.08;
    for (const n of S.notes) if (!n.hit && !n.gone && S.t - n.t > GOOD) { n.gone = true; miss(); }
    if (S.t >= song.LENGTH) finish();
  }
  if (!TEST) song.schedule();
  word.age += dt;
  for (let i = 0; i < 4; i++) { press[i] = Math.max(0, press[i] - dt * 5); burst[i] = Math.max(0, burst[i] - dt * 4); }
  $('progress-fill').style.width = `${score()}%`;
  $('progress-fill').classList.toggle('won', score() >= TO_WIN);

  // danceCharacter2 bounces 2.1 times a second, so feed it a time that bounces once a beat
  const beat = (S.mode === 'dance' ? S.t : S.clock) / song.BEAT;
  S.dip = Math.max(0, S.dip - dt * 2.5); S.side *= Math.exp(-dt * 5); S.front *= Math.exp(-dt * 5);
  arcade.dancers.forEach((d, i) => {
    danceCharacter2(d, Math.max(0, beat) / 2.1 + i * 0.95);
    d.position.x = (i ? DANCER_X : -DANCER_X) + S.side * 0.22; d.position.z = S.front * 0.22;
    d.rotation.x = S.dip * 0.18; d.rotation.z = -S.side * 0.08;
  });
  arcade.update(beat, dt);
}

function resize() {
  W = window.innerWidth; H = window.innerHeight;
  const r = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setSize(W, H, false); board.width = W * r; board.height = H * r; g.setTransform(r, 0, 0, r, 0, 0);
  lane = Math.min(120, W * 0.17, H * 0.2); left = W / 2 - lane * 2; line = H - lane * 0.5 - Math.max(22, H * 0.05); top = 78;
  camera.aspect = W / H;
  camera.fov = Math.max(45, THREE.MathUtils.radToDeg(2 * Math.atan(0.5 / camera.aspect)));   // keep both dancers in view on tall screens
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
const clock = new THREE.Clock();
function render() { renderer.render(scene, camera); draw(); }
function frame() { update(Math.min(clock.getDelta(), 0.05)); render(); requestAnimationFrame(frame); }
$('target').style.left = `${TO_WIN}%`;
showBest(); resize(); update(0);
if (!TEST) requestAnimationFrame(frame);

// handle for automated testing, as in main.js
window.__level5 = { S, NOTES: song.NOTES, start, step, score, render, song, sim(seconds) { for (let i = 0; i < Math.round(seconds * 60); i++) update(1 / 60); return score(); } };
