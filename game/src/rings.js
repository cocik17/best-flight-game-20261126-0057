// rings.js — glowing ring meshes + pass detection + active-ring highlight.
import * as THREE from 'three';
import { CONFIG } from './config.js';

export function buildRings(scene) {
  const group = new THREE.Group();
  group.name = 'rings';
  const meshes = CONFIG.rings.map((r, i) => {
    const ring = new THREE.Group();
    const torus = new THREE.Mesh(
      new THREE.TorusGeometry(r.radius, 1.6, 10, 40),
      new THREE.MeshBasicMaterial({ color: CONFIG.colours.ring })
    );
    ring.add(torus);
    // Support posts so the ring reads as a physical gate.
    const postMat = new THREE.MeshLambertMaterial({ color: 0x555a60 });
    for (const s of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 26, 6), postMat);
      post.position.set(s * r.radius, -r.radius / 2 - 8, 0);
      ring.add(post);
    }
    // Number board above the ring.
    const canvas = document.createElement('canvas');
    canvas.width = 128; canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#111'; ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#ffc21a'; ctx.font = 'bold 84px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), 64, 68);
    const tex = new THREE.CanvasTexture(canvas);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
    board.position.y = r.radius + 12;
    ring.add(board);
    ring.position.set(r.x, r.y, r.z);
    // Face the ring toward the previous waypoint so the plane flies through it.
    const prev = i === 0 ? { x: CONFIG.runway.x, z: CONFIG.runway.z + 300 } : CONFIG.rings[i - 1];
    ring.lookAt(prev.x, r.y, prev.z);
    group.add(ring);
    return { def: r, group: ring, torus, passed: false };
  });
  scene.add(group);
  let activeIndex = 0;
  return {
    meshes, group,
    setActive(index) {
      activeIndex = index;
      meshes.forEach((m, i) => {
        m.torus.material.color.setHex(i === index ? CONFIG.colours.ringNext : CONFIG.colours.ring);
        const s = i === index ? 1.12 : 1;
        m.torus.scale.setScalar(s);
      });
    },
    reset() { meshes.forEach(m => { m.passed = false; }); this.setActive(0); },
    // Pass = aircraft within the torus plane and inside its radius.
    checkPass(pos, prevPos) {
      if (activeIndex >= meshes.length) return -1;
      const m = meshes[activeIndex];
      if (m.passed) return -1;
      const c = new THREE.Vector3(m.def.x, m.def.y, m.def.z);
      const n = new THREE.Vector3();
      m.group.getWorldDirection(n); // torus faces +Z of its group
      const dPrev = new THREE.Vector3().copy(prevPos).sub(c).dot(n);
      const dNow = new THREE.Vector3().copy(pos).sub(c).dot(n);
      if (dPrev > 0 && dNow <= 0) { // crossed the plane heading through
        const radial = new THREE.Vector3().copy(pos).sub(c).addScaledVector(n, -dNow).length();
        if (radial < m.def.radius + 3) { m.passed = true; return activeIndex; }
      }
      return -1;
    },
  };
}
