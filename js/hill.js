// Level 6's settings: the rock face you climb at sunset, and the field at the top.
import * as THREE from './three.module.js';
import { box, mat, canvasTex } from './world.js';

export const EDGE = 2.5;                         // how far you can go to each side
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.random() * a.length | 0];
const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
const ball = (r, c, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat(c)); m.scale.set(sx, sy, sz); return m; };
const glow = (c, opts) => new THREE.MeshBasicMaterial({ color: c, ...opts });

function sky(horizon) {                          // horizon: how far down the picture the sky meets the sea
  return canvasTex(512, 512, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h * horizon);
    for (const [k, c] of [[0, '#3b3a78'], [0.35, '#8d4f93'], [0.65, '#f0727a'], [0.86, '#ffb35c'], [1, '#ffe49a']]) s.addColorStop(k, c);
    g.fillStyle = s; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,214,190,.35)';
    for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse((i * 197) % w, h * horizon * (0.2 + (i % 5) * 0.14), 50 + (i % 3) * 26, 5 + (i % 2) * 4, 0, 0, 7); g.fill(); }
  });
}
function sunset(scene, horizon) {
  scene.background = sky(horizon);
  scene.add(new THREE.HemisphereLight('#ffd9c2', '#6b4a6e', 1.6));
  const sun = new THREE.DirectionalLight('#ffb070', 2.4); sun.position.set(-6, 5, 7); scene.add(sun);
}
export function makeFire(scale = 1) {
  const g = new THREE.Group(), flames = new THREE.Group();
  for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 6), mat('#6b4226')); l.rotation.set(Math.PI / 2, 0, i * Math.PI / 3, 'YXZ'); l.rotation.y = i * Math.PI / 3; l.position.y = 0.05; g.add(l); }
  for (const [r, h, c] of [[0.17, 0.5, '#ff7b24'], [0.1, 0.34, '#ffd34d']]) flames.add(at(new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), glow(c)), 0, 0.08 + h / 2, r === 0.1 ? 0.09 : 0));
  g.add(flames); g.scale.setScalar(scale); g.userData.flames = flames;
  return g;
}
export function flicker(fire, t) { fire.userData.flames.scale.set(1 + Math.sin(t * 13) * 0.08, 1 + Math.sin(t * 17) * 0.16, 1); }

// ---------- the climb ----------
// the rock colours are bluish because the orange light turns them grey
// kind: rock, crumbly (drops away once you've used it) or camp (a campfire to come back to)
export function makeLedge(kind, half) {
  const g = new THREE.Group(), crumbly = kind === 'crumbly';
  const rock = new THREE.Mesh(new THREE.CylinderGeometry(half, half * 0.72, 0.34, 9), mat(crumbly ? '#a3c0ea' : '#4d668e')); rock.scale.z = 0.62 / half; rock.position.y = -0.2; rock.rotation.y = rand(0, 0.3); g.add(rock);
  if (crumbly) for (const x of [-0.3, 0.05, 0.32]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.3, 0.02), glow('#4a5160')); c.position.set(x * half * 1.6, -0.2, 0.6); c.rotation.z = x * 1.5; g.add(c); }
  else {
    const grass = new THREE.Mesh(new THREE.CylinderGeometry(half * 1.03, half, 0.1, 9), mat('#7a9a3f')); grass.scale.z = 0.66 / half; grass.position.y = -0.03; g.add(grass);
    if (kind === 'rock' && Math.random() < 0.5) g.add(at(ball(0.06, pick(['#ffd166', '#ff9ec4', '#ffffff'])), rand(-0.6, 0.6) * half, 0.06, 0.45));
  }
  if (kind === 'camp') {
    const fire = at(makeFire(0.9), 1.05, 0, 0.25);
    fire.userData.flames.visible = false; g.add(fire); g.userData.fire = fire;
  }
  return g;
}
export function buildCliff(scene, top) {
  sunset(scene, 0.5); scene.fog = new THREE.Fog('#ffd291', 60, 1100);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 4400), mat('#4b6d96', { roughness: 0.35 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.7, -2150); scene.add(sea);
  scene.add(at(new THREE.Mesh(new THREE.CircleGeometry(5, 32), glow('#fff2b8', { fog: false })), -34, 0, -90));
  const sun = scene.children[scene.children.length - 1];
  box(scene, -9, 9, -1.2, -0.02, -7, 6, mat('#e8c58a'));                                    // the beach
  for (let i = 0; i < 16; i++) scene.add(at(ball(rand(0.12, 0.4), pick(['#6482ae', '#7c9cca', '#546f98']), 1.3, 0.7, 1), rand(3, 7) * (i % 2 ? 1 : -1), 0, rand(-1, 2.5)));

  const height = top + 0.6, rock = mat('#ffffff', { vertexColors: true }), geo = new THREE.PlaneGeometry(9, height, 12, Math.round(height * 1.3)), p = geo.attributes.position, colours = [];
  const shades = ['#6f8fbe', '#6482ae', '#7c9cca', '#5a769f'].map((c) => new THREE.Color(c));
  for (let i = 0; i < p.count; i++) {
    const edge = Math.abs(p.getX(i)) > 4.4;
    p.setXYZ(i, p.getX(i) + rand(-0.22, 0.22), p.getY(i) + rand(-0.2, 0.2), edge ? rand(-1.6, -0.9) : rand(-0.35, 0.35));
    const c = shades[(Math.floor((p.getY(i) + height) / 1.6) + (Math.random() < 0.25 ? 1 : 0)) % 4]; colours.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3)); geo.computeVertexNormals();
  scene.add(at(new THREE.Mesh(geo, rock), 0, top / 2 - 0.3, -1.15));
  box(scene, -4.3, 4.3, -0.5, top - 0.2, 1.9, 9, mat('#4a6288'));
  box(scene, -4.9, 4.9, top - 0.28, top - 0.02, -0.7, 9, mat('#7a9a3f'));                   // the grass at the top
  for (let i = 0; i < 26; i++) scene.add(at(ball(rand(0.12, 0.26), pick(['#6f8f3a', '#86a548', '#5e7d38']), 1.3, 0.8, 0.7), rand(-4, 4), rand(1, top - 2), -0.85));
  for (const [x, s] of [[-3.7, 1], [3.6, 1.25], [4.3, 0.9]]) scene.add(at(makeTree(s), x, top, -3));
  const clouds = new THREE.Group();
  for (let i = 0; i < 12; i++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) c.add(at(new THREE.Mesh(new THREE.IcosahedronGeometry(rand(0.6, 1), 1), mat('#ffd3c4', { transparent: true, opacity: 0.8 })), k * 0.9 - 0.9, rand(-0.1, 0.2), 0)); c.scale.y = 0.55; clouds.add(at(c, (i % 2 ? 1 : -1) * rand(6, 10), 10 + i * top / 13, rand(-9, -6))); }
  scene.add(clouds);
  return { sun, clouds };
}
function makeTree(s) {
  const g = new THREE.Group(), trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 1.1, 7), mat('#6b4226')); trunk.position.y = 0.55; g.add(trunk);
  for (const [x, y, r] of [[0, 1.6, 0.75], [-0.45, 1.3, 0.5], [0.45, 1.35, 0.55]]) g.add(at(ball(r, pick(['#5f7d36', '#6f8c3c', '#7c8f3a'])), x, y, 0));
  g.scale.setScalar(s);
  return g;
}

// ---------- the top ----------
function makeDeer(stag, s = 1) {
  const g = new THREE.Group(), coat = '#a9683a', neck = new THREE.Group();
  g.add(at(ball(0.4, coat, 1.45, 0.85, 0.75), 0, 0.98, 0), at(ball(0.13, '#fff3e2'), -0.6, 1.08, 0));
  for (const [x, z] of [[-0.38, 0.14], [-0.38, -0.14], [0.36, 0.14], [0.36, -0.14]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.035, 0.75, 6), mat('#8a5230')); g.add(at(l, x, 0.38, z)); }
  const n = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.17, 0.62, 7), mat(coat)); neck.add(at(n, 0, 0.27, 0));
  neck.add(at(ball(0.15, coat, 1.5, 0.85, 0.85), 0.12, 0.62, 0), at(ball(0.05, '#2b1a12'), 0.34, 0.6, 0));
  for (const z of [-0.13, 0.13]) {
    const ear = at(ball(0.09, '#c98a5a', 0.6, 1.3, 0.6), -0.03, 0.78, z); ear.rotation.x = z * 5; neck.add(ear);
    if (stag) for (const [y, len, tilt] of [[0.98, 0.5, 0.35], [1.08, 0.24, 1.1], [0.98, 0.2, -0.7]]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, len, 5), mat('#e8d3ae')); a.position.set(-0.04 - Math.sin(tilt) * len * 0.3, y, z * 1.5); a.rotation.set(z * 3, 0, tilt); neck.add(a); }
  }
  neck.position.set(0.45, 1.08, 0); neck.scale.y = 1.3; g.add(neck); g.scale.setScalar(s); g.userData = { neck, phase: rand(0, 20) };
  return g;
}
// builds the field; returns update(t) for the deer and fire
export function buildHilltop(scene) {
  sunset(scene, 0.47); scene.fog = new THREE.Fog('#ffb983', 22, 90);
  scene.add(at(new THREE.Mesh(new THREE.CircleGeometry(4.2, 36), glow('#fff2b8', { fog: false })), -7, 3.4, -62));
  const field = new THREE.Mesh(new THREE.PlaneGeometry(160, 90, 40, 24), mat('#8fa348')), p = field.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, rand(-0.06, 0.02)); field.geometry.computeVertexNormals();
  field.rotation.x = -Math.PI / 2; field.position.z = -30; scene.add(field);
  for (const [x, z, r, c] of [[-30, -58, 20, '#7d7f55'], [16, -64, 26, '#86785a'], [46, -54, 20, '#75784f']]) scene.add(at(ball(r, c, 1.6, 0.22, 0.6), x, -1.5, z));
  for (const [x, z, s] of [[-13, -20, 2], [-10, -23, 1.7], [11, -20, 2.1], [14.5, -18, 1.8], [8.5, -25, 1.6], [-17, -17, 2.2], [18, -22, 2.2]]) scene.add(at(makeTree(s), x, 0, z));
  const tufts = new THREE.InstancedMesh(new THREE.ConeGeometry(0.05, 0.26, 4), mat('#a5b654'), 420), m = new THREE.Matrix4();
  for (let i = 0; i < 420; i++) { const x = rand(-16, 16), z = rand(-22, 1); m.makeTranslation(x, Math.abs(x) < 1.5 && z > -1.5 ? -1 : 0.1, z); tufts.setMatrixAt(i, m); } scene.add(tufts);
  const flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.05, 0), glow('#ffffff'), 90);
  for (let i = 0; i < 90; i++) { const x = rand(-9, 9), z = rand(-12, 1.5); m.makeTranslation(x, Math.abs(x) < 1.5 && z > -1.5 ? -1 : 0.16, z); flowers.setMatrixAt(i, m); flowers.setColorAt(i, new THREE.Color(pick(['#ff9ec4', '#fff3c4', '#ffd166', '#d9b3ff']))); } scene.add(flowers);

  // two grown-ups and their baby: x, z, antlers, size, which way they face
  const deer = [[-2.6, -19, true, 1.25, 0.25], [2.4, -18, false, 1.1, 2.9], [0.7, -17, false, 0.55, 0.3]].map(([x, z, stag, s, turn]) => { const d = at(makeDeer(stag, s), x, 0, z); d.rotation.y = turn; scene.add(d); return d; });

  // the picnic
  const check = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#fff6ee'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(214,40,57,.6)'; for (let i = 0; i < 8; i += 2) { g.fillRect(i * 32, 0, 32, h); g.fillRect(0, i * 32, w, 32); } });
  const rug = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.03, 1.7), mat('#ffffff', { map: check })); scene.add(at(rug, 0, 0.05, -0.4));
  const picnic = at(new THREE.Group(), 0, 0.07, -0.4); scene.add(picnic);
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.4), mat('#b9793f')); picnic.add(at(basket, -0.75, 0.17, -0.4));
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 6, 14, Math.PI), mat('#8a5528')); picnic.add(at(handle, -0.75, 0.34, -0.4));
  const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.2, 18), mat('#ffd9e6')), icing = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 18), mat('#ff6fa8')); picnic.add(at(cake, 0.05, 0.13, -0.2), at(icing, 0.05, 0.25, -0.2));
  for (let i = 0; i < 6; i++) picnic.add(at(ball(0.045, '#e63946'), 0.05 + Math.cos(i * 1.05) * 0.19, 0.31, -0.2 + Math.sin(i * 1.05) * 0.19));
  for (const x of [-0.45, 0.55]) { const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 16), mat('#ffffff')); picnic.add(at(plate, x, 0.02, 0.35)); for (let i = 0; i < 2; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 3), mat(i ? '#f3d9a0' : '#e8c27a')); s.rotation.y = i * 1.4; picnic.add(at(s, x + i * 0.1 - 0.05, 0.07, 0.35)); } }
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.36, 9), mat('#2f6b46')), neck = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.16, 8), mat('#e9c46a')); picnic.add(at(bottle, 0.72, 0.18, -0.4), at(neck, 0.72, 0.43, -0.4));
  for (const x of [0.92, 1.07]) { const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.02, 0.14, 8), mat('#ffe9a8', { transparent: true, opacity: 0.8 })); picnic.add(at(gl, x, 0.12, -0.2)); }

  const fire = at(makeFire(1.2), 3.1, 0, -1.6); scene.add(fire);
  const light = new THREE.PointLight('#ff9a4a', 8, 6); light.position.set(3.1, 0.9, -1.4); scene.add(light);
  for (const x of [-5.6, 5.2]) box(scene, x - 0.05, x + 0.05, 0, 2.6, 3.4, 3.5, mat('#7a5233'));   // fairy lights
  for (let i = 0; i <= 16; i++) { const k = i / 16; scene.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), glow('#fff0b3')), -5.6 + k * 10.8, 2.6 - Math.sin(k * Math.PI) * 0.45, -3.45)); }

  return (t) => {
    flicker(fire, t); light.intensity = 8 + Math.sin(t * 15) * 1.5;
    for (const d of deer) {                      // mostly grazing, now and then looking up
      const { neck: n, phase } = d.userData, up = Math.max(0, Math.sin(t * 0.45 + phase)) ** 3;
      n.rotation.z = -2.6 + up * 2.2 + (up < 0.1 ? Math.sin(t * 5 + phase) * 0.05 : 0);
    }
  };
}
