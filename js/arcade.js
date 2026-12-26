// Level 5's setting: an amusement arcade on Margate seafront, with a two-player dance machine.
import * as THREE from './three.module.js';
import { box, mat, canvasTex, makeCharacter2 } from './world.js';

export const DANCER_X = 1.95;
const ARROWS = ['#ff4fa3', '#35c9ff', '#7dff6a', '#ffb347'];
const glow = (color, opts) => new THREE.MeshBasicMaterial({ color, ...opts });
const FONT = 'ui-rounded, "Nunito", system-ui, sans-serif';

function carpet() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#241a4d'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) {
      const x = (i * 83) % w, y = (i * 137) % h; g.fillStyle = g.strokeStyle = ['#ff4fa3', '#35c9ff', '#ffd166', '#7dff6a'][i % 4]; g.lineWidth = 4;
      g.beginPath(); if (i % 3) { g.arc(x, y, 4 + (i % 4) * 2, 0, 7); g.fill(); } else { g.moveTo(x, y); g.lineTo(x + 12, y + 12); g.lineTo(x + 24, y); g.lineTo(x + 36, y + 12); g.stroke(); }
    }
  }, [6, 5]);
}
function seaView() {
  return canvasTex(1024, 512, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h * 0.62);
    sky.addColorStop(0, '#5b7bd5'); sky.addColorStop(0.55, '#ff9e7a'); sky.addColorStop(1, '#ffe08a');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(w * 0.24, h * 0.52, 44, 0, 7); g.fill();
    g.fillStyle = '#2d7fa6'; g.fillRect(0, h * 0.62, w, h * 0.18);
    g.fillStyle = 'rgba(255,230,170,.7)'; for (let i = 0; i < 16; i++) g.fillRect(w * 0.24 - 50 + (i * 29) % 90, h * 0.63 + i * 5, 34 - i, 3);
    g.fillStyle = '#f0cf8e'; g.fillRect(0, h * 0.79, w, h * 0.21);
    g.fillStyle = '#4a4668'; g.fillRect(w * 0.6, h * 0.58, w * 0.4, 12);                     // harbour arm and lighthouse
    g.fillRect(w * 0.66, h * 0.42, 22, 90); g.fillStyle = '#ffe08a'; g.fillRect(w * 0.66 + 3, h * 0.4, 16, 14);
    for (const [x, c] of [[0.08, '#e63946'], [0.4, '#2a9d8f'], [0.86, '#e63946']]) {          // deckchairs
      for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#ffffff' : c; g.fillRect(w * x + i * 13, h * 0.84, 13, 44); }
    }
    g.strokeStyle = '#ffffff'; g.lineWidth = 4;                                               // seagulls
    for (const [x, y] of [[0.36, 0.2], [0.43, 0.28], [0.1, 0.16], [0.8, 0.22]]) { g.beginPath(); g.arc(w * x - 12, h * y, 12, Math.PI, 0); g.arc(w * x + 12, h * y, 12, Math.PI, 0); g.stroke(); }
  });
}
function sign(text, color, w, h) {
  const tex = canvasTex(1024, 256, (g, cw, ch) => {
    g.fillStyle = '#1a1038'; g.beginPath(); g.roundRect(6, 6, cw - 12, ch - 12, 60); g.fill();
    g.strokeStyle = color; g.lineWidth = 12; g.stroke();
    g.font = `900 150px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = color; g.shadowBlur = 36; g.fillStyle = '#fff6e8';
    for (let i = 0; i < 2; i++) g.fillText(text, cw / 2, ch / 2 + 8, cw - 110);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow('#ffffff', { map: tex, transparent: true }));
}
const SCREENS = [
  (g) => { g.fillStyle = '#ffd166'; g.beginPath(); g.arc(44, 64, 24, 0.6, 5.7); g.lineTo(44, 64); g.fill(); for (let i = 0; i < 3; i++) g.fillRect(78 + i * 16, 60, 7, 7); },
  (g) => { for (let i = 0; i < 12; i++) { g.fillStyle = ['#ff4fa3', '#7dff6a', '#35c9ff'][i >> 2]; g.fillRect(16 + (i % 4) * 26, 18 + (i >> 2) * 22, 16, 11); } g.fillStyle = '#fff'; g.fillRect(56, 106, 18, 8); },
  (g) => { g.fillStyle = '#5a5a66'; g.beginPath(); g.moveTo(50, 40); g.lineTo(78, 40); g.lineTo(120, 128); g.lineTo(8, 128); g.fill(); g.fillStyle = '#e63946'; g.fillRect(50, 88, 28, 20); },
  (g) => { g.font = `900 44px ${FONT}`; g.textAlign = 'center'; g.fillStyle = '#ffd166'; g.fillText('777', 64, 80); },
];
function cabinet(color, i) {
  const c = new THREE.Group(), body = mat(color);
  box(c, -0.42, 0.42, 0, 0.95, -0.4, 0.4, body); box(c, -0.42, 0.42, 0.95, 2, 0, 0.4, body);
  box(c, -0.42, 0.42, 1.75, 2, -0.28, 0, glow(ARROWS[(i + 1) % 4]));
  const tex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#0d0b26'; g.fillRect(0, 0, w, h); SCREENS[i % 4](g); });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.62), glow('#ffffff', { map: tex })); s.position.set(0, 1.38, 0.02); s.rotation.x = -0.12; c.add(s);
  const stick = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), glow('#ff4d4d')); stick.position.set(-0.18, 1.07, 0.22); c.add(stick);
  for (let b = 0; b < 3; b++) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 8), glow(ARROWS[b])); k.position.set(0.04 + b * 0.12, 0.97, 0.2); c.add(k); }
  return c;
}
function clawMachine() {
  const c = new THREE.Group();
  box(c, -0.55, 0.55, 0, 0.8, -0.5, 0.5, mat('#ff4fa3')); box(c, -0.55, 0.55, 1.95, 2.25, -0.5, 0.5, mat('#ff4fa3'));
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.15, 0.94), new THREE.MeshBasicMaterial({ color: '#bfe9ff', transparent: true, opacity: 0.22, depthWrite: false })); glass.position.y = 1.375; c.add(glass);
  for (let i = 0; i < 16; i++) { const t = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), mat(['#ffd166', '#7dff6a', '#35c9ff', '#ff9f43', '#c77dff'][i % 5])); t.position.set(-0.38 + (i % 4) * 0.25, 0.92 + (i >> 3) * 0.14, -0.3 + ((i >> 2) % 2) * 0.4 + (i >> 3) * 0.1); c.add(t); }
  box(c, -0.02, 0.02, 1.6, 1.95, -0.02, 0.02, mat('#cfd6dd')); box(c, -0.12, 0.12, 1.52, 1.6, -0.03, 0.03, mat('#cfd6dd'));
  return c;
}

// builds the room; returns the two dancers and update(beat), which moves the lights in time
export function buildArcade(scene) {
  scene.background = new THREE.Color('#1a1038');
  scene.add(new THREE.HemisphereLight('#ffe3f4', '#4a2f7a', 1.5));
  const key = new THREE.DirectionalLight('#fff0d8', 1.7); key.position.set(-2, 5, 6); scene.add(key);
  const spots = ['#ff4fa3', '#35c9ff'].map((c, i) => { const p = new THREE.PointLight(c, 10, 7); p.position.set(i ? 2.6 : -2.6, 3, 1.6); scene.add(p); return p; });

  box(scene, -9, 9, -0.2, 0, -6, 5, mat('#ffffff', { map: carpet() }));
  const view = new THREE.Mesh(new THREE.PlaneGeometry(13, 5), glow('#ffffff', { map: seaView() })); view.position.set(0, 2.5, -5); scene.add(view);
  const wall = mat('#5b2a86');
  box(scene, -9, 9, 3.1, 6.5, 4.3, 4.5, wall); box(scene, -9, 9, 0, 0.7, 4.3, 4.5, wall);
  for (let x = -7.5; x <= 7.5; x += 2.5) box(scene, x - 0.12, x + 0.12, 0.7, 3.1, 4.3, 4.5, mat('#ffd9ec'));
  for (const [t, c, x] of [['MARGATE', '#ff4fa3', -3.55], ['AMUSEMENTS', '#35c9ff', 3.55]]) { const s = sign(t, c, 2.1, 0.53); s.position.set(x, 3.72, -4.2); scene.add(s); }

  const COLOURS = ['#e63946', '#2a9d8f', '#f4a261', '#4361ee'];
  [-3.6, -2.5, 2.5, 4.9].forEach((x, i) => { const c = cabinet(COLOURS[i], i); c.position.set(x, 0, -3.2); c.rotation.y = -x * 0.07; scene.add(c); });
  const claw = clawMachine(); claw.position.set(3.7, 0, -3.1); scene.add(claw);

  // bulbs along the top of the window, chasing in time to the music
  const bulbs = [new THREE.Group(), new THREE.Group()];
  for (let i = 0; i < 40; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), glow('#ffe9a8')); b.position.set(-6.8 + i * 0.35, 3.18, -4.22); bulbs[i % 2].add(b); }
  scene.add(...bulbs);

  // the dance machine: a stage with an arrow mat for each dancer
  box(scene, -3, 3, 0, 0.16, -1, 1.1, mat('#2b2350')); box(scene, -3, 3, 0.1, 0.17, -1.02, -1, glow('#ffd166'));
  const pads = [-1, 1].map((side) => [[-1, 0], [0, 1], [0, -1], [1, 0]].map(([dx, dz], lane) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.42), glow(ARROWS[lane])); p.position.set(side * DANCER_X + dx * 0.46, 0.17, dz * 0.46); scene.add(p); p.userData = { on: 0, colour: new THREE.Color(ARROWS[lane]) };
    return p;
  }));
  const dancers = [makeCharacter2(), makeCharacter2({ hair: '#f0b428', shirt: '#d3202f', jeans: '#3565a8' })];
  dancers.forEach((d, i) => { d.position.set(i ? DANCER_X : -DANCER_X, 0.18, 0); d.rotation.y = Math.PI; scene.add(d); });

  return {
    dancers,
    step(lane) { for (const m of pads) m[lane].userData.on = 1; },
    update(beat, dt) {
      const even = Math.floor(beat) % 2 === 0, pulse = Math.pow(1 - (((beat % 1) + 1) % 1), 2);
      bulbs[0].children.forEach((b) => b.scale.setScalar(even ? 1.5 : 0.8)); bulbs[1].children.forEach((b) => b.scale.setScalar(even ? 0.8 : 1.5));
      spots.forEach((p) => { p.intensity = 8 + pulse * 8; });
      for (const p of pads.flat()) { p.userData.on = Math.max(0, p.userData.on - dt * 4); p.material.color.copy(p.userData.colour).multiplyScalar(0.3 + 0.7 * p.userData.on); }
    },
  };
}
