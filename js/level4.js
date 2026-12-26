// Level 4: sausage stew and potato scones. Drag the ingredients in, in the right order, then fry the scones before time runs out.
import * as THREE from './three.module.js';
import { buildKitchen, makeBowl, makeLabel, makeMasher, makeServing, makeDough, makeScones, inBowl, inDish, showMashed, PAN, BOWL, SPOTS } from './kitchen.js';
import { celebrate } from './celebrate.js';
import * as sound from './sound.js';

// ---------- easy things to tweak ----------
const TIME = 50;                                 // seconds to cook both dishes
const PENALTY = 3;                               // seconds lost for a mistake
const MASH = 24;                                 // how much mashing the potatoes need (in bowl widths, roughly half)
const FRY = 4;                                   // seconds each side of the scones takes
// The recipe, in order. Ingredients in the same step can go in either way round; secs is how long to wait afterwards.
const RECIPE = [
  { dish: 'stew', items: ['sausage'], secs: 5, wait: 'Browning the sausages' },
  { dish: 'stew', items: ['onion', 'garlic'] },
  { dish: 'stew', items: ['tomato', 'beans'] },
  { dish: 'stew', items: ['spice'], secs: 5, wait: 'Simmering the stew' },
  { dish: 'scones', items: ['potato'] },
  { dish: 'scones', items: ['flour', 'butter'], secs: 2, wait: 'Making the dough' },
];
const NAMES = { sausage: 'Sausages', onion: 'Onion', garlic: 'Garlic', tomato: 'Tomatoes', beans: 'Beans', spice: 'Spices & stock', potato: 'Potatoes', flour: 'Flour', butter: 'Butter' };
const ICONS = { sausage: '🌭', onion: '🧅', garlic: '🧄', tomato: '🍅', beans: '🫘', spice: '🌶️', potato: '🥔', flour: '🌾', butter: '🧈' };
const IDS = Object.keys(NAMES);
const stepOf = (id) => RECIPE.find((s) => s.items.includes(id));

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
const { pot, mixing, griddle, bubbles } = buildKitchen(scene);
const serving = makeServing(); serving.position.set(PAN.x, 0.1, PAN.z); scene.add(serving);
const dough = makeDough(); mixing.add(dough);
let scones = null;                               // made fresh each game, as they brown
const masher = makeMasher(); masher.visible = false; scene.add(masher);

const COLOURS = ['#ef476f', '#118ab2', '#8e4fc9', '#ff9f43', '#2a9d8f', '#e9c46a', '#118ab2', '#ef476f', '#2a9d8f'];
const bowls = IDS.map((id, i) => {
  const group = makeBowl(COLOURS[i]), food = inBowl[id](), label = makeLabel(NAMES[id]);
  group.add(food, label); scene.add(group);
  return { id, group, food, label, home: new THREE.Vector3(), used: false, pour: -1 };
});
const bowlOf = (id) => bowls.find((b) => b.id === id);
const cooked = {};
for (const id of IDS) { const f = inDish[id](); f.visible = false; (stepOf(id).dish === 'stew' ? pot : mixing).add(f); cooked[id] = { food: f, k: 0 }; }

// ---------- state ----------
// intro → cook (the stew, then the scone dough) → fry → done
const S = { mode: 'intro', t: 0, left: TIME, dish: 'stew', step: 0, added: [], wait: 0, mashed: 0, flipped: false, flip: 0, mistakes: 0 };
let drag = null, best = null, said = '';
try { const v = parseFloat(localStorage.getItem('atb-time-l4-stew')); if (v > 0) best = v; } catch (e) { /* storage unavailable */ }
function showBest() {
  const txt = best !== null ? `Best time: ${best.toFixed(1)} seconds` : '';
  $('best-title').textContent = txt; $('best-final').textContent = txt;
  for (const id of ['skip', 'next']) $(id).classList.toggle('hidden', best === null);   // level 5 opens once you've won
}
function say(text) { if (text !== said) { said = text; $('hint').textContent = text; $('hint').classList.toggle('hidden', !text); } }
function showAdded() {
  const inThis = (id) => stepOf(id).dish === S.dish, done = S.added.filter(inThis);
  $('kicks').replaceChildren(...IDS.filter(inThis).map((_, i) => {
    const el = document.createElement('span'), id = done[i];
    el.className = id ? 'goal' : 'todo'; el.textContent = id ? ICONS[id] : '';
    return el;
  }));
}
function popup(text, cls = '') {
  const el = document.createElement('div');
  el.className = 'popup ' + cls; el.textContent = text;
  $('popups').appendChild(el); setTimeout(() => el.remove(), 950);
}

function show(thing) { for (const v of [pot, mixing, griddle, serving]) v.visible = v === thing; }
function setDish(dish) {                         // put out the bowls for a dish, in different places every game
  S.dish = dish; drag = null;
  const spots = dish === 'stew' ? [...SPOTS] : [SPOTS[1], SPOTS[4], SPOTS[5]];
  for (let i = spots.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [spots[i], spots[j]] = [spots[j], spots[i]]; }
  for (const b of bowls) {
    b.group.visible = stepOf(b.id).dish === dish; b.used = !b.group.visible; b.pour = -1;
    if (b.used) continue;
    const [x, z] = spots.pop();
    b.home.set(x, 0, z); b.group.position.copy(b.home); b.group.rotation.set(0, 0, 0); b.food.visible = b.label.visible = true;
  }
  show(dish === 'stew' ? pot : mixing); showAdded();
}
function fry() {
  S.mode = 'fry'; S.wait = FRY; S.flipped = false; S.flip = 0; drag = null;
  for (const b of bowls) b.group.visible = false;
  show(griddle); sound.sizzle();
}
function reset() {
  Object.assign(S, { left: TIME, step: 0, added: [], wait: 0, mashed: 0, flipped: false, flip: 0, mistakes: 0 });
  showMashed(bowlOf('potato').food, 0); dough.visible = false;
  for (const c of Object.values(cooked)) { c.k = 0; c.food.visible = false; c.food.scale.setScalar(1); }
  if (scones) griddle.remove(scones);
  scones = makeScones(); griddle.add(scones);
  setDish('stew');
}
function start() {
  sound.unlock(); reset(); S.mode = 'cook';
  $('title').classList.add('hidden'); $('complete').classList.add('hidden'); $('hud').classList.remove('hidden');
}
function finish(win) {
  S.mode = 'done'; drag = null; masher.visible = false; say('');
  const took = TIME - S.left;
  if (win) show(serving);
  if (win && (best === null || took < best)) { best = took; try { localStorage.setItem('atb-time-l4-stew', took.toFixed(2)); } catch (e) { /* ignore */ } }
  $('head').textContent = win ? 'Wifey material!' : "Time's up!";
  $('text').textContent = win ? `Sausage stew and potato scones in ${took.toFixed(1)} seconds${S.mistakes ? '' : ', without a single mistake'}.` : 'Dinner never made it to the table. Have another go.';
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
// try to tip a bowl in; returns true if it went in
function add(id) {
  const step = RECIPE[S.step], b = bowlOf(id);
  if (S.mode !== 'cook' || b.used) return false;
  if (S.wait > 0) { mistake('Too soon!'); return false; }
  if (!step.items.includes(id)) { mistake(`${list(step.items.filter((i) => !S.added.includes(i)))} first!`.replace(/^./, (c) => c.toUpperCase())); return false; }
  b.used = true; b.pour = 0; b.label.visible = false; S.added.push(id); showAdded(); sound.chime(); sound.sizzle();
  if (step.items.every((i) => S.added.includes(i))) {
    S.wait = step.secs || 0; S.step++;
  }
  return true;
}
function mash(amount) {
  if (S.mashed >= 1) return;
  S.mashed = Math.min(1, S.mashed + amount / MASH);
  showMashed(bowlOf('potato').food, S.mashed);
  if (S.mashed === 1) { popup('Mashed!', 'heart'); sound.chime(); }
}
function flipScones() {
  if (S.mode !== 'fry' || S.flipped) return;
  if (S.wait > 0) { popup('Not golden yet!', 'slip'); return; }
  S.flipped = true; S.wait = FRY; sound.sizzle();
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
function overPan(e) { const p = onPlane(e.clientX, e.clientY, 0.2, v); return Math.hypot(p.x - PAN.x, p.z - PAN.z) < PAN.r * 1.15; }
window.addEventListener('pointerdown', (e) => {
  if (drag || e.target.closest('button, a')) return;
  if (S.mode === 'fry' && overPan(e)) flipScones();
  if (S.mode !== 'cook') return;
  let near = null, dist = 1.35;
  for (const b of bowls) {
    if (b.used) continue;
    const s = onScreen(b), d = Math.hypot(e.clientX - s.x, e.clientY - s.y) / s.r;
    if (d < dist) { dist = d; near = b; }
  }
  if (near) drag = { id: e.pointerId, bowl: near, x: e.clientX, y: e.clientY, mashing: near.id === 'potato' && S.mashed < 1 };
});
window.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (drag.mashing) {
    const s = onScreen(drag.bowl);
    if (Math.hypot(e.clientX - s.x, e.clientY - s.y) < s.r * 1.8) mash(Math.min(1.5, Math.hypot(e.clientX - drag.x, e.clientY - drag.y) / s.r));
  }
  drag.x = e.clientX; drag.y = e.clientY;
});
window.addEventListener('pointerup', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const { bowl, mashing } = drag; drag = null;
  if (!overPan(e)) return;
  if (mashing) { if (S.mashed < 1 && S.mode === 'cook') popup('Mash the potatoes first!', 'slip'); } else add(bowl.id);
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
  if (S.mode === 'cook' || S.mode === 'fry') {
    S.left = Math.max(0, S.left - dt); S.wait = Math.max(0, S.wait - dt);
    if (S.left === 0) finish(false);
    else if (S.wait > 0) say(`${S.mode === 'cook' ? RECIPE[S.step - 1].wait : S.flipped ? 'Frying the other side' : 'Frying the scones'}... ${Math.ceil(S.wait)}`);
    else if (S.mode === 'fry') { if (S.flipped) finish(true); else say('Golden! Tap the scones to flip them'); }
    else if (S.step === RECIPE.length) fry();
    else if (RECIPE[S.step].dish !== S.dish) { setDish(RECIPE[S.step].dish); popup('Stew done! Now the scones', 'heart'); sound.chime(); }
    else if (drag?.mashing && S.mashed < 1) say(`Mash! ${Math.round(S.mashed * 100)}%`);
    else say(S.added.length === 0 ? 'Drag the first ingredient into the pot' : S.added.length === 6 ? 'Now make the scone dough' : '');
  }
  $('clock').textContent = `${S.left.toFixed(1)}s`;
  $('clock').classList.toggle('hurry', S.mode !== 'done' && S.left < 10);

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
      const held = drag && drag.bowl === b && !drag.mashing;
      if (held) onPlane(drag.x, drag.y, 0.45, to); else to.copy(b.home);
      b.group.position.lerp(to, 1 - Math.exp(-dt * (held ? 30 : 12)));
    }
  }
  masher.visible = S.mode === 'cook' && !!drag?.mashing && S.mashed < 1;
  if (masher.visible) {
    const h = drag.bowl.home; onPlane(drag.x, drag.y, 0.28, to).sub(h).setY(0).clampLength(0, 0.2);
    masher.position.set(h.x + to.x, 0.16 + Math.abs(Math.sin(S.t * 14)) * 0.1, h.z + to.z);
  }

  for (const [id, c] of Object.entries(cooked)) {
    if (!c.food.visible) continue;
    c.k = Math.min(1, c.k + dt / (stepOf(id).secs || 0.6)); c.food.userData.grow?.(c.k);
  }
  bubbles.visible = S.added.includes('tomato');
  bubbles.children.forEach((b, i) => b.scale.setScalar(Math.max(0.01, Math.sin(S.t * 5 + i * 1.7)) * (S.added.includes('spice') ? 1 : 0.5)));
  if (S.dish === 'scones' && S.step === RECIPE.length && S.mode === 'cook' && S.wait < 1) {   // it all comes together
    for (const id of ['potato', 'flour', 'butter']) cooked[id].food.visible = false;
    dough.visible = true;
  }
  if (S.flipped && S.flip < 1) { S.flip = Math.min(1, S.flip + dt / 0.5); scones.userData.turn(S.flip); }
  pot.position.x = PAN.x + (S.mode === 'cook' && S.added.length ? Math.sin(S.t * 31) * 0.003 : 0);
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
reset(); showBest(); resize(); update(0);
if (!params.has('test')) requestAnimationFrame(frame);

// handle for automated testing, as in main.js
window.__level4 = {
  S, start, add, mash, flipScones, bowls, onScreen, renderer,
  panOnScreen() { v.set(PAN.x, 0.2, PAN.z).project(camera); return { x: (v.x + 1) / 2 * window.innerWidth, y: (1 - v.y) / 2 * window.innerHeight }; },
  render() { renderer.render(scene, camera); },
  sim(seconds) { for (let i = 0; i < Math.round(seconds * 60); i++) update(1 / 60); return { ...S }; },
};
