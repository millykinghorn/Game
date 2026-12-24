// Level 2's setting: a sunny pub garden, with the pub along the left-hand side (-x).
// As in world.js, d is distance forwards: world z = -d.
import * as THREE from './three.module.js';
import { box, mat, canvasTex, woodTex, festoon, makePerson } from './world.js';

const FRONT = -8, P0 = -9, P1 = 4.2;            // the pub's front wall, and where it starts and ends
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function brickTex(rx, ry) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#c9b49c'; g.fillRect(0, 0, w, h);
    const reds = ['#a9573f', '#b5634a', '#9c4d38', '#ad5c45'];
    for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) {
      g.fillStyle = reds[(r * 7 + ((c + 4) % 4) * 3) % 4];
      g.fillRect(c * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28);
    }
  }, [rx, ry]);
}

// a flat picture on the pub's front, facing the garden
function onWall(scene, tex, d, y, w, h, out = 0.12) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat('#ffffff', { map: tex }));
  m.position.set(FRONT + out, y, -d); m.rotation.y = Math.PI / 2; scene.add(m);
}

// flowers are collected as they're placed, then drawn together at the end to keep the frame rate up
const leaves = [], petals = [];
function flowers(x, y, d, r, n) {
  const cols = ['#ef476f', '#ff8fc7', '#ffffff', '#8e4fc9', '#ffd166'];
  leaves.push([x, y, -d, r, r * 0.75, '#4f8a3a']);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, up = 0.1 + 0.8 * (i / n), s = Math.sqrt(1 - up * up) * r;
    petals.push([x + Math.cos(a) * s, y + up * r * 0.75, -d + Math.sin(a) * s, r * 0.24, r * 0.24, cols[i % cols.length]]);
  }
}
export function drawTogether(scene, geometry, spots) {          // spots: [x, y, z, width, height, colour]
  const inst = new THREE.InstancedMesh(geometry, mat('#ffffff'), spots.length);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  spots.forEach(([x, y, z, w, h, col], i) => { inst.setMatrixAt(i, m.makeScale(w, h, w).setPosition(x, y, z)); inst.setColorAt(i, c.set(col)); });
  scene.add(inst);
}

function pub(scene) {
  const brick = mat('#ffffff', { map: brickTex(9, 2.2) }), cream = mat('#f3ead6'), timber = mat('#3a2a20');
  const green = mat('#1f4d3a'), white = mat('#ffffff'), pane = mat('#4a6472', { roughness: 0.2, emissive: '#ffb45c', emissiveIntensity: 0.25 });
  box(scene, FRONT - 5, FRONT, 0, 2.7, P0, P1, brick);
  box(scene, FRONT - 5, FRONT + 0.15, 2.7, 4.9, P0, P1, cream);          // upper floor hangs over slightly
  const beam = (d0, d1, y0, y1) => box(scene, FRONT + 0.1, FRONT + 0.2, y0, y1, d0, d1, timber);
  beam(P0, P1, 2.65, 2.85); beam(P0, P1, 4.72, 4.9); beam(P0, P1, 3.75, 3.87);
  for (let d = P0; d < P1; d += 1.1) beam(d, d + 0.13, 2.7, 4.9);
  beam(P1 - 0.13, P1, 2.7, 4.9);

  // tiled roof and chimneys
  const roof = new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(5.4, 0), new THREE.Vector2(2.5, 2.3)]);
  const r = new THREE.Mesh(new THREE.ExtrudeGeometry(roof, { depth: P1 - P0 + 0.6, bevelEnabled: false }), mat('#6b4038'));
  r.rotation.y = Math.PI; r.position.set(FRONT, 4.9, -(P0 - 0.3)); scene.add(r);
  for (const d of [-7, 2.6]) { box(scene, FRONT - 2.9, FRONT - 2.1, 6, 8.1, d, d + 0.8, brick); box(scene, FRONT - 2.7, FRONT - 2.3, 8.1, 8.4, d + 0.2, d + 0.6, mat('#c9764f')); }

  // windows: [d, bottom, width, height]; the wall straight behind the pint is left plain
  for (const [d, y, w, h] of [[-7.4, 1, 1.5, 1.2], [-2.1, 1, 1.5, 1.2], [2.6, 1, 1.5, 1.2], [-7.4, 3.1, 1, 1.1], [-4.6, 3.1, 1, 1.1], [-1.4, 3.1, 1, 1.1], [2.4, 3.1, 1, 1.1]]) {
    const x = y > 2 ? FRONT + 0.2 : FRONT;
    box(scene, x, x + 0.06, y - 0.08, y + h + 0.08, d - w / 2 - 0.08, d + w / 2 + 0.08, white);
    box(scene, x + 0.05, x + 0.08, y, y + h, d - w / 2, d + w / 2, pane);
    for (const k of [1 / 3, 2 / 3]) box(scene, x + 0.07, x + 0.1, y, y + h, d - w / 2 + w * k - 0.02, d - w / 2 + w * k + 0.02, white);
    box(scene, x + 0.07, x + 0.1, y + h / 2 - 0.02, y + h / 2 + 0.02, d - w / 2, d + w / 2, white);
    if (y < 2) {                                                            // window box
      box(scene, x, x + 0.3, y - 0.3, y - 0.08, d - w / 2, d + w / 2, green);
      for (const k of [-0.5, 0, 0.5]) flowers(x + 0.18, y - 0.02, d + k, 0.2, 7);
    }
  }

  // door, name board, hanging baskets and menu
  box(scene, FRONT, FRONT + 0.08, 0, 2.25, -5.35, -4.05, white);
  box(scene, FRONT + 0.05, FRONT + 0.12, 0, 2.15, -5.25, -4.15, green);
  box(scene, FRONT + 0.1, FRONT + 0.14, 1.25, 1.95, -5.05, -4.35, pane);
  box(scene, FRONT, FRONT + 0.6, 0, 0.1, -5.5, -3.9, mat('#b8b2a6'));
  onWall(scene, canvasTex(1024, 128, (g, w, h) => {
    g.fillStyle = '#1f4d3a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#f0b93a'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#f0b93a'; g.font = 'bold 66px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('THE GOLDEN CARABINER', w / 2, h / 2 + 4);
  }), -4.7, 2.95, 4.6, 0.575, 0.25);
  for (const d of [-5.9, -3.5]) {
    box(scene, FRONT, FRONT + 0.5, 2.3, 2.33, d - 0.015, d + 0.015, timber);
    box(scene, FRONT + 0.44, FRONT + 0.46, 1.95, 2.3, d - 0.01, d + 0.01, timber);
    flowers(FRONT + 0.45, 1.85, d, 0.28, 12);
  }
  box(scene, FRONT + 0.9, FRONT + 0.96, 0, 1.15, -3.75, -3.05, timber);
  onWall(scene, canvasTex(256, 384, (g, w, h) => {
    g.fillStyle = '#23302b'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff6e8'; g.textAlign = 'center'; g.font = 'bold 50px "Chalkboard SE", "Comic Sans MS", sans-serif';
    ['TODAY', 'stout', 'pies', 'sunshine'].forEach((s, i) => g.fillText(s, w / 2, 85 + i * 80));
  }), -3.4, 0.6, 0.62, 1, 0.97);
}

// a picnic bench, with a parasol if it's given a colour; seats: [side, along] for each person sitting
function picnic(scene, crowd, x, d, top, seats) {
  const wood = mat('#ffffff', { map: woodTex('#a9794a', '#6e4b29') }), leg = mat('#8a6038');
  box(scene, x - 0.42, x + 0.42, 0.74, 0.8, d - 1, d + 1, wood);
  for (const s of [-1, 1]) box(scene, x + s * 0.82 - 0.14, x + s * 0.82 + 0.14, 0.43, 0.48, d - 1, d + 1, wood);
  for (const e of [-0.75, 0.75]) {
    box(scene, x - 0.95, x + 0.95, 0.36, 0.43, d + e - 0.04, d + e + 0.04, leg);
    for (const s of [-1, 1]) {
      const l = box(scene, -0.04, 0.04, -0.42, 0.42, -0.05, 0.05, leg);
      l.position.set(x + s * 0.42, 0.37, -(d + e)); l.rotation.z = s * 0.42;
    }
  }
  if (top) {
    box(scene, x - 0.025, x + 0.025, 0.8, 2.5, d - 0.025, d + 0.025, mat('#f4efe4'));
    const shade = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.5, 8), mat(top)); shade.position.set(x, 2.6, -d); scene.add(shade);
  }
  for (const [side, along] of seats) {
    const p = makePerson({ drink: false }), s = p.scale.y;
    p.userData.legs.forEach((l) => (l.rotation.x = 1.45));
    p.position.set(x + side * 0.82, 0.48 - 0.8 * s, -(d + along)); p.rotation.y = side * Math.PI / 2;
    scene.add(p); crowd.push(p);
    const pint = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.17, 8), mat(along > 0 ? '#1a0d0a' : '#e9a23b'));
    pint.position.set(x + side * 0.22, 0.885, -(d + along)); scene.add(pint);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.045, 0.03, 8), mat('#f2e3c2'));
    head.position.set(x + side * 0.22, 0.98, -(d + along)); scene.add(head);
  }
}

// builds everything and returns the people, so level2.js can animate them
export function buildGarden(scene) {
  const crowd = [];
  scene.background = new THREE.Color('#8fd3f7');
  scene.fog = new THREE.Fog('#bfe6fa', 16, 45);
  scene.add(new THREE.HemisphereLight('#dff3ff', '#8a9a5a', 1.6));
  const sun = new THREE.DirectionalLight('#fff0cf', 2.4); sun.position.set(6, 9, -5); scene.add(sun);

  // lawn, with paving by the pub and under her feet
  box(scene, -30, 30, -0.1, 0, -30, 30, mat('#7fb552'));
  const slab = [mat('#cdbfa6'), mat('#c2b398'), mat('#d6c9b2')];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 14; j++) box(scene, FRONT + i, FRONT + i + 0.95, 0, 0.02, P0 + j, P0 + j + 0.95, slab[(i * 2 + j) % 3]);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) box(scene, -2.5 + i, -1.55 + i, 0, 0.012, -3 + j, -2.05 + j, slab[(i + j * 2) % 3]);
  pub(scene);

  // hedge and trees round the rest of the garden
  for (const [d0, d1] of [[P1, 16], [-20, P0]]) box(scene, FRONT - 0.6, FRONT + 0.3, 0, 1.7, d0, d1, mat('#3f7a35'));
  for (const [x, d, r] of [[-10, 6.5, 1.8], [-11, 9.5, 2.3], [-9.8, 12.5, 1.9], [-10, -11.5, 2], [-11, -15, 2.4], [-7, -17, 2]]) {
    box(scene, x - 0.15, x + 0.15, 0, 2, d - 0.15, d + 0.15, mat('#6b4f2a'));
    const t = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), mat(['#4f8a3a', '#5a9a3a', '#6aa84a'][Math.abs(Math.round(d)) % 3]));
    t.position.set(x, 1.8 + r * 0.7, -d); scene.add(t);
  }

  picnic(scene, crowd, -4.8, 3.1, '#c0392b', [[-1, -0.4], [1, 0.4], [-1, 0.5]]);
  picnic(scene, crowd, -4.9, -1.3, null, [[-1, -0.5], [1, 0.1], [-1, 0.5]]);
  picnic(scene, crowd, -4.2, -6.8, '#f2c230', [[-1, 0.3], [1, -0.3]]);
  for (const [x, d, turn] of [[-6.5, -3, 2.2], [-6.2, -2.4, 0.2]]) {   // chatting by the door
    const p = makePerson({ drink: true }); p.position.set(x, 0, -d); p.rotation.y = turn; scene.add(p); crowd.push(p);
  }

  // barrels of flowers
  for (const [x, d] of [[-7.2, -6.1], [-7.2, 1.3], [-2.9, -4.6]]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.6, 10), mat('#8a5a33')); b.position.set(x, 0.3, -d); scene.add(b);
    for (const y of [0.15, 0.45]) { const hoop = new THREE.Mesh(new THREE.CylinderGeometry(0.325, 0.325, 0.04, 10), mat('#444444')); hoop.position.set(x, y, -d); scene.add(hoop); }
    flowers(x, 0.68, d, 0.36, 14);
  }

  // rainbow bunting along the front of the pub, and bulbs strung out over the tables
  const flags = ['#d62828', '#ff9f1c', '#ffe14d', '#2a9d5f', '#3a86ff', '#8e4fc9'];
  const bunting = [];
  for (let i = 0; i < 44; i++) {
    bunting.push([FRONT + 0.7, 3.7 - Math.sin((i % 11) / 11 * Math.PI) * 0.3, -(P0 + i * 0.3), 1, 1, flags[i % 6]]);
  }
  const strands = [];
  for (const d of [-7, -0.3, 4]) {
    box(scene, -2.84, -2.76, 0, 3.1, d - 0.04, d + 0.04, mat('#5e3b1f'));
    strands.push([V(FRONT + 0.2, 3.3, -d), V(-2.8, 3.1, -d), 0.35, 12]);
  }
  strands.push([V(-2.8, 3.1, 7), V(-2.8, 3.1, 0.3), 0.35, 12], [V(-2.8, 3.1, 0.3), V(-2.8, 3.1, -4), 0.35, 12]);
  festoon(scene, strands, ['#fff3b0', '#ffe08a']);
  drawTogether(scene, new THREE.ConeGeometry(0.12, 0.26, 3).rotateX(Math.PI), bunting);
  drawTogether(scene, new THREE.IcosahedronGeometry(1, 1), leaves);
  drawTogether(scene, new THREE.IcosahedronGeometry(1, 0), petals);
  return crowd;
}
