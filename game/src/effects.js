// effects.js — particle bursts: crash smoke, ring sparkle, landing dust.
// One THREE.Points pool, seeded colours, no textures (vertex-coloured).
import * as THREE from 'three';
import { makeRng } from './rng.js';

export function createEffects(scene) {
  const MAX = 400;
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(MAX * 3);
  const colours = new Float32Array(MAX * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({ size: 3.2, vertexColors: true, transparent: true, opacity: 0.9, sizeAttenuation: true }));
  points.frustumCulled = false;
  scene.add(points);
  const parts = [];
  for (let i = 0; i < MAX; i++) parts.push({ life: 0, vx: 0, vy: 0, vz: 0, r: 0, g: 0, b: 0 });
  let cursor = 0;
  const rng = makeRng(99);

  function spawn(x, y, z, vx, vy, vz, life, r, g, b) {
    const p = parts[cursor];
    p.life = life; p.vx = vx; p.vy = vy; p.vz = vz; p.r = r; p.g = g; p.b = b;
    positions[cursor * 3] = x; positions[cursor * 3 + 1] = y; positions[cursor * 3 + 2] = z;
    cursor = (cursor + 1) % MAX;
  }
  return {
    burst(pos, kind) {
      const n = kind === 'crash' ? 90 : kind === 'ring' ? 50 : 30;
      for (let i = 0; i < n; i++) {
        const a = rng.next() * Math.PI * 2, e = rng.next() * Math.PI - Math.PI / 2;
        const sp = kind === 'crash' ? rng.range(4, 16) : rng.range(3, 10);
        const vx = Math.cos(a) * Math.cos(e) * sp, vy = Math.abs(Math.sin(e)) * sp + 3, vz = Math.sin(a) * Math.cos(e) * sp;
        if (kind === 'crash') spawn(pos.x, pos.y, pos.z, vx, vy, vz, rng.range(1.5, 3), 0.25, 0.25, 0.25);
        else if (kind === 'ring') spawn(pos.x, pos.y, pos.z, vx, vy, vz, rng.range(0.6, 1.2), 1.0, 0.85, 0.2);
        else spawn(pos.x, pos.y - 1, pos.z, vx * 0.5, 1.5, vz * 0.5, rng.range(0.5, 1), 0.8, 0.75, 0.6);
      }
    },
    update(dt) {
      for (let i = 0; i < MAX; i++) {
        const p = parts[i];
        if (p.life <= 0) { positions[i * 3 + 1] = -10000; continue; }
        p.life -= dt;
        positions[i * 3] += p.vx * dt;
        positions[i * 3 + 1] += p.vy * dt;
        positions[i * 3 + 2] += p.vz * dt;
        p.vy -= 2 * dt;
        const f = Math.max(0, p.life);
        colours[i * 3] = p.r * f; colours[i * 3 + 1] = p.g * f; colours[i * 3 + 2] = p.b * f;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
    },
  };
}
