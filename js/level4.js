// Level 4: make an omelette. Drag the ingredients into the pan in the right order before time runs out.
import * as THREE from './three.module.js';
import { buildKitchen, makeBowl, makeLabel, makeWhisk, makePlate, inBowl, inPan, showWhisked, PAN, BOWL, SPOTS } from './kitchen.js';
import { celebrate } from './celebrate.js';
import * as sound from './sound.js';

// ---------- easy things to tweak ----------
const TIME = 35;                                 // seconds to make the omelette
const PENALTY = 3;                               // seconds lost for a mistake
const WHISK = 24;                                // how much whisking the eggs need (in bowl widths, roughly half)
// The recipe, in order. Ingredients in the same step can go in either way round; secs is how long to wait afterwards.
const RECIPE = [
  { items: ['butter'], secs: 5, wait: 'Melting the butter' },
  { items: ['onion', 'pepper'] },
  { items: ['eggs'] },
  { items: ['cheese'], secs: 5, wait: 'Melting the cheese' },
  { items: ['salt'] },
];
const NAMES = { butter: 'Butter', onion: 'Onions', pepper: 'Bell pepper', eggs: 'Eggs', cheese: 'Cheese', salt: 'Salt & pepper' };
const ICONS = { butter: '🧈', onion: '🧅', pepper: '🫑', eggs: '🥚', cheese: '🧀', salt: '🧂' };
const IDS = Object.keys(NAMES);

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
$('game').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 40);
camera.position.set(0, 3.5, 3.1); camera.lookAt(0, 0, 0.02);
const pan = buildKitchen(scene);
const plate = makePlate(); plate.position.set(PAN.x, 0.12, PAN.z); plate.visible = false; scene.add(plate);
const whisk = makeWhisk(); whisk.visible = false; whisk.rotation.z = -0.35; scene.add(whisk);

const COLOURS = ['#ef476f', '#118ab2', '#8e4fc9', '#ff9f43', '#2a9d8f', '#e9c46a'];
const bowls = IDS.map((id, i) => {
  const group = makeBowl(COLOURS[i]), food = inBowl[id](), label = makeLabel(NAMES[id]);
  group.add(food, label); scene.add(group);
  return { id, group, food, label, home: new THREE.Vector3(), used: false, pour: -1 };
});
const bowlOf = (id) => bowls.find((b) => b.id === id);
const cooked = {};
for (const id of IDS) { const f = inPan[id](); f.visible = false; pan.add(f); cooked[id] = { food: f, k: 0 }; }

// ---------- state ----------
// intro → cook → serve → done
const S = { mode: 'intro', t: 0, left: TIME, step: 0, added: [], wait: 0, whisked: 0, serve: 0, mistakes: 0 };
let drag = null, best = null, said = '';
try { const v = parseFloat(localStorage.getItem('atb-time-l4')); if (v > 0) best = v; } catch (e) { /* storage unavailable */ }
function showBest() {
  const txt = best !== null ? `Best time: ${best.toFixed(1)} seconds` : '';
  $('best-title').textContent = txt; $('best-final').textContent = txt;
}
function say(text) { if (text !== said) { said = text; $('hint').textContent = text; $('hint').classList.toggle('hidden', !text); } }
function showAdded() {
  $('kicks').replaceChildren(...IDS.map((_, i) => {
    const el = document.createElement('span'), id = S.added[i];
    el.className = id ? 'goal' : 'todo'; el.textContent = id ? ICONS[id] : '';
    return el;
  }));
}
function popup(text, cls = '') {
  const el = document.createElement('div');
  el.className = 'popup ' + cls; el.textContent = text;
  $('popups').appendChild(el); setTimeout(() => el.remove(), 950);
}

function layOut() {                              // the bowls swap places every game
  const spots = [...SPOTS];
  for (let i = spots.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [spots[i], spots[j]] = [spots[j], spots[i]]; }
  bowls.forEach((b, i) => {
    b.home.set(spots[i][0], 0, spots[i][1]); b.used = false; b.pour = -1;
    b.group.position.copy(b.home); b.group.rotation.set(0, 0, 0); b.food.visible = b.label.visible = true;
  });
}
function start() {
  sound.unlock();
  Object.assign(S, { mode: 'cook', left: TIME, step: 0, added: [], wait: 0, whisked: 0, serve: 0, mistakes: 0 });
  drag = null; layOut(); showWhisked(bowlOf('eggs').food, 0);
  for (const c of Object.values(cooked)) { c.k = 0; c.food.visible = false; }
  pan.visible = true; plate.visible = false;
  $('title').classList.add('hidden'); $('complete').classList.add('hidden'); $('hud').classList.remove('hidden');
  showAdded();
}
function finish(win) {
  S.mode = 'done'; drag = null; whisk.visible = false; say('');
  const took = TIME - S.left;
  if (win && (best === null || took < best)) { best = took; try { localStorage.setItem('atb-time-l4', took.toFixed(2)); } catch (e) { /* ignore */ } }
  $('head').textContent = win ? 'Order up!' : "Time's up!";
  $('text').textContent = win ? `A perfect omelette in ${took.toFixed(1)} seconds${S.mistakes ? '' : ', without a single mistake'}.` : 'The omelette never made it to the plate. Have another go.';
  showBest();
  $('hud').classList.add('hidden'); $('complete').classList.remove('hidden');
  if (win) celebrate();
}

// ---------- cooking ----------
const list = (ids) => ids.map((id) => NAMES[id].toLowerCase()).join(' or ');
function mistake(text) {
  S.mistakes++; S.left = Math.max(0, S.left - PENALTY);
  popup(`${text} -${PENALTY}s`); sound.thud();
}
// try to tip a bowl into the pan; returns true if it went in
function add(id) {
  const step = RECIPE[S.step], b = bowlOf(id);
  if (S.mode !== 'cook' || b.used) return false;
  if (S.wait > 0) { mistake('Too soon!'); return false; }
  if (!step.items.includes(id)) { mistake(`${list(step.items.filter((i) => !S.added.includes(i)))} first!`.replace(/^./, (c) => c.toUpperCase())); return false; }
  b.used = true; b.pour = 0; b.label.visible = false; S.added.push(id); showAdded(); sound.chime(); sound.sizzle();
  if (step.items.every((i) => S.added.includes(i))) {
    S.wait = step.secs || 0; S.step++;
    if (S.step === RECIPE.length) { S.mode = 'serve'; S.serve = 1.6; }
  }
  return true;
}
function stir(amount) {
  if (S.whisked >= 1) return;
  S.whisked = Math.min(1, S.whisked + amount / WHISK);
  showWhisked(bowlOf('eggs').food, S.whisked);
  if (S.whisked === 1) { popup('Whisked!', 'heart'); sound.chime(); }
}

// ---------- input ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), v = new THREE.Vector3();
function onPlane(x, y, height, out) {            // the point under the finger, at a height above the worktop
  ndc.set(x / window.innerWidth * 2 - 1, 1 - y / window.innerHeight * 2); ray.setFromCamera(ndc, camera);
  const { origin: o, direction: d } = ray.ray;
  return out.copy(o).addScaledVector(d, (height - o.y) / d.y);
}
function onScreen(b) {
  const px = (x, y, z) => { v.set(x, y, z).project(camera); return [(v.x + 1) / 2 * window.innerWidth, (1 - v.y) / 2 * window.innerHeight]; };
  const [x, y] = px(b.home.x, 0.25, b.home.z), [x2] = px(b.home.x + BOWL, 0.25, b.home.z);
  return { x, y, r: x2 - x };
}
window.addEventListener('pointerdown', (e) => {
  if (S.mode !== 'cook' || drag || e.target.closest('button, a')) return;
  let near = null, dist = 1.35;
  for (const b of bowls) {
    if (b.used) continue;
    const s = onScreen(b), d = Math.hypot(e.clientX - s.x, e.clientY - s.y) / s.r;
    if (d < dist) { dist = d; near = b; }
  }
  if (near) drag = { id: e.pointerId, bowl: near, x: e.clientX, y: e.clientY, whisking: near.id === 'eggs' && S.whisked < 1 };
});
window.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (drag.whisking) {
    const s = onScreen(drag.bowl);
    if (Math.hypot(e.clientX - s.x, e.clientY - s.y) < s.r * 1.8) stir(Math.min(1.5, Math.hypot(e.clientX - drag.x, e.clientY - drag.y) / s.r));
  }
  drag.x = e.clientX; drag.y = e.clientY;
});
window.addEventListener('pointerup', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const { bowl, whisking } = drag; drag = null;
  const p = onPlane(e.clientX, e.clientY, 0.2, v), overPan = Math.hypot(p.x - PAN.x, p.z - PAN.z) < PAN.r * 1.15;
  if (!overPan) return;
  if (whisking) { if (S.whisked < 1 && S.mode === 'cook') popup('Whisk the eggs first!', 'slip'); } else add(bowl.id);
});
window.addEventListener('pointercancel', () => { drag = null; });
window.addEventListener('blur', () => { drag = null; });
window.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());

// opening screens: the story first, then the recipe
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
const to = new THREE.Vector3();
function update(dt) {
  S.t += dt;
  if (S.mode === 'cook') {
    S.left = Math.max(0, S.left - dt); S.wait = Math.max(0, S.wait - dt);
    if (S.left === 0) finish(false);
    else if (S.wait > 0) say(`${RECIPE[S.step - 1].wait}... ${Math.ceil(S.wait)}`);
    else if (drag?.whisking && S.whisked < 1) say(`Whisk! ${Math.round(S.whisked * 100)}%`);
    else say(S.added.length ? '' : 'Drag the first ingredient into the pan');
  } else if (S.mode === 'serve') {
    say('');
    if ((S.serve -= dt) <= 0) { pan.visible = false; plate.visible = true; finish(true); }
  }
  $('clock').textContent = `${S.left.toFixed(1)}s`;
  $('clock').classList.toggle('hurry', S.mode === 'cook' && S.left < 10);

  for (const b of bowls) {
    if (b.pour >= 0) {                           // tip it over the pan, then go home empty
      b.pour += dt / 0.7;
      const over = Math.sin(clamp(b.pour * 1.6, 0, 1) * Math.PI);
      to.set(PAN.x + Math.sign(b.home.x) * 0.75, 0.75, PAN.z);
      if (b.pour < 0.6) { b.group.position.lerp(to, 1 - Math.exp(-dt * 18)); b.group.rotation.z = Math.sign(b.home.x) * over * 1.5; }
      if (b.pour > 0.3 && b.food.visible) { b.food.visible = false; cooked[b.id].food.visible = true; }
      if (b.pour >= 0.6) b.group.rotation.z = 0;
      if (b.pour > 1.6) b.pour = -1;
    }
    if (b.pour < 0 || b.pour >= 0.6) {
      const held = drag && drag.bowl === b && !drag.whisking;
      if (held) onPlane(drag.x, drag.y, 0.45, to); else to.copy(b.home);
      b.group.position.lerp(to, 1 - Math.exp(-dt * (held ? 30 : 12)));
    }
  }
  whisk.visible = S.mode === 'cook' && !!drag?.whisking && S.whisked < 1;
  if (whisk.visible) {
    const h = drag.bowl.home; onPlane(drag.x, drag.y, 0.28, to).sub(h).setY(0).clampLength(0, 0.2);
    whisk.position.set(h.x + to.x, 0.2, h.z + to.z); whisk.rotation.y = S.t * 12;
  }

  for (const [id, c] of Object.entries(cooked)) {
    if (!c.food.visible) continue;
    const step = RECIPE.find((s) => s.items.includes(id));
    c.k = Math.min(1, c.k + dt / (step.secs || 0.6)); c.food.userData.grow?.(c.k);
  }
  if (S.mode === 'cook' || S.mode === 'serve') pan.position.x = PAN.x + (S.added.length ? Math.sin(S.t * 31) * 0.003 : 0);
}

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = Math.max(45, THREE.MathUtils.radToDeg(2 * Math.atan(0.56 / camera.aspect)));   // keep every bowl in view on tall screens
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
const clock = new THREE.Clock();
function frame() {
  update(Math.min(clock.getDelta(), 0.05));
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
layOut(); showBest(); showAdded(); resize(); update(0);
if (!params.has('test')) requestAnimationFrame(frame);

// handle for automated testing, as in main.js
window.__level4 = {
  S, start, add, stir, bowls, onScreen, renderer,
  panOnScreen() { v.set(PAN.x, 0.2, PAN.z).project(camera); return { x: (v.x + 1) / 2 * window.innerWidth, y: (1 - v.y) / 2 * window.innerHeight }; },
  render() { renderer.render(scene, camera); },
  sim(seconds) { for (let i = 0; i < Math.round(seconds * 60); i++) update(1 / 60); return { ...S }; },
};
