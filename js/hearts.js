// Hearts to collect along the run. Positions are in level1.js.
import * as THREE from './three.module.js';
import { laneX } from './level1.js';

const REACH_X = 0.45, REACH_D = 0.4;   // how close counts as collecting it

function heartGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.17);
  s.bezierCurveTo(-0.3, 0.05, -0.17, 0.25, 0, 0.1);
  s.bezierCurveTo(0.17, 0.25, 0.3, 0.05, 0, -0.17);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false, curveSegments: 6 });
  g.center();
  return g;
}

export class Hearts {
  constructor(scene, spots) {
    const geo = heartGeometry();
    const mat = new THREE.MeshStandardMaterial({ color: '#ff4fa3', emissive: '#ff2f8f', emissiveIntensity: 0.7, flatShading: true });
    this.items = spots.map(([d, lane]) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(laneX(lane, d), 1.15, -d);
      scene.add(mesh);
      return { d, x: mesh.position.x, mesh };
    });
    this.reset();
  }

  get total() { return this.items.length; }

  reset() {
    this.count = 0;
    for (const h of this.items) h.mesh.visible = true;
  }

  update(t) {
    for (const h of this.items) {
      h.mesh.rotation.y = Math.sin(t * 2 + h.d) * 0.7;
      h.mesh.position.y = 1.15 + Math.sin(t * 3 + h.d) * 0.05;
    }
  }

  // true if a heart was picked up at this position
  collect(px, pd) {
    for (const h of this.items) {
      if (h.mesh.visible && Math.abs(h.x - px) < REACH_X && Math.abs(h.d - pd) < REACH_D) {
        h.mesh.visible = false; this.count++;
        return true;
      }
    }
    return false;
  }
}
