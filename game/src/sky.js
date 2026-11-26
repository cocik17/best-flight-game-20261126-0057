// sky.js — gradient sky dome, sun disc, drifting clouds, valley lighting.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { makeRng } from './rng.js';

export function buildSky(scene) {
  // Gradient dome: big sphere, vertex colours top->horizon, BackSide.
  const geo = new THREE.SphereGeometry(4200, 24, 16);
  const pos = geo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const top = new THREE.Color(CONFIG.colours.skyTop);
  const bot = new THREE.Color(CONFIG.colours.skyBottom);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = Math.max(0, Math.min(1, (pos.getY(i) / 4200) * 1.6 + 0.25));
    c.copy(bot).lerp(top, t);
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const dome = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }));
  scene.add(dome);

  // Sun disc + warm directional light from the same direction.
  const sunDir = new THREE.Vector3(0.45, 0.62, -0.55).normalize();
  const sun = new THREE.Mesh(
    new THREE.CircleGeometry(150, 32),
    new THREE.MeshBasicMaterial({ color: CONFIG.colours.sun, fog: false })
  );
  sun.position.copy(sunDir).multiplyScalar(3900);
  sun.lookAt(0, 0, 0);
  scene.add(sun);

  const dir = new THREE.DirectionalLight(0xfff2d0, 1.6);
  dir.position.copy(sunDir).multiplyScalar(1000);
  scene.add(dir);
  scene.add(new THREE.HemisphereLight(0xbfd9ff, 0x5d7a4a, 0.9));
  scene.fog = new THREE.Fog(0xcfe0ea, 1400, 4200);

  // Clouds: flat white blobs drifting slowly.
  const rng = makeRng(CONFIG.seed * 13 + 2);
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 });
  const clouds = [];
  for (let i = 0; i < 14; i++) {
    const g = new THREE.Group();
    const n = 3 + rng.int(0, 3);
    for (let j = 0; j < n; j++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(rng.range(28, 60), 10, 8), cloudMat);
      s.position.set(j * rng.range(30, 55) - n * 20, rng.range(-6, 6), rng.range(-25, 25));
      s.scale.y = 0.45;
      g.add(s);
    }
    g.position.set(rng.range(-1800, 1800), rng.range(380, 620), rng.range(-1800, 1800));
    g.userData.drift = rng.range(1.5, 4);
    scene.add(g);
    clouds.push(g);
  }
  return {
    update(dt) {
      for (const cl of clouds) {
        cl.position.x += cl.userData.drift * dt;
        if (cl.position.x > 2100) cl.position.x = -2100;
      }
    },
  };
}
