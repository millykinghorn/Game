// Level 4's setting: the worktop, hob, pot, griddle, bowls and everything that goes in them.
import * as THREE from './three.module.js';
import { box, mat, canvasTex, woodTex } from './world.js';

export const PAN = { x: 0, z: -0.55, r: 0.95 };
export const BOWL = 0.42;                        // radius
export const SPOTS = [[-1.62, -0.9], [-1.62, 0.08], [-1.62, 1.02], [1.62, -0.9], [1.62, 0.08], [1.62, 1.02]];
const rand = (a, b) => a + Math.random() * (b - a);

function disc(r, color, y, opts) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.03, 28), mat(color, opts)); m.position.y = y; return m;
}
// lots of little pieces spread over a circle
function bits(n, r, y, make) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, d = r * Math.sqrt((i + 0.5) / n), m = make(i);
    m.position.set(Math.cos(a) * d, y + rand(0, 0.04), Math.sin(a) * d); m.rotation.set(rand(-0.4, 0.4), rand(0, 6), rand(-0.4, 0.4)); g.add(m);
  }
  return g;
}
const cube = (w, h, d, c) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
const ball = (r, c, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 7), mat(c)); m.scale.set(sx, sy, sz); return m; };
const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
const group = (...parts) => { const g = new THREE.Group(); g.add(...parts); return g; };
const onion = (i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.016, 5, 10, 4), mat(i % 3 ? '#f7eef2' : '#c98bb9')); m.geometry.rotateX(Math.PI / 2); return m; };
const garlic = () => cube(0.05, 0.035, 0.035, '#fffbe6');
const sausage = () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.17, 9), mat('#e58b7b')); m.geometry.rotateZ(Math.PI / 2); return m; };
const tomato = () => cube(0.12, 0.06, 0.1, '#e5383b');
const bean = () => ball(0.055, '#8c2f26', 1.4, 0.8, 0.9);
const speck = (i) => cube(0.025, 0.02, 0.025, ['#b5301c', '#2e7d32', '#1c1c1c'][i % 3]);
const RAW = new THREE.Color('#e58b7b'), BROWNED = new THREE.Color('#8a3b1e');
const heap = (c, r = 0.32, h = 0.45) => at(ball(r, c, 1, h, 1), 0, 0.2, 0);

// what each ingredient looks like in its bowl (y is just below the bowl's rim)
export const inBowl = {
  sausage: () => bits(11, 0.27, 0.27, sausage),
  onion: () => bits(26, 0.3, 0.24, onion),
  garlic: () => group(...[[-0.13, 0.05], [0.12, 0.1], [0.02, -0.13]].map(([x, z]) => at(ball(0.11, '#fffaf0', 1, 1.1, 0.8), x, 0.27, z))),
  tomato: () => group(disc(0.35, '#d62828', 0.24), bits(12, 0.26, 0.26, tomato)),
  beans: () => bits(36, 0.3, 0.25, bean),
  spice: () => group(heap('#c1440e', 0.28, 0.5), at(cube(0.16, 0.12, 0.16, '#7a4a21'), 0.12, 0.33, 0.14)),
  potato() {
    const lumps = bits(9, 0.24, 0.29, () => cube(0.17, 0.15, 0.17, '#f3dc8c')), mash = heap('#f7e7ac', 0.34, 0.45);
    const g = group(lumps, mash); g.userData = { lumps, mash };
    return g;
  },
  flour: () => heap('#ffffff', 0.33, 0.5),
  butter() { const b = at(cube(0.34, 0.16, 0.22, '#ffe27a'), 0, 0.26, 0); b.rotation.y = 0.5; return group(b); },
};
export function showMashed(potato, k) {          // k: 0 = lumps, 1 = smooth
  const { lumps, mash } = potato.userData;
  lumps.visible = k < 0.95; lumps.scale.set(1, 1 - k * 0.6, 1);
  mash.scale.set(0.5 + k * 0.5, 0.05 + k * 0.4, 0.5 + k * 0.5);
}

// what each ingredient looks like once it's in; grow(k) runs from 0 to 1 as it cooks
export const inDish = {
  sausage() {
    const g = bits(17, 0.68, 0.13, sausage);
    g.userData.grow = (k) => g.children.forEach((c) => c.material.color.lerpColors(RAW, BROWNED, k));
    return g;
  },
  onion: () => bits(26, 0.7, 0.15, onion),
  garlic: () => bits(22, 0.68, 0.17, garlic),
  tomato() {
    const sauce = disc(0.84, '#d1341f', 0.14), g = group(sauce, bits(16, 0.68, 0.17, tomato));
    g.userData.grow = (k) => sauce.scale.set(0.3 + 0.7 * k, 1, 0.3 + 0.7 * k);
    return g;
  },
  beans: () => bits(30, 0.7, 0.18, bean),
  spice: () => bits(80, 0.74, 0.21, speck),
  potato: () => at(ball(0.55, '#f7e7ac', 1, 0.4, 1), 0, 0.2, 0),
  flour: () => at(ball(0.4, '#ffffff', 1, 0.3, 1), -0.12, 0.33, 0.05),
  butter() { const b = cube(0.3, 0.12, 0.2, '#ffe27a'); b.rotation.y = 0.5; return at(b, 0.2, 0.42, 0.1); },
};
export function makeDough() { return at(ball(0.58, '#f3df9f', 1, 0.5, 1), 0, 0.24, 0); }

// six potato scones in a ring; cook(k) browns the side that's down, turn(k) flips them over
export function makeScones(n = 6, r = 0.5) {
  const g = new THREE.Group(), pale = '#f6e6b0', holders = [];
  const golden = canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#e3a94e'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 34; i++) { c.fillStyle = i % 2 ? 'rgba(120,62,20,.75)' : 'rgba(168,98,36,.7)'; c.beginPath(); c.arc(rand(0, w), rand(0, h), rand(3, 9), 0, 7); c.fill(); }
  });
  for (let i = 0; i < n; i++) {
    const h = new THREE.Group(); h.rotation.y = i * Math.PI * 2 / 6;
    const geo = new THREE.CylinderGeometry(0.27, 0.27, 0.07, 3); geo.rotateY(Math.PI);
    const m = new THREE.Mesh(geo, [mat(pale), mat(pale), mat('#ffffff', { map: golden })]); m.position.set(0, 0.09, r);
    h.add(m); g.add(h); holders.push(m);
  }
  g.userData.done = () => holders.forEach((m) => { m.material[1] = m.material[2]; });
  g.userData.turn = (k) => holders.forEach((m) => { m.rotation.z = Math.PI * k; m.position.y = 0.09 + Math.sin(Math.PI * k) * 0.4; });
  return g;
}

export function makeBowl(color) {
  const g = new THREE.Group();
  const pts = [[0.16, 0], [0.2, 0.02], [0.33, 0.13], [0.42, 0.32], [0.39, 0.32], [0.3, 0.16], [0.001, 0.08]].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 26), mat(color, { side: THREE.DoubleSide })));
  return g;
}

export function makeLabel(text) {
  const tex = canvasTex(512, 112, (g, w, h) => {
    g.fillStyle = '#fff6e8'; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 40); g.fill();
    g.fillStyle = '#4a2430'; g.font = 'bold 58px ui-rounded, "Nunito", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 4, w - 40);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.162), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false }));
  m.rotation.x = -0.85; m.position.set(0, 0.16, 0.42); m.renderOrder = 2;   // on the front of the bowl, never hidden by the next one
  return m;
}

export function makeMasher() {
  const g = new THREE.Group(), steel = '#cfd6dd';
  g.add(at(cube(0.22, 0.03, 0.05, steel), 0, 0.1, -0.06), at(cube(0.22, 0.03, 0.05, steel), 0, 0.1, 0.06), at(cube(0.05, 0.03, 0.2, steel), 0, 0.1, 0));
  g.add(at(cube(0.03, 0.4, 0.03, steel), 0, 0.3, 0), at(cube(0.3, 0.07, 0.07, '#e63946'), 0, 0.53, 0));
  return g;
}

// a bowl of stew with the scones around it
export function makeServing() {
  const g = group(disc(1.08, '#ffffff', 0.06), disc(0.84, '#eaf4ff', 0.075)), bowl = makeBowl('#2a6f97');
  bowl.scale.set(1.4, 1.1, 1.4); bowl.position.set(0, 0.06, -0.28);
  const stew = group(disc(0.38, '#d1341f', 0.24), bits(8, 0.27, 0.27, sausage), bits(12, 0.3, 0.27, bean), bits(8, 0.28, 0.29, onion));
  stew.children[1].children.forEach((c) => c.material.color.copy(BROWNED));
  bowl.add(stew);
  const scones = makeScones(3, 0.62); scones.userData.done(); scones.position.set(0, 0.03, 0.02); scones.rotation.y = -Math.PI / 3;
  g.add(bowl, scones);
  return g;
}

// builds the room; returns the three things you cook in (each holds its own food) and the stew's bubbles
export function buildKitchen(scene) {
  scene.background = new THREE.Color('#ffe9cf');
  scene.add(new THREE.HemisphereLight('#fff4e2', '#b08a68', 1.7));
  const sun = new THREE.DirectionalLight('#fff0cf', 2); sun.position.set(-3, 6, 3); scene.add(sun);

  const top = box(scene, -6, 6, -0.3, 0, -4, 1.9, mat('#ffffff', { map: woodTex('#c99762', '#b07f4e') })); top.material.map.repeat.set(5, 3);
  const tiles = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) { g.fillStyle = i % 3 ? '#9ad9d2' : '#7cc9c1'; g.fillRect((i % 2) * 128 + 4, (i >> 1) * 128 + 4, 120, 120); }
  }, [16, 5]);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.75), mat('#ffffff', { map: tiles })); wall.position.set(0, 1.87, -1.95); scene.add(wall);

  // hob and pan
  box(scene, -1.12, 1.12, 0, 0.03, -0.5, 1.6, mat('#2b2d33'));
  const flame = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.04, 6, 32), new THREE.MeshBasicMaterial({ color: '#58a6ff' })); flame.rotation.x = Math.PI / 2; flame.position.set(PAN.x, 0.05, PAN.z); scene.add(flame);
  const [pot, mixing, griddle] = [0, 1, 2].map(() => { const g = new THREE.Group(); g.position.set(PAN.x, 0.1, PAN.z); scene.add(g); return g; });
  const lathe = (pts, color) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 36), mat(color, { side: THREE.DoubleSide, roughness: 0.5 }));

  pot.add(lathe([[0.001, 0], [0.86, 0], [0.98, 0.1], [1, 0.36], [0.94, 0.36], [0.9, 0.1], [0.82, 0.05], [0.001, 0.05]], '#e8590c'));
  for (const x of [-1.04, 1.04]) pot.add(at(cube(0.16, 0.07, 0.36, '#c44a08'), x, 0.29, 0));
  const bubbles = bits(12, 0.66, 0.17, () => ball(0.07, '#f0654a')); pot.add(bubbles);

  mixing.add(at(cube(2.2, 0.06, 2.1, '#e0b57d'), 0, -0.03, 0));
  mixing.add(lathe([[0.001, 0.02], [0.5, 0.02], [0.8, 0.18], [0.95, 0.42], [0.9, 0.42], [0.74, 0.2], [0.46, 0.08], [0.001, 0.08]], '#f4f1ea'));

  griddle.add(lathe([[0.001, 0], [0.9, 0], [0.98, 0.09], [0.94, 0.09], [0.88, 0.035], [0.001, 0.035]], '#43474f'));
  griddle.add(at(cube(0.16, 0.07, 0.95, '#23252b'), 0, 0.08, 1.4));

  // jars of utensils and a plant against the wall
  for (const [x, c] of [[-2.5, '#e76f51'], [2.6, '#3fb5a8']]) {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.5, 14), mat(c)); jar.position.set(x, 0.25, -1.6); scene.add(jar);
    for (let i = 0; i < 4; i++) { const s = cube(0.05, 0.7, 0.05, ['#b48a5a', '#d9b382'][i % 2]); s.position.set(x + (i - 1.5) * 0.09, 0.7, -1.6 + (i % 2) * 0.08); s.rotation.z = (1.5 - i) * 0.14; scene.add(s); }
  }
  return { pot, mixing, griddle, bubbles };
}
