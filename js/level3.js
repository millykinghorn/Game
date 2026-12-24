// Level 3: a penalty shoot-out. Pull back and let go (or swipe towards the goal) to shoot past the keeper.
import * as THREE from './three.module.js';
import { makeCharacter2, danceCharacter2, makePerson, animatePerson } from './world.js';
import { buildStadium, makeBall, GOAL, BALL } from './stadium.js';
import { celebrate } from './celebrate.js';
import * as sound from './sound.js';

// ---------- easy things to tweak ----------
const KICKS = 5, TO_WIN = 3;
const KEEPER = {
  range: 1.6,                                   // how far each side of the middle he wanders, in metres
  pace: 1.3, paceUp: 0.4,                       // how quickly he wanders, and how much quicker after each kick
  react: 0.16, run: 3.0, dive: 1.3,             // seconds before he dives, metres a second, how far he leans (radians)
};

const HEADACHE = { after: 2, blur: 3, sway: 0.3, tilt: 0.045 };   // goals before it hits; blur in pixels, sway in metres, tilt in radians

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
$('game').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 90);
const crowd = buildStadium(scene);

const ball = makeBall(); scene.add(ball);
const shadow = new THREE.Mesh(new THREE.CircleGeometry(BALL, 14), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.3, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2; scene.add(shadow);

// the keeper leans over as a whole (outer group) while facing the kicker (inner person)
const keeper = new THREE.Group(); scene.add(keeper);
const goalie = makePerson({ top: '#d9ff3f', legs: '#1b263b', height: 1.85, drink: false });
goalie.rotation.y = Math.PI; keeper.add(goalie);
const KEEPER_D = GOAL.d - 0.35, REACH = 2.1, HANDS = 0.24;

// the girlie, cheering you on from beside the goal
const her = makeCharacter2({ hair: '#f0b428', shirt: '#d3202f', jeans: '#3565a8' }); her.position.set(-5.1, 0, -(GOAL.d - 1.6)); her.rotation.y = Math.PI - 0.35; scene.add(her);
her.traverse((o) => { if (o.isLight || o.isSprite) o.visible = false; });

const dots = Array.from({ length: 9 }, (_, i) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.06 + i * 0.004, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff2f8f', transparent: true, opacity: 1 - i * 0.07 }));
  m.visible = false; scene.add(m); return m;
});

// ---------- state ----------
// intro → aim → flight → after → (next kick) aim ... → done; the headache pop-up is a pause before the next kick
const S = { mode: 'intro', t: 0, phase: 0, kick: 0, goals: 0, marks: [], shot: null, ft: 0, wait: 0, kx: 0, lean: 0, cheer: 0, ache: false, haze: 0 };
const vel = new THREE.Vector3();
let drag = null, best = null;
try { const v = parseInt(localStorage.getItem('atb-goals-l3'), 10); if (v >= 0) best = v; } catch (e) { /* storage unavailable */ }
function showBest() {
  const txt = best !== null ? `Best: ${best} / ${KICKS}` : '';
  $('best-title').textContent = txt; $('best-final').textContent = txt;
  for (const id of ['skip', 'next']) $(id).classList.toggle('hidden', !(best >= TO_WIN));   // level 4 opens once you've won
}
function showMarks() {
  $('kicks').replaceChildren(...Array.from({ length: KICKS }, (_, i) => {
    const el = document.createElement('span');
    el.className = S.marks[i] === undefined ? 'todo' : S.marks[i] ? 'goal' : 'miss';
    el.textContent = S.marks[i] === undefined ? '' : S.marks[i] ? '⚽' : '✕';
    return el;
  }));
}

function placeBall() {
  S.mode = 'aim'; S.shot = null; S.lean = 0; vel.set(0, 0, 0);
  ball.position.set(0, BALL, 0); ball.rotation.set(0.3, 0.4, 0);
}
function start() {
  sound.unlock();
  Object.assign(S, { kick: 0, goals: 0, marks: [], cheer: 0, ache: false });
  $('title').classList.add('hidden'); $('complete').classList.add('hidden');
  $('hud').classList.remove('hidden'); $('hint').classList.remove('hidden');
  showMarks(); placeBall();
}
function headache() {
  S.mode = 'headache'; S.ache = true;
  $('headache').classList.remove('hidden');
}
function finish() {
  S.mode = 'done'; S.ache = false;
  const win = S.goals >= TO_WIN, record = best === null || S.goals > best;
  if (record) { best = S.goals; try { localStorage.setItem('atb-goals-l3', String(best)); } catch (e) { /* ignore */ } }
  $('head').textContent = win ? 'What a shootout!' : 'Still hungover';
  $('text').textContent = `You scored ${S.goals} out of ${KICKS}.${win ? '' : ` Score ${TO_WIN} to win.`}`;
  showBest();
  $('hud').classList.add('hidden'); $('complete').classList.remove('hidden');
  if (win) celebrate();
}

// ---------- shooting ----------
// turn a drag (in pixels) into a shot; sideways aims, further goes higher and harder
function aim(dx, dy) {
  if (Math.abs(dy) < 20) return null;           // too small: treat it as a change of mind
  const way = dy > 0 ? -1 : 1;                  // pulling back aims the opposite way, swiping forwards goes with your finger
  const power = clamp(Math.abs(dy) / (window.innerHeight * 0.32), 0, 1.2);
  return {
    x: clamp(way * dx / (Math.min(window.innerWidth, window.innerHeight) * 0.3) * 4, -6.5, 6.5),
    y: BALL + power * 2.9,
    time: 0.95 - power * 0.28,
  };
}
const GRAVITY = 9.8;
function along(shot, t, out) {                  // where the ball is t seconds after the kick
  const k = t / shot.time, vy = (shot.y - BALL) / shot.time + GRAVITY * shot.time / 2;
  return out.set(shot.x * k, Math.max(BALL, BALL + vy * t - GRAVITY * t * t / 2), -GOAL.d * k);
}
function shoot(shot) {
  S.shot = shot; S.ft = 0; S.mode = 'flight'; S.kick++;
  $('hint').classList.add('hidden'); sound.thud();
}

function popup(text, cls = '') {
  const el = document.createElement('div');
  el.className = 'popup ' + cls; el.textContent = text;
  $('popups').appendChild(el); setTimeout(() => el.remove(), 950);
}

// is the ball touching him, treating him as a line from his feet to his hands?
function saved(p) {
  const ux = Math.sin(S.lean), uy = Math.cos(S.lean), dx = p.x - S.kx, dy = p.y - keeper.position.y;
  const along = clamp(dx * ux + dy * uy, 0, REACH);
  return Math.hypot(dx - along * ux, dy - along * uy) < HANDS + BALL;
}
function settle(result) {
  const goal = result === 'goal';
  S.marks.push(goal); showMarks(); S.mode = 'after'; S.wait = 1.7;
  if (goal) { S.goals++; S.cheer = 1.7; sound.chime(); }
  popup({ goal: 'GOAL!', saved: 'Saved!', post: 'Off the post!', over: 'Over the bar!', wide: 'Wide!' }[result], goal ? 'heart' : '');
}

// ---------- input ----------
window.addEventListener('pointerdown', (e) => {
  if (S.mode !== 'aim' || drag || e.target.closest('button, a')) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, shot: null };
});
window.addEventListener('pointermove', (e) => { if (drag && e.pointerId === drag.id) drag.shot = aim(e.clientX - drag.x, e.clientY - drag.y); });
window.addEventListener('pointerup', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const shot = aim(e.clientX - drag.x, e.clientY - drag.y); drag = null;
  if (shot && S.mode === 'aim') shoot(shot);
});
window.addEventListener('pointercancel', () => { drag = null; });
window.addEventListener('blur', () => { drag = null; });
window.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());

// opening screens: the story first, then how to play
function advanceTitle() {
  if ($('intro').classList.contains('hidden')) { $('story').classList.add('hidden'); $('intro').classList.remove('hidden'); }
  else start();
}
$('title').addEventListener('click', (e) => { if (!e.target.closest('a')) advanceTitle(); });
$('again').addEventListener('click', start);
$('carry-on').addEventListener('click', () => { $('headache').classList.add('hidden'); placeBall(); });
function showMute(m) { $('mute').textContent = m ? '🔇' : '🔊'; $('mute').setAttribute('aria-label', m ? 'Turn sound on' : 'Turn sound off'); }
showMute(sound.isMuted());
$('mute').addEventListener('click', () => { showMute(sound.toggleMute()); $('mute').blur(); });

// ---------- loop ----------
const was = new THREE.Vector3(), spin = new THREE.Vector3();
function updateBall(dt) {
  was.copy(ball.position);
  if (S.mode === 'flight') {
    S.ft += dt;
    const p = along(S.shot, S.ft, ball.position);
    vel.copy(p).sub(was).divideScalar(dt || 1);
    if (was.z > -KEEPER_D && p.z <= -KEEPER_D && saved(p)) {
      vel.set((p.x - S.kx) * 2.5, 2, 4); settle('saved');
    } else if (p.z <= -GOAL.d) {
      const { half, height, post } = GOAL, side = Math.abs(p.x);
      if (side < half - BALL * 0.5 && p.y < height - BALL * 0.5) settle('goal');
      else if (side < half + post * 2 + BALL * 0.5 && p.y < height + post * 2 + BALL * 0.5) { vel.set(-p.x * 0.5, 1, 5); settle('post'); }
      else settle(side < half ? 'over' : 'wide');
    }
  } else if (S.mode === 'after') {
    const p = ball.position;
    vel.y -= GRAVITY * dt; p.addScaledVector(vel, dt);
    if (p.y < BALL) { p.y = BALL; vel.y = Math.abs(vel.y) * 0.45; vel.x *= 0.8; vel.z *= 0.8; }
    if (S.marks[S.marks.length - 1]) {            // caught by the net
      const lim = GOAL.half - BALL;
      if (p.z < -(GOAL.d + 1.5)) { p.z = -(GOAL.d + 1.5); vel.z = 0; vel.x *= 0.3; }
      p.x = clamp(p.x, -lim, lim); p.y = Math.min(p.y, GOAL.height - BALL);
    } else if (p.z < -(GOAL.d + 3.8)) { p.z = -(GOAL.d + 3.8); vel.z = Math.abs(vel.z) * 0.2; }   // off the boards
  }
  spin.set(ball.position.z - was.z, 0, was.x - ball.position.x);
  const turn = spin.length() / BALL;
  if (turn > 0) ball.rotateOnWorldAxis(spin.normalize(), turn);
  shadow.position.set(ball.position.x, 0.012, ball.position.z);
}

function updateKeeper(dt) {
  if (S.mode === 'flight') {
    if (S.ft > KEEPER.react) {
      const gap = S.shot.x - S.kx, k = clamp((S.ft - KEEPER.react) / (S.shot.time - KEEPER.react), 0, 1);
      S.kx += clamp(gap, -KEEPER.run * dt, KEEPER.run * dt);
      S.lean = clamp(gap / 1.6, -1, 1) * KEEPER.dive * k;
    }
  } else if (S.mode !== 'after') {
    S.phase += dt * (KEEPER.pace + KEEPER.paceUp * S.kick);
    const to = Math.sin(S.phase) * KEEPER.range;  // glide back to his wandering after a dive
    S.kx += (to - S.kx) * (1 - Math.exp(-dt * 12));
  }
  keeper.position.set(S.kx, Math.abs(S.lean) * 0.25, -KEEPER_D);
  keeper.rotation.z = -S.lean;
  const u = goalie.userData, diving = S.mode === 'flight' ? clamp(S.ft / KEEPER.react, 0, 1) : S.mode === 'after' ? 1 : 0;
  if (diving) { u.arms[0].rotation.z = -1.9 - diving; u.arms[1].rotation.z = 1.9 + diving; u.body.rotation.z = 0; }
  else animatePerson(goalie, S.t, 'dance', 0.6);
}

const spot = new THREE.Vector3();
function update(dt) {
  S.t += dt;
  updateKeeper(dt); updateBall(dt);
  if (S.mode === 'after' && (S.wait -= dt) <= 0) { if (S.kick >= KICKS) finish(); else if (S.goals >= HEADACHE.after && !S.ache) headache(); else placeBall(); }

  const shot = S.mode === 'aim' && drag ? drag.shot : null;
  dots.forEach((m, i) => {
    m.visible = !!shot;
    if (shot) m.position.copy(along(shot, shot.time * (i + 1) * 0.065, spot));
  });

  S.cheer = Math.max(0, S.cheer - dt);
  crowd.position.y = S.cheer > 0 ? Math.abs(Math.sin(S.t * 11)) * 0.22 : 0;
  danceCharacter2(her, S.t);
  if (S.cheer === 0) { const [l, r] = her.userData.arms; l.rotation.set(0, 0, -0.15); r.rotation.set(0, 0, 0.15); }

  // a gentle sway for the hangover, much worse (and blurry) once the headache hits
  S.haze += ((S.ache ? 1 : 0) - S.haze) * (1 - Math.exp(-dt * 2));
  const blur = S.haze * HEADACHE.blur * (0.75 + 0.25 * Math.sin(S.t * 1.7));
  renderer.domElement.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : '';
  renderer.domElement.style.transform = blur > 0.05 ? 'scale(1.03)' : '';   // keeps the soft edges off screen
  camera.position.set(Math.sin(S.t * 0.7) * 0.1 + Math.sin(S.t * 1.2) * HEADACHE.sway * S.haze, 1.75 + Math.sin(S.t * 1.1) * 0.04, 5.2);
  camera.lookAt(0, 0.45, -GOAL.d);
  camera.rotateZ(Math.sin(S.t * 0.5) * 0.012 + Math.sin(S.t * 0.9) * HEADACHE.tilt * S.haze);
}

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = Math.max(40, THREE.MathUtils.radToDeg(2 * Math.atan(0.36 / camera.aspect)));   // keep the whole goal in view on tall screens
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
const clock = new THREE.Clock();
function frame() {
  update(Math.min(clock.getDelta(), 0.05));
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
showBest(); showMarks(); resize(); update(0);
if (!params.has('test')) requestAnimationFrame(frame);

// handle for automated testing, as in main.js
window.__level3 = {
  S, GOAL, KEEPER, start, aim, shoot, renderer,
  render() { renderer.render(scene, camera); },
  sim(seconds) { for (let i = 0; i < Math.round(seconds * 60); i++) update(1 / 60); return { ...S }; },
};
