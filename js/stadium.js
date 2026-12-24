// Level 3's setting: the pitch, goal, crowd and football. The ball starts at z = 0 and the goal line is at -GOAL.d.
import * as THREE from './three.module.js';
import { box, mat, canvasTex } from './world.js';
import { drawTogether } from './garden.js';

export const GOAL = { d: 11, half: 3.66, height: 2.44, post: 0.06 };
export const BALL = 0.16;                        // radius; a bit bigger than life so it's easy to see

function net(scene) {
  const { d, half, height } = GOAL, back = d + 1.7, pts = [], step = 0.24;
  const line = (x0, y0, d0, x1, y1, d1) => pts.push(x0, y0, -d0, x1, y1, -d1);
  for (let x = -half; x <= half + 0.01; x += step) { line(x, 0, back, x, height, back); line(x, height, d, x, height, back); }
  for (let y = 0; y <= height + 0.01; y += step) {
    line(-half, y, back, half, y, back);
    for (const s of [-half, half]) line(s, y, d, s, y, back);
  }
  for (let k = d; k <= back; k += step) {
    line(-half, height, k, half, height, k);
    for (const s of [-half, half]) line(s, 0, k, s, height, k);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45 })));
}

export function makeBall() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(BALL, 3), mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.15 })));
  const p = new THREE.IcosahedronGeometry(1, 0).attributes.position, seen = new Set(), black = new THREE.MeshBasicMaterial({ color: '#1a1a22' });
  for (let i = 0; i < p.count; i++) {            // a black patch on each of the 12 corners
    const v = new THREE.Vector3().fromBufferAttribute(p, i), key = v.toArray().map((n) => n.toFixed(2)).join();
    if (seen.has(key)) continue;
    seen.add(key);
    const m = new THREE.Mesh(new THREE.CircleGeometry(BALL * 0.36, 5), black);
    m.position.copy(v).multiplyScalar(BALL * 1.01); m.lookAt(v.multiplyScalar(2)); g.add(m);
  }
  return g;
}

// builds everything and returns the crowd, so level3.js can make it jump
export function buildStadium(scene) {
  const { d, half, height, post } = GOAL;
  scene.background = new THREE.Color('#8fd3f7');
  scene.fog = new THREE.Fog('#bfe6fa', 30, 80);
  scene.add(new THREE.HemisphereLight('#dff3ff', '#6f9a4a', 1.6));
  const sun = new THREE.DirectionalLight('#fff0cf', 2.2); sun.position.set(-6, 10, 6); scene.add(sun);

  // mown stripes and white lines
  const greens = [mat('#5fa843'), mat('#6cb64e')], white = new THREE.MeshBasicMaterial({ color: '#f7fff2' });
  for (let i = 0; i < 12; i++) box(scene, -30, 30, -0.1, 0, -12 + i * 2.75, -9.25 + i * 2.75, greens[i % 2]);
  const line = (x0, x1, d0, d1) => box(scene, x0, x1, 0, 0.006, d0, d1, white);
  line(-30, 30, d - 0.06, d + 0.06);
  line(-9.2, 9.2, d - 5.56, d - 5.44); line(-9.2, -9.08, d - 5.5, d); line(9.08, 9.2, d - 5.5, d);
  const spot = new THREE.Mesh(new THREE.CircleGeometry(0.16, 16), white); spot.rotation.x = -Math.PI / 2; spot.position.y = 0.008; scene.add(spot);

  // goal
  for (const s of [-1, 1]) box(scene, s * (half + post) - post, s * (half + post) + post, 0, height + post * 2, d - post, d + post, white);
  box(scene, -half - post * 2, half + post * 2, height, height + post * 2, d - post, d + post, white);
  net(scene);

  // advertising boards
  const ads = [['GAY STOUT', '#120807', '#f0b93a'], ['THE GOLDEN CARABINER', '#1f4d3a', '#f0b93a'], ['DUMPLING HATCH', '#f4f1ea', '#c9342f'], ['MARKET ROAD BAR', '#6a2c70', '#ffffff']];
  for (let i = 0; i < 6; i++) {
    const [text, bg, fg] = ads[i % 4];
    const tex = canvasTex(1024, 160, (g, w, h) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = 'bold 84px Georgia, serif'; g.fillText(text, w / 2, h / 2 + 4, w - 60);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 0.92), new THREE.MeshBasicMaterial({ map: tex }));
    m.position.set(-15 + i * 6, 0.5, -(d + 4)); scene.add(m);
  }

  // the stand and everyone in it
  const crowd = new THREE.Group(), bodies = [], heads = [];
  const tops = ['#ef476f', '#118ab2', '#ffd166', '#8e4fc9', '#ffffff', '#ff9f43', '#06d6a0', '#2b2d42'], skins = ['#f1c7a5', '#d9a07a', '#a8714f', '#7a4b33'];
  for (let row = 0; row < 9; row++) {
    const y = 0.7 + row * 0.62, at = d + 5.5 + row * 0.9;
    box(scene, -24, 24, 0, y, at - 0.45, at + 0.45, mat(row % 2 ? '#9aa3ad' : '#8b949e'));
    for (let x = -22 + (row % 2) * 0.4; x < 22; x += 0.8) {
      if (Math.random() < 0.08) continue;
      const px = x + (Math.random() - 0.5) * 0.2, h = 0.75 + Math.random() * 0.2;
      bodies.push([px, y + h / 2, -at, 0.46, h, tops[Math.random() * tops.length | 0]]);
      heads.push([px, y + h + 0.16, -at, 0.17, 0.19, skins[Math.random() * skins.length | 0]]);
    }
  }
  drawTogether(crowd, new THREE.BoxGeometry(1, 1, 1), bodies);
  drawTogether(crowd, new THREE.IcosahedronGeometry(1, 0), heads);
  scene.add(crowd);
  box(scene, -25, 25, 9.2, 9.5, d + 5, d + 15, mat('#3d5a80')); box(scene, -25, 25, 0, 9.2, d + 14, d + 15, mat('#5c7391'));
  for (const x of [-18, -6, 6, 18]) box(scene, x - 0.12, x + 0.12, 0, 9.2, d + 13.6, d + 13.9, mat('#dfe6ee'));

  // rainbow bunting along the roof
  const flags = ['#d62828', '#ff9f1c', '#ffe14d', '#2a9d5f', '#3a86ff', '#8e4fc9'], bunting = [];
  for (let i = 0; i < 80; i++) bunting.push([-20 + i * 0.5, 9 - Math.sin((i % 10) / 10 * Math.PI) * 0.4, -(d + 4.9), 1, 1, flags[i % 6]]);
  drawTogether(scene, new THREE.ConeGeometry(0.2, 0.45, 3).rotateX(Math.PI), bunting);
  return crowd;
}
