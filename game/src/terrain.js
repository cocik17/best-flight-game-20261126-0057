// terrain.js — seeded heightfield valley + river, lake, runway, village, trees.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { makeRng } from './rng.js';

const SIZE = CONFIG.worldSize;
const HALF = SIZE / 2;

// --- Seeded value-noise lattice (deterministic, seeded only) -------------
const rng = makeRng(CONFIG.seed * 1013 + 5);
const GRID = 64;
const lattice = new Float32Array(GRID * GRID);
for (let i = 0; i < lattice.length; i++) lattice[i] = rng.next();

function fade(t) { return t * t * (3 - 2 * t); }
function wrap(v) { v = v % GRID; return v < 0 ? v + GRID : v; }
function noise2(x, z) {
  const gx = wrap(((x / SIZE) + 0.5) * GRID);
  const gz = wrap(((z / SIZE) + 0.5) * GRID);
  const x0 = Math.floor(gx), z0 = Math.floor(gz);
  const x1 = (x0 + 1) % GRID, z1 = (z0 + 1) % GRID;
  const fx = fade(gx - x0), fz = fade(gz - z0);
  const a = lattice[z0 * GRID + x0], b = lattice[z0 * GRID + x1];
  const c = lattice[z1 * GRID + x0], d = lattice[z1 * GRID + x1];
  return (a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz) * 2 - 1;
}
function fbm(x, z) {
  let v = 0, amp = 1, f = 1, tot = 0;
  for (let o = 0; o < 4; o++) { v += noise2(x * f, z * f) * amp; tot += amp; amp *= 0.5; f *= 2.03; }
  return v / tot;
}
function riverX(z) { return 140 * Math.sin(z * 0.0011) + 60 * Math.sin(z * 0.00037); }
function smoothstep(a, b, t) { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); }

export function heightAt(x, z) {
  x = Math.max(-HALF, Math.min(HALF, x));
  z = Math.max(-HALF, Math.min(HALF, z));
  let h = CONFIG.baseHeight + fbm(x * 0.9 + 31, z * 0.9 + 17) * 55;
  // Bowl: valley walls rise to the sides and at the far ends.
  h += Math.pow(Math.abs(x) / HALF, 2.2) * 420;
  h += Math.pow(Math.abs(z) / HALF, 3.0) * 170;
  // River carves the valley floor.
  const dRiver = Math.abs(x - riverX(z));
  h -= 26 * Math.exp(-(dRiver * dRiver) / (150 * 150));
  // Flyable corridor along the river: cap the height near the centreline.
  const corridor = 1 - smoothstep(60, 220, dRiver);
  h = h + (Math.min(h, 88) - h) * corridor;
  // Flatten the runway strip.
  const rw = CONFIG.runway;
  const dxR = Math.max(0, Math.abs(x - rw.x) - rw.width / 2 - 30);
  const dzR = Math.max(0, Math.abs(z - rw.z) - rw.length / 2 - 30);
  const dR = Math.sqrt(dxR * dxR + dzR * dzR);
  h = h + (rw.height - h) * (1 - smoothstep(0, 130, dR));
  // Flatten the lake basin.
  const dL = Math.hypot(x - CONFIG.lake.x, z - CONFIG.lake.z);
  h = h + (38 - h) * (1 - smoothstep(180, 330, dL));
  // Flatten the village pad area.
  const dP = Math.hypot(x - CONFIG.pad.x, z - CONFIG.pad.z);
  h = h + (41 - h) * (1 - smoothstep(20, 120, dP));
  return h;
}

function groundColour(x, z, h) {
  const c = new THREE.Color();
  const n = fbm(x * 0.02 + 7, z * 0.02 + 3) * 0.5 + 0.5;
  if (h < 44) c.setHex(CONFIG.colours.sand);
  else if (h < 95) c.setHex(CONFIG.colours.grass).lerp(new THREE.Color(CONFIG.colours.grassDry), n * 0.6);
  else if (h < 190) c.setHex(CONFIG.colours.grassDry).lerp(new THREE.Color(CONFIG.colours.rock), (h - 95) / 95 * 0.5);
  else c.setHex(CONFIG.colours.rock);
  // Riverbanks stay sandy green.
  if (Math.abs(x - riverX(z)) < 90 && h < 55) c.lerp(new THREE.Color(CONFIG.colours.sand), 0.4);
  return c;
}

export function buildTerrain(scene) {
  const group = new THREE.Group();
  group.name = 'terrain';

  // --- Ground mesh ---------------------------------------------------------
  const seg = CONFIG.terrainSegments;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colours = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = heightAt(x, z);
    pos.setY(i, h);
    const c = groundColour(x, z, h);
    colours[i * 3] = c.r; colours[i * 3 + 1] = c.g; colours[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  group.add(ground);

  // --- River ribbon --------------------------------------------------------
  const riverPts = [];
  const riverCols = [];
  const riverIdx = [];
  const steps = 80, rwHalf = 34;
  for (let i = 0; i <= steps; i++) {
    const z = -HALF + (i / steps) * SIZE;
    const cx = riverX(z);
    const y = Math.max(heightAt(cx, z), 40.0) + 0.7;
    riverPts.push(cx - rwHalf, y, z, cx + rwHalf, y, z);
    riverCols.push(0.23, 0.61, 0.84, 0.23, 0.61, 0.84);
    if (i < steps) { const a = i * 2; riverIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const rGeo = new THREE.BufferGeometry();
  rGeo.setAttribute('position', new THREE.Float32BufferAttribute(riverPts, 3));
  rGeo.setAttribute('color', new THREE.Float32BufferAttribute(riverCols, 3));
  rGeo.setIndex(riverIdx);
  rGeo.computeVertexNormals();
  group.add(new THREE.Mesh(rGeo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));

  // --- Lake disc -----------------------------------------------------------
  const lake = new THREE.Mesh(
    new THREE.CircleGeometry(CONFIG.lake.radius, 40),
    new THREE.MeshLambertMaterial({ color: CONFIG.colours.water })
  );
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(CONFIG.lake.x, CONFIG.lake.y, CONFIG.lake.z);
  group.add(lake);

  // --- Runway --------------------------------------------------------------
  const rw = CONFIG.runway;
  const strip = new THREE.Mesh(
    new THREE.PlaneGeometry(rw.width, rw.length),
    new THREE.MeshLambertMaterial({ color: CONFIG.colours.runway })
  );
  strip.rotation.x = -Math.PI / 2;
  strip.position.set(rw.x, rw.height + 0.3, rw.z);
  group.add(strip);
  // Centreline dashes + threshold bars.
  const markMat = new THREE.MeshBasicMaterial({ color: CONFIG.colours.runwayMark });
  for (let dz = -rw.length / 2 + 40; dz < rw.length / 2 - 20; dz += 60) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(3, 26), markMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(rw.x, rw.height + 0.45, rw.z + dz);
    group.add(dash);
  }
  for (const end of [-1, 1]) {
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(rw.width - 8, 8), markMat);
    bar.rotation.x = -Math.PI / 2;
    bar.position.set(rw.x, rw.height + 0.45, rw.z + end * (rw.length / 2 - 18));
    group.add(bar);
  }
  // Windsock beside the runway.
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 14, 6), new THREE.MeshLambertMaterial({ color: 0xdddddd }));
  pole.position.set(rw.x + 34, rw.height + 7, rw.z - rw.length / 2 + 60);
  group.add(pole);
  const sock = new THREE.Mesh(new THREE.ConeGeometry(2.2, 9, 8), new THREE.MeshLambertMaterial({ color: 0xff7a1a }));
  sock.rotation.z = Math.PI / 2 - 0.35;
  sock.position.set(rw.x + 34 + 4.5, rw.height + 12.5, rw.z - rw.length / 2 + 60);
  group.add(sock);

  // --- Village: Pinehollow (~10 houses) + supply pad -----------------------
  const village = new THREE.Group();
  const vRng = makeRng(CONFIG.seed * 77 + 11);
  const wallCols = [0xe8dcc0, 0xd9e6e8, 0xf0d9b5, 0xe6c8c8];
  const roofCols = [0xa34d2d, 0x7a4a2b, 0x4d6b8a, 0x8a2f2f];
  for (let i = 0; i < 10; i++) {
    const hx = CONFIG.pad.x - 90 + vRng.range(-70, 90);
    const hz = CONFIG.pad.z - 40 + vRng.range(-90, 90);
    if (Math.hypot(hx - CONFIG.pad.x, hz - CONFIG.pad.z) < 42) continue;
    const hy = heightAt(hx, hz);
    const w = vRng.range(9, 14), d = vRng.range(8, 12), hgt = vRng.range(5, 7);
    const house = new THREE.Group();
    const walls = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, d), new THREE.MeshLambertMaterial({ color: vRng.pick(wallCols) }));
    walls.position.y = hgt / 2;
    house.add(walls);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 4.5, 4), new THREE.MeshLambertMaterial({ color: vRng.pick(roofCols), flatShading: true }));
    roof.position.y = hgt + 2.2;
    roof.rotation.y = Math.PI / 4;
    house.add(roof);
    house.position.set(hx, hy, hz);
    house.rotation.y = vRng.range(0, Math.PI);
    village.add(house);
  }
  group.add(village);
  // Supply pad: orange disc + white ring.
  const padY = heightAt(CONFIG.pad.x, CONFIG.pad.z) + 0.4;
  const pad = new THREE.Mesh(new THREE.CircleGeometry(CONFIG.pad.radius, 32), new THREE.MeshLambertMaterial({ color: CONFIG.colours.pad }));
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(CONFIG.pad.x, padY, CONFIG.pad.z);
  group.add(pad);
  const padRing = new THREE.Mesh(new THREE.RingGeometry(CONFIG.pad.radius - 3, CONFIG.pad.radius, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
  padRing.rotation.x = -Math.PI / 2;
  padRing.position.set(CONFIG.pad.x, padY + 0.15, CONFIG.pad.z);
  group.add(padRing);

  // --- Trees: instanced cones + trunks on low slopes -----------------------
  const tRng = makeRng(CONFIG.seed * 331 + 3);
  const treeSpots = [];
  let guard = 0;
  while (treeSpots.length < 340 && guard++ < 6000) {
    const x = tRng.range(-1850, 1850), z = tRng.range(-1850, 1850);
    const h = heightAt(x, z);
    if (h < 46 || h > 165) continue;
    if (Math.abs(x - rw.x) < 120 && Math.abs(z - rw.z) < rw.length / 2 + 80) continue;
    if (Math.hypot(x - CONFIG.lake.x, z - CONFIG.lake.z) < CONFIG.lake.radius + 40) continue;
    if (Math.hypot(x - CONFIG.pad.x, z - CONFIG.pad.z) < 130) continue;
    if (Math.abs(x - riverX(z)) < 55) continue;
    treeSpots.push({ x, z, h, s: tRng.range(0.7, 1.5) });
  }
  const dummy = new THREE.Object3D();
  const trunkGeo = new THREE.CylinderGeometry(0.7, 1.0, 5, 5);
  const leafGeo = new THREE.ConeGeometry(4.2, 13, 6);
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: CONFIG.colours.treeTrunk }), treeSpots.length);
  const leaves = new THREE.InstancedMesh(leafGeo, new THREE.MeshLambertMaterial({ color: CONFIG.colours.treeLeaf, flatShading: true }), treeSpots.length);
  treeSpots.forEach((t, i) => {
    dummy.position.set(t.x, t.h + 2.5 * t.s, t.z); dummy.scale.setScalar(t.s); dummy.rotation.y = 0; dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    dummy.position.set(t.x, t.h + (5 + 6.5) * t.s, t.z); dummy.updateMatrix();
    leaves.setMatrixAt(i, dummy.matrix);
  });
  group.add(trunks); group.add(leaves);

  scene.add(group);
  return { group, runway: CONFIG.runway, pad: CONFIG.pad, lake: CONFIG.lake };
}
