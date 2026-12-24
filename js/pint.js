// The pint: a glass whose stout and foam stay level with the ground however far it's tipped.
// Depths (u) run down the glass: 0 = rim, 1 = base. Tipping leans the rim towards +z.
import * as THREE from './three.module.js';

export const HEIGHT = 0.2;
const FOAM = 0.07;                              // thickness of the head
const PROFILE = [[0, .055], [.2, .057], [.45, .046], [.65, .040], [.9, .040], [1, .042]];
const AROUND = 32, DOWN = 10;

function radius(u) {
  for (let i = 1; i < PROFILE.length; i++) {
    const [a, x] = PROFILE[i - 1], [b, y] = PROFILE[i];
    if (u <= b) return x + (y - x) * (u - a) / (b - a);
  }
  return PROFILE[PROFILE.length - 1][1];
}

function lathe(scale, material) {
  const pts = [];
  for (let i = 0; i <= 30; i++) { const u = 1 - i / 30; pts.push(new THREE.Vector2(radius(u) * scale, (1 - u) * HEIGHT)); }
  return new THREE.Mesh(new THREE.LatheGeometry(pts, 48), material);
}

// The label wraps round the glass. The middle of the G in GAY sits exactly on the target depth.
function labelTex(target) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 700;
  const g = c.getContext('2d'), y = target * c.height;
  const text = (s, size, x, base) => {
    g.font = `bold ${size}px Georgia, serif`;
    g.strokeText(s, x, base); g.fillText(s, x, base);
  };
  g.fillStyle = '#f0b93a'; g.strokeStyle = '#2a1408'; g.lineWidth = 8; g.lineJoin = 'round';
  g.font = 'bold 98px Georgia, serif';
  const m = g.measureText('G'), gx = c.width / 4;              // a quarter of the way round faces +x
  const left = gx - m.width / 2, word = g.measureText('GAY').width;
  text('GAY', 98, left, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  g.textAlign = 'center';
  text('STOUT', 52, left + word / 2, y + 106);
  // carabiner
  g.translate(left + word / 2, y - 112); g.rotate(.35); g.scale(48, 48);
  g.strokeStyle = '#f0b93a'; g.lineCap = 'round'; g.lineWidth = .2; g.beginPath();
  g.moveTo(.36, -.5); g.bezierCurveTo(.34, -1.08, -.52, -1.08, -.52, -.45);
  g.lineTo(-.38, .5); g.bezierCurveTo(-.3, 1.02, .42, 1.02, .42, .45); g.stroke();
  g.lineWidth = .09; g.beginPath(); g.moveTo(.42, .45); g.lineTo(.36, -.5); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return { t, wordAngle: (word - m.width) / 2 / c.width * Math.PI * 2 };
}

function liquid(color) {
  const geo = new THREE.BufferGeometry(), idx = [], row = AROUND + 1;
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(row * (DOWN + 2) * 3), 3));
  // row 0 is the middle of the surface, row 1 its edge, the rest run down the inside of the glass
  for (let j = 0; j <= DOWN; j++) for (let i = 0; i < AROUND; i++) {
    const a = j * row + i, b = a + row; idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  geo.setIndex(idx);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
  m.frustumCulled = false;
  return m;
}

export class Pint {
  constructor(target) {
    this.group = new THREE.Group();
    this.stout = liquid('#120807'); this.foam = liquid('#ead9b4');
    this.rim = new THREE.Mesh(new THREE.TorusGeometry(radius(0), 0.0015, 6, 48), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 }));
    this.rim.rotation.x = Math.PI / 2; this.rim.position.y = HEIGHT;
    const { t, wordAngle } = labelTex(target);
    this.wordAngle = wordAngle;
    this.label = lathe(1.03, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
    this.label.renderOrder = 2;
    const glass = lathe(1.02, new THREE.MeshStandardMaterial({ color: '#dff1ff', transparent: true, opacity: 0.12, roughness: 0.1, depthWrite: false }));
    glass.renderOrder = 1;
    this.group.add(this.stout, this.foam, glass, this.label, this.rim);
  }

  // how far to tip the glass so the drink just reaches the lip
  tiltFor(level) { return Math.min(1.35, Math.atan(Math.max(0, level - FOAM) * HEIGHT / radius(0))); }

  // where the lip touching the mouth is, measured from the base, at this tilt
  lip(tilt) {
    return new THREE.Vector3(0, HEIGHT * Math.cos(tilt) - radius(0) * Math.sin(tilt), HEIGHT * Math.sin(tilt) + radius(0) * Math.cos(tilt));
  }

  // turned: 0 = the G faces +x, 1 = the whole word does
  set(level, tilt, turned) {
    this.group.rotation.x = tilt;
    this.label.rotation.y = -this.wordAngle * turned;
    const slope = Math.tan(tilt) / HEIGHT;
    this.fill(this.foam, level - FOAM, level, slope);
    this.fill(this.stout, level, null, slope);
  }

  // fill between two surfaces that are flat to the ground; no bottom = down to the base
  fill(mesh, top, bottom, slope) {
    const p = mesh.geometry.attributes.position, row = AROUND + 1;
    const edge = (u0, cos) => {
      let u = u0;
      for (let k = 0; k < 12; k++) u = (u + Math.min(1, Math.max(0, u0 - radius(u) * cos * slope))) / 2;
      return u;
    };
    for (let i = 0; i < row; i++) {
      const a = i / AROUND * Math.PI * 2, cos = Math.cos(a), sin = Math.sin(a);
      const from = edge(top, cos), to = bottom === null ? 1 : edge(bottom, cos);
      p.setXYZ(i, 0, (1 - Math.min(1, Math.max(0, top))) * HEIGHT, 0);
      for (let j = 0; j <= DOWN; j++) {
        const u = from + (to - from) * j / DOWN, r = radius(u) * .985;
        p.setXYZ((j + 1) * row + i, r * sin, (1 - u) * HEIGHT, r * cos);
      }
    }
    p.needsUpdate = true;
  }
}
