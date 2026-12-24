// Level 4's setting: the worktop, hob, pan, bowls and everything that goes in them.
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
const onion = (i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.016, 5, 10, 4), mat(i % 3 ? '#f7eef2' : '#c98bb9')); m.geometry.rotateX(Math.PI / 2); return m; };
const pepper = (i) => cube(0.11, 0.035, 0.05, ['#d62828', '#3a9d4a', '#f2b01e'][i % 3]);
const shred = () => cube(0.16, 0.025, 0.03, '#ff9f1c');
const speck = (i) => cube(0.022, 0.022, 0.022, i % 2 ? '#1c1c1c' : '#ffffff');

// what each ingredient looks like in its bowl (y is just below the bowl's rim)
export const inBowl = {
  butter() { const g = new THREE.Group(); const b = cube(0.34, 0.16, 0.22, '#ffe27a'); b.position.y = 0.26; b.rotation.y = 0.5; g.add(b); return g; },
  onion: () => bits(26, 0.3, 0.24, onion),
  pepper: () => bits(28, 0.3, 0.24, pepper),
  cheese: () => bits(34, 0.3, 0.24, shred),
  salt() {
    const g = new THREE.Group();
    for (const [x, c, top] of [[-0.12, '#ffffff', '#b8c0c8'], [0.12, '#3a3a40', '#b8c0c8']]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.3, 10), mat(c)); b.position.set(x, 0.3, 0); g.add(b);
      const t = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 6), mat(top)); t.position.set(x, 0.45, 0); g.add(t);
    }
    return g;
  },
  eggs() {
    const g = new THREE.Group(), white = disc(0.35, '#fff6d8', 0.24), mixed = disc(0.355, '#ffd34d', 0.25, { transparent: true, opacity: 0 });
    const yolks = [[-0.12, 0.06], [0.13, 0.08], [0, -0.13]].map(([x, z]) => {
      const y = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), mat('#ffa51f')); y.scale.y = 0.55; y.position.set(x, 0.27, z); g.add(y); return y;
    });
    g.add(white, mixed); g.userData = { yolks, mixed };
    return g;
  },
};
export function showWhisked(eggs, k) {           // k: 0 = raw, 1 = ready
  const { yolks, mixed } = eggs.userData;
  yolks.forEach((y) => { y.scale.set(1 + k * 0.6, 0.55 * (1 - k) + 0.01, 1 + k * 0.6); y.visible = k < 0.95; });
  mixed.material.opacity = k; mixed.position.y = 0.25 + k * 0.035;
}

// what each ingredient looks like in the pan; grow(k) runs from 0 to 1 as it cooks
export const inPan = {
  butter() {
    const g = new THREE.Group(), pat = cube(0.34, 0.14, 0.22, '#ffe27a'), pool = disc(0.8, '#ffe58a', 0.05, { transparent: true, opacity: 0.75 });
    g.add(pat, pool);
    g.userData.grow = (k) => { pat.scale.setScalar(Math.max(0.001, 1 - k)); pat.position.y = 0.07 + 0.07 * (1 - k); pool.scale.set(0.2 + 0.8 * k, 1, 0.2 + 0.8 * k); };
    return g;
  },
  onion() { const g = bits(30, 0.72, 0.09, onion); g.rotation.y = 0.7; return g; },
  pepper() { return bits(30, 0.72, 0.1, pepper); },
  eggs() { const g = new THREE.Group(), e = disc(0.84, '#ffd34d', 0.1); g.add(e); g.userData.grow = (k) => e.scale.set(0.3 + 0.7 * k, 1.6, 0.3 + 0.7 * k); return g; },
  cheese() { const g = bits(46, 0.7, 0.14, shred); g.userData.grow = (k) => g.children.forEach((c) => c.scale.set(1 + k * 0.7, 1 - k * 0.6, 1 + k * 3)); return g; },
  salt() { return bits(70, 0.74, 0.17, speck); },
};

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

export function makeWhisk() {
  const g = new THREE.Group(), steel = mat('#cfd6dd');
  for (let i = 0; i < 3; i++) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.008, 5, 16), steel); w.scale.y = 1.6; w.position.y = 0.16; w.rotation.y = i * Math.PI / 3; g.add(w); }
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.5, 8), mat('#e63946')); h.position.y = 0.56; g.add(h);
  return g;
}

// the finished omelette, folded over on a plate
export function makePlate() {
  const g = new THREE.Group();
  g.add(disc(1, '#ffffff', 0.06), disc(0.76, '#eaf4ff', 0.075));
  const o = new THREE.Mesh(new THREE.SphereGeometry(0.72, 24, 14, 0, Math.PI), mat('#ffcf45')); o.scale.set(1, 0.4, 1.15); o.position.set(0, 0.08, -0.38); g.add(o);
  const under = new THREE.Mesh(new THREE.SphereGeometry(0.74, 24, 14, 0, Math.PI), mat('#f0b429')); under.scale.set(1.02, 0.16, 1.2); under.position.set(0, 0.08, -0.38); g.add(under);
  for (let i = 0; i < 16; i++) { const p = (i % 2 ? pepper : onion)(i), a = Math.PI * (i + 0.5) / 16; p.position.set(Math.cos(a) * 0.75, 0.13, -0.38 + Math.sin(a) * 0.87); p.rotation.y = i; g.add(p); }
  return g;
}

// builds the room; returns the pan, which holds the food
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
  const pan = new THREE.Group(); pan.position.set(PAN.x, 0.1, PAN.z); scene.add(pan);
  const pts = [[0.001, 0], [0.82, 0], [0.98, 0.2], [0.94, 0.2], [0.8, 0.035], [0.001, 0.035]].map(([x, y]) => new THREE.Vector2(x, y));
  pan.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 36), mat('#43474f', { side: THREE.DoubleSide, roughness: 0.5 })));
  const handle = cube(0.16, 0.07, 0.95, '#23252b'); handle.position.set(0, 0.17, 1.4); pan.add(handle);

  // jars of utensils and a plant against the wall
  for (const [x, c] of [[-2.5, '#e76f51'], [2.6, '#3fb5a8']]) {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.5, 14), mat(c)); jar.position.set(x, 0.25, -1.6); scene.add(jar);
    for (let i = 0; i < 4; i++) { const s = cube(0.05, 0.7, 0.05, ['#b48a5a', '#d9b382'][i % 2]); s.position.set(x + (i - 1.5) * 0.09, 0.7, -1.6 + (i % 2) * 0.08); s.rotation.z = (1.5 - i) * 0.14; scene.add(s); }
  }
  return pan;
}
