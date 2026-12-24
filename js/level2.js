// Level 2: split the G. Hold to drink, let go to stop.
import * as THREE from './three.module.js';
import { makeCharacter2, makePerson, animatePerson, box, mat } from './world.js';
import { Pint, HEIGHT } from './pint.js';

const START = 0.12, TARGET = 0.46, TOLERANCE = 0.018; // depths down the glass: 0 = rim, 1 = base
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const ease = (k) => k * k * (3 - 2 * k);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
$('game').appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#8fd3f7');
scene.fog = new THREE.Fog('#bfe6fa', 14, 40);
const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 60);

// ---------- the beer garden ----------
scene.add(new THREE.HemisphereLight('#dff3ff', '#8a9a5a', 1.6));
const sun = new THREE.DirectionalLight('#fff0cf', 2.4); sun.position.set(6, 9, -5); scene.add(sun);
box(scene, -25, 25, -0.1, 0, -25, 25, mat('#86b85a'));
box(scene, -3.2, 3, 0, 0.012, -4, 6, mat('#d9c6a3'));
for (let d = -12; d < 14; d += 0.42) box(scene, -7.1, -7, 0, 1.7, d, d + 0.36, mat(['#3fe0d0', '#22bfb0'][Math.round(d / 0.42) & 1]));
for (let i = 0; i < 9; i++) {
  const tree = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5 + (i % 3) * 0.4, 0), mat(['#4f8a3a', '#5a9a3a', '#6aa84a'][i % 3]));
  tree.position.set(-9.5 - (i % 2), 2.1, -11 + i * 2.8); scene.add(tree);
}
const crowd = [];
const wood = mat('#b48a5a');
for (const [x, d, top] of [[-4.6, 3.3, '#ef476f'], [-5, -2.7, '#ffd166'], [-4.4, -6.6, '#ff9f43']]) {
  box(scene, x - 0.5, x + 0.5, 0.7, 0.78, d - 0.9, d + 0.9, wood);
  box(scene, x - 0.06, x + 0.06, 0, 0.7, d - 0.6, d + 0.6, wood);
  box(scene, x - 0.02, x + 0.02, 0.7, 2.4, d - 0.02, d + 0.02, mat('#eeeeee'));
  const shade = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.5, 8), mat(top)); shade.position.set(x, 2.45, -d); scene.add(shade);
  for (const [dx, dd, turn] of [[-0.9, 0.4, -1.6], [0.2, 1.3, 0.2], [0.1, -1.4, 3]]) {
    const p = makePerson(); p.position.set(x + dx, 0, -(d + dd)); p.rotation.y = turn; scene.add(p); crowd.push(p);
  }
}
const flags = ['#d62828', '#ff9f1c', '#ffe14d', '#2a9d5f', '#3a86ff', '#8e4fc9'];
for (let i = 0; i < 40; i++) {
  const f = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.28, 3), mat(flags[i % 6]));
  f.position.set(-3.4, 2.75 - Math.sin((i % 10) / 10 * Math.PI) * 0.3, -8 + i * 0.4); f.rotation.x = Math.PI; scene.add(f);
}

// ---------- her, holding the pint ----------
const her = makeCharacter2(); scene.add(her);
her.traverse((o) => { if (o.isLight || o.isSprite) o.visible = false; });    // no nightclub glow in the sun
her.userData.body.children.forEach((o) => { if (o.position.z === -0.13 || o.position.z === -0.135) o.position.z = -0.112; });   // eyes and mouth sit flush in profile
const [holding, resting] = her.userData.arms;
const SHOULDER = holding.position.clone();
const shirt = holding.children[0].material, skin = holding.children[1].material;
holding.visible = false; resting.rotation.z = 0.12;
const BONE = 0.3;
function limb(w, material) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, BONE, w), material); her.add(m); return m; }
const upper = limb(0.11, shirt), lower = limb(0.075, skin);
const hand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.075, 0.09), skin); her.add(hand);
const pint = new Pint(TARGET); her.add(pint.group);

function bone(mesh, a, b) {
  mesh.position.lerpVectors(a, b, 0.5);
  mesh.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
}
function reach(to) {                                    // bend the elbow so the hand gets there
  const line = to.clone().sub(SHOULDER), half = Math.min(line.length() / 2, BONE);
  const dir = line.normalize(), out = V(-0.5, -1, 0);
  out.addScaledVector(dir, -out.dot(dir)).normalize();
  const elbow = SHOULDER.clone().addScaledVector(dir, half).addScaledVector(out, Math.sqrt(BONE * BONE - half * half));
  bone(upper, SHOULDER, elbow); bone(lower, elbow, to);
  hand.position.copy(to); hand.quaternion.copy(pint.group.quaternion);
}

// ---------- state ----------
// intro → raising → ready → drinking → lowering → done → (another pint) raising
const S = { mode: 'intro', t: 0, level: START, lift: 0, zoom: 0, rate: 0, pints: 0, held: false };
let best = null;
try { const v = parseInt(localStorage.getItem('atb-pints-l2'), 10); if (v > 0) best = v; } catch (e) { /* storage unavailable */ }
function showBest() {
  const txt = best ? `Best: ${best} pint${best === 1 ? '' : 's'}` : '';
  $('best-title').textContent = txt; $('best-final').textContent = txt;
}

function pour() {
  S.mode = 'raising'; S.level = START; S.held = false; S.pints++;
  S.rate = 0.13 + Math.random() * 0.06;                 // varies per pint, so counting seconds won't work
  $('title').classList.add('hidden'); $('complete').classList.add('hidden'); $('hint').classList.remove('hidden');
}

function result() {
  const off = S.level - TARGET, win = Math.abs(off) <= TOLERANCE;
  S.mode = 'done';
  $('head').textContent = win ? 'You split the G' : off < 0 ? 'Not far enough' : 'Too far';
  $('text').textContent = win ? `Perfect, on pint number ${S.pints}.`
    : Math.abs(off) < .06 ? 'So close. Try a fresh pint.' : 'Have another go with a fresh pint.';
  if (win) {
    if (best === null || S.pints < best) { best = S.pints; try { localStorage.setItem('atb-pints-l2', String(best)); } catch (e) { /* ignore */ } }
    S.pints = 0;                                        // start counting again after a win
    celebrate();
  }
  showBest();
  $('complete').classList.remove('hidden');
}

function celebrate() {
  for (let i = 0; i < 24; i++) {
    const el = document.createElement('span');
    el.className = 'float-heart'; el.textContent = '♥';
    el.style.left = `${(i * 37 + 10) % 100}%`; el.style.fontSize = `${24 + (i % 4) * 12}px`; el.style.animationDelay = `${i * 0.12}s`;
    $('popups').appendChild(el);
    setTimeout(() => el.remove(), 7000);
  }
}

// ---------- input ----------
function hold() {
  if (S.mode === 'raising' || S.mode === 'ready') S.held = true;
}
function letGo() {
  S.held = false;
  if (S.mode === 'drinking') { S.mode = 'lowering'; $('hint').classList.add('hidden'); }
}
window.addEventListener('pointerdown', (e) => { if (!e.target.closest('button, a')) hold(); });
for (const n of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(n, letGo);
window.addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || e.target.closest?.('button, a')) return;
  e.preventDefault();
  if (e.repeat) return;
  if (S.mode === 'intro') advanceTitle(); else hold();
});
window.addEventListener('keyup', (e) => { if (e.code === 'Space') letGo(); });
window.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());

// opening screens: the story first, then how to play
function advanceTitle() {
  if ($('intro').classList.contains('hidden')) { $('story').classList.add('hidden'); $('intro').classList.remove('hidden'); }
  else { document.activeElement?.blur(); pour(); }
}
$('title').addEventListener('click', (e) => { if (!e.target.closest('a')) advanceTitle(); });
$('again').addEventListener('click', () => { $('again').blur(); pour(); });

// ---------- loop ----------
const MOUTH = V(0, 1.615, -0.126), REST = V(-0.06, 1.27, -0.36);
const WIDE_AT = V(2.6, 1.55, -2.3), WIDE_LOOK = V(0, 1.1, -0.1);

function update(dt) {
  S.t += dt;
  if (S.mode === 'raising') {
    S.lift = Math.min(1, S.lift + dt / 1.6);
    if (S.lift === 1) S.mode = 'ready';
  }
  if (S.mode === 'ready' && S.held) S.mode = 'drinking';
  if (S.mode === 'drinking') S.level = Math.min(1, S.level + S.rate * dt);
  if (S.mode === 'lowering') {
    S.lift = Math.max(0, S.lift - dt / 0.9);
    if (S.lift === 0) result();
  }
  if (S.mode !== 'intro') S.zoom = Math.min(1, S.zoom + dt / 1.8);

  const k = ease(S.lift), tilt = pint.tiltFor(S.level) * k;
  pint.set(S.level, tilt, 1 - k);
  pint.group.position.lerpVectors(REST, MOUTH.clone().sub(pint.lip(tilt)), k);
  pint.group.updateMatrix();
  reach(V(-0.055, HEIGHT * 0.35, 0).applyMatrix4(pint.group.matrix));
  crowd.forEach((p) => animatePerson(p, S.t, 'idle'));

  // from across the garden to side-on and level with the glass; further back on tall screens
  const z = ease(S.zoom), back = Math.max(1, 1.15 / camera.aspect);
  const mid = V(0, HEIGHT / 2, 0).applyMatrix4(pint.group.matrix);
  const look = mid.clone().add(V(0, -0.09 * (1 - k), 0.05 * k));
  camera.position.lerpVectors(WIDE_AT.clone().sub(WIDE_LOOK).multiplyScalar(back).add(WIDE_LOOK), look.clone().add(V(0.72 * back, 0, 0)), z);
  camera.lookAt(WIDE_LOOK.clone().lerp(look, z));
}

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
const clock = new THREE.Clock();
function frame() {
  update(Math.min(clock.getDelta(), 0.05));
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
showBest(); resize(); update(0);
if (!params.has('test')) requestAnimationFrame(frame);

// handle for automated testing, as in main.js
window.__level2 = {
  S, TARGET, TOLERANCE, hold, letGo,
  render() { renderer.render(scene, camera); },
  sim(seconds) { for (let i = 0; i < Math.round(seconds * 60); i++) update(1 / 60); return { ...S }; },
};
