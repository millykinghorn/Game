// Level 6: the climb. Bounce from ledge to ledge up the rock face to the picnic at the top.
import * as THREE from './three.module.js';
import { makeCharacter2 } from './world.js';
import { buildCliff, buildHilltop, makeLedge, flicker, EDGE } from './hill.js?3';
import { celebrate } from './celebrate.js';
import * as sound from './sound.js?5';           // ?5 skips old saved copies that are missing output()

// ---------- easy things to tweak ----------
const TOP = 60;                                  // height of the climb, in metres
const CAMP = 15;                                 // metres between campfires; you go back to the last one if you fall
const JUMP = 8.7, GRAVITY = 15;
const SPEED = 3.4, GLIDE = 4;                    // sideways speed, and how quickly it fades when you let go
const GAP = [1.25, 1.8];                         // height between ledges, at the bottom and at the top
const LEDGE = [0.72, 0.52];                      // half the width of a ledge, at the bottom and at the top

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search), TEST = params.has('test');
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const mix = ([a, b], k) => a + (b - a) * k;
const rand = (a, b) => a + Math.random() * (b - a);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
$('game').appendChild(renderer.domElement);
const cliff = new THREE.Scene(), hill = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, 1, 0.5, 5000);
const { sun, clouds } = buildCliff(cliff, TOP), updateHill = buildHilltop(hill);
const DIST = 11;                                 // how far back the camera is

// the two of you: the first is the one you steer, the second follows in her footsteps
const pair = [makeCharacter2({ jeans: '#5b6b3c' }), makeCharacter2({ hair: '#f0b428', shirt: '#d3202f', jeans: '#3565a8' })];
pair.forEach((c, i) => {
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.2), new THREE.MeshStandardMaterial({ color: i ? '#ffb347' : '#2a9d8f', flatShading: true })); pack.position.set(0, 1.25, 0.26); c.userData.body.add(pack);
  c.userData.pack = pack;
});

// ---------- state ----------
// intro → climb → fade → top → done
const S = { mode: 'intro', t: 0, time: 0, x: 0, y: 0, vx: 0, vy: 0, dir: 0, cam: 2.6, falls: 0, camp: 0, squash: 0, shown: 0, after: 0 };
let ledges = [], trail = [], best = null;
try { const v = parseFloat(localStorage.getItem('atb-climb-l6')); if (v > 0) best = v; } catch (e) { /* storage unavailable */ }
const clockText = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function showBest() {
  const txt = best !== null ? `Best climb: ${clockText(best)}` : '';
  $('best-title').textContent = txt; $('best-final').textContent = txt;
}
function popup(text, cls = '') {
  const el = document.createElement('div');
  el.className = 'popup ' + cls; el.textContent = text;
  $('popups').appendChild(el); setTimeout(() => el.remove(), 950);
}

// ---------- the ledges, different every time ----------
function put(kind, x, y, half) {
  const mesh = makeLedge(kind, half); mesh.position.set(x, y, 0); cliff.add(mesh);
  ledges.push({ kind, x, y, half, mesh, gone: 0 });
}
function layLedges() {
  for (const l of ledges) cliff.remove(l.mesh);
  ledges = [];
  let x = 0, y = 0, camp = CAMP, last = '';
  while (true) {
    const k = y / TOP, up = mix(GAP, k) * rand(0.88, 1.08);
    if (y + up > TOP - 0.7) { if (TOP - y > 2) put('rock', clamp(x + rand(-1, 1), -EDGE + 0.4, EDGE - 0.4), TOP - 1.4, LEDGE[1]); break; }   // so the top is never out of reach
    y += up;
    if (y >= camp && camp < TOP) { put('camp', 0, y, 1.75); camp += CAMP; x = 0; last = 'camp'; continue; }
    const from = x; do x = clamp(from + rand(-2.1, 2.1), -EDGE + 0.4, EDGE - 0.4); while (Math.abs(x - from) < 0.7);
    const r = Math.random(), kind = last === 'rock' && y > 6 && r < 0.2 + k * 0.15 ? 'crumbly' : 'rock';
    put(kind, x, y, mix(LEDGE, k)); last = kind;
    if (Math.random() < 0.3) { const other = x > 0 ? x - rand(2, 2.6) : x + rand(2, 2.6); put('rock', clamp(other, -EDGE + 0.4, EDGE - 0.4), y + rand(-0.25, 0.25), mix(LEDGE, k)); }
  }
}
function start() {
  $('title').classList.add('hidden'); $('complete').classList.add('hidden'); $('hud').classList.remove('hidden');
  sound.unlock(); layLedges(); trail = []; $('fade').classList.remove('on');
  Object.assign(S, { mode: 'climb', time: 0, x: 0, y: 0, vx: 0, vy: JUMP, dir: 0, cam: 2.6, falls: 0, camp: 0, squash: 0, after: 0 });
  pair.forEach((c) => { cliff.add(c); c.scale.setScalar(0.78); c.userData.pack.visible = true; });
}
function fall() {
  S.falls++; trail = []; thud();
  const camp = ledges.find((l) => l.kind === 'camp' && l.y === S.camp);
  Object.assign(S, { x: camp ? camp.x : 0, y: S.camp, vx: 0, vy: JUMP, dir: 0, cam: S.camp + 2.6 });
  popup(S.camp ? 'Back to the campfire!' : 'Back to the beach!', 'slip');
}
function reachTop() {
  S.mode = 'fade'; S.after = 0; $('fade').classList.add('on'); $('hud').classList.add('hidden'); sound.chime();
}
function arrive() {                              // the two of them walk up to the picnic
  S.mode = 'top'; S.after = 0; $('fade').classList.remove('on');
  pair.forEach((c) => { hill.add(c); c.scale.setScalar(1); c.userData.pack.visible = false; });
}
function finish() {
  S.mode = 'done';
  if (best === null || S.time < best) { best = S.time; try { localStorage.setItem('atb-climb-l6', S.time.toFixed(1)); } catch (e) { /* ignore */ } }
  $('text').textContent = `You reached the top in ${clockText(S.time)}, ${S.falls ? `with ${S.falls} ${S.falls === 1 ? 'tumble' : 'tumbles'} on the way` : 'without a single tumble'}. A picnic for two, and the best view in the world.`;
  showBest(); $('result').classList.remove('hidden'); $('thanks').classList.add('hidden'); $('complete').classList.remove('hidden'); celebrate();
}

// ---------- sound ----------
function pluck(freq, when, len, vol, type = 'triangle') {
  const out = sound.output?.(); if (!out || out.ctx.state !== 'running') return;
  const { ctx, master } = out, o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + when;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.001, at + len);
  o.connect(g); g.connect(master); o.start(at); o.stop(at + len);
}
const boing = () => { pluck(262, 0, 0.12, 0.16, 'sine'); pluck(392, 0.05, 0.16, 0.14, 'sine'); };
const thud = () => sound.thud();
// a gentle campfire guitar
const CHORDS = [[48, 55, 60, 64, 67, 64, 60, 55], [45, 52, 57, 60, 64, 60, 57, 52], [41, 48, 53, 57, 60, 57, 53, 48], [43, 50, 55, 59, 62, 59, 55, 50]];
let beat = 0, wait = 0;
function strum(dt) {
  if ((wait -= dt) > 0) return;
  wait = Math.max(0, wait + 0.27);
  pluck(440 * Math.pow(2, (CHORDS[(beat >> 3) % 4][beat % 8] - 69) / 12), 0, 1.1, 0.2); beat++;
}

// ---------- input: tap for a small hop, hold to go further ----------
const held = new Map();
function press(id, dir) { if (S.mode !== 'climb') return; held.set(id, dir); S.dir = dir; S.vx = dir * SPEED; }
function release(id) { if (!held.delete(id)) return; S.dir = [...held.values()].pop() || 0; }
window.addEventListener('pointerdown', (e) => { if (!e.target.closest('button, a')) press(e.pointerId, e.clientX < window.innerWidth / 2 ? -1 : 1); });
window.addEventListener('pointerup', (e) => release(e.pointerId));
window.addEventListener('pointercancel', (e) => release(e.pointerId));
const KEYS = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
window.addEventListener('keydown', (e) => { if (e.code in KEYS && !e.repeat) press(e.code, KEYS[e.code]); });
window.addEventListener('keyup', (e) => release(e.code));
window.addEventListener('blur', () => { held.clear(); S.dir = 0; });
window.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());

// opening screens: the story first, then how to play
function advanceTitle() {
  if ($('intro').classList.contains('hidden')) { $('story').classList.add('hidden'); $('intro').classList.remove('hidden'); }
  else start();
}
$('title').addEventListener('click', (e) => { if (!e.target.closest('a')) advanceTitle(); });
$('onward').addEventListener('click', () => { $('result').classList.add('hidden'); $('thanks').classList.remove('hidden'); celebrate(); });
$('again').addEventListener('click', start);
function showMute(m) { $('mute').textContent = m ? '🔇' : '🔊'; $('mute').setAttribute('aria-label', m ? 'Turn sound on' : 'Turn sound off'); }
showMute(sound.isMuted());
$('mute').addEventListener('click', () => { showMute(sound.toggleMute()); $('mute').blur(); });

// ---------- the climb ----------
let halfView = 4.6;                              // half the height you can see
function bounce() { S.vy = JUMP; S.squash = 1; boing(); }
function climb(dt) {
  S.time += dt;
  if (S.dir) S.vx = S.dir * SPEED; else S.vx *= Math.exp(-dt * GLIDE);
  S.x = clamp(S.x + S.vx * dt, -EDGE, EDGE);
  const before = S.y; S.vy -= GRAVITY * dt; S.y += S.vy * dt;
  if (S.vy < 0) {
    if (before >= TOP && S.y <= TOP) { S.y = TOP; reachTop(); return; }
    if (S.y <= 0 && S.cam < halfView + 1) { S.y = 0; bounce(); }
    for (const l of ledges) if (!l.gone && before >= l.y && S.y <= l.y && Math.abs(S.x - l.x) < l.half + 0.16) {
      S.y = l.y; bounce();
      if (l.kind === 'crumbly') l.gone = 0.01;
      if (l.kind === 'camp' && l.y > S.camp) { S.camp = l.y; l.mesh.userData.fire.userData.flames.visible = true; popup('Campfire lit!', 'heart'); sound.chime(); }
      break;
    }
  }
  S.cam = Math.max(S.cam, S.y + 0.9);
  if (S.y < S.cam - halfView - 0.4) fall();
  for (const l of ledges) if (l.gone) {          // crumbly ledges drop away, then come back
    l.gone += dt; l.mesh.position.y = l.y - 9 * l.gone * l.gone; l.mesh.visible = l.gone < 1;
    if (l.gone > 3) { l.gone = 0; l.mesh.position.y = l.y; l.mesh.visible = true; }
  }
  trail.push({ x: S.x, y: S.y, vx: S.vx, vy: S.vy, t: S.t });
  while (trail.length > 1 && trail[1].t < S.t - 0.42) trail.shift();
}
function pose(c, p, z) {                         // arms up on the way up, out on the way down
  const { body, arms } = c.userData, up = clamp(p.vy / JUMP, -1, 1), squash = p.vy > JUMP * 0.75 ? (p.vy / JUMP - 0.75) * 0.5 : 0;
  c.position.set(p.x, p.y, z); c.rotation.y = Math.PI + clamp(p.vx, -4, 4) * 0.16; body.rotation.set(0, 0, 0); body.position.y = 0;
  body.scale.set(1 + squash, 1 - squash, 1 + squash);
  arms[0].rotation.set(0, 0, -(1.6 + up * 0.9)); arms[1].rotation.set(0, 0, 1.6 + up * 0.9);
}
const ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
function atTop(dt) {
  S.after += dt; updateHill(S.t);
  const walk = ease(S.after / 3.2), turn = ease((S.after - 5.2) / 1.2);
  pair.forEach((c, i) => {
    const side = i ? 1 : -1, { body, arms } = c.userData, moving = walk < 1 ? 1 : 0;
    c.position.set(side * (1.05 + walk * 0.62), 0, 4.4 - walk * 4.6);
    c.rotation.y = side * turn * 1.35;            // first they look at the view, then at each other
    body.scale.set(1, 1, 1); body.rotation.set(0, 0, moving * Math.sin(S.t * 8) * 0.05); body.position.y = moving * Math.abs(Math.sin(S.t * 8)) * 0.05;
    arms.forEach((a, k) => a.rotation.set(moving * Math.sin(S.t * 8 + k * Math.PI) * 0.4, 0, (k ? 1 : -1) * 0.14));
  });
  const k = ease(S.after / 5), tilt = ease((S.after - 9) / 1.5);   // tilts down at the end so the picnic shows above the card
  camera.position.set(0, 2.5 - k * 0.35, 7.6 - k * 1.3); camera.lookAt(0, 0.95 - k * 0.15 - tilt * 1.6, -4);
  if (S.mode === 'top' && S.after > 9) finish();
}

// ---------- loop ----------
function update(dt) {
  S.t += dt;
  if (S.mode === 'climb') climb(dt);
  if (S.mode === 'fade' && (S.after += dt) > 0.9) arrive();
  if (S.mode === 'top' || S.mode === 'done') atTop(dt);
  else {
    S.shown += (S.cam - S.shown) * (1 - Math.exp(-dt * 7));
    camera.position.set(0, S.shown, DIST); camera.lookAt(0, S.shown, 0);
    sun.position.y = S.shown + 1.5; clouds.position.x = Math.sin(S.t * 0.1) * 0.6;
    if (S.mode !== 'fade') { pose(pair[0], S, 0.15); pose(pair[1], trail[0] || { x: 0.9, y: 0, vx: 0, vy: 0 }, -0.2); }
    for (const l of ledges) if (l.kind === 'camp') flicker(l.mesh.userData.fire, S.t);
  }
  if (S.mode !== 'intro' && !TEST) strum(dt);
  $('clock').textContent = `${Math.round(clamp(S.y, 0, TOP))} m`;
  $('progress-fill').style.width = `${100 * clamp(S.y / TOP, 0, 1)}%`;
}
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.fov = Math.max(45, THREE.MathUtils.radToDeg(2 * Math.atan(0.3 / camera.aspect)));   // keep the whole climb in view on tall screens
  camera.updateProjectionMatrix(); halfView = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * DIST;
}
window.addEventListener('resize', resize);
const clock = new THREE.Clock();
function render() { renderer.render(S.mode === 'top' || S.mode === 'done' ? hill : cliff, camera); }
function frame() { update(Math.min(clock.getDelta(), 0.05)); render(); requestAnimationFrame(frame); }
pair.forEach((c) => { cliff.add(c); c.scale.setScalar(0.78); });
layLedges(); S.shown = S.cam; showBest(); resize(); update(0);
if (!TEST) requestAnimationFrame(frame);

// handle for automated testing, as in main.js
window.__level6 = { S, start, press, release, render, TOP, ledges: () => ledges, sim(seconds) { for (let i = 0; i < Math.round(seconds * 60); i++) update(1 / 60); return { ...S }; } };
