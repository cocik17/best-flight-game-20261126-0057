// aircraft.js — the Kestrel KV-01 bush plane, built from three.js primitives.
// Nose points toward -Z (three.js forward). Warm cream livery, teal stripe.
import * as THREE from 'three';
import { CONFIG } from './config.js';

export function buildAircraft(scene) {
  const cream = new THREE.MeshLambertMaterial({ color: CONFIG.colours.planeCream, flatShading: true });
  const teal = new THREE.MeshLambertMaterial({ color: CONFIG.colours.planeTeal, flatShading: true });
  const dark = new THREE.MeshLambertMaterial({ color: CONFIG.colours.planeDark });
  const glass = new THREE.MeshLambertMaterial({ color: 0x18242e, flatShading: true });
  const group = new THREE.Group();
  group.name = 'kestrel';

  // Fuselage: tapered cylinder along Z, nose at -Z.
  const fus = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 7.2, 10), cream);
  fus.rotation.x = Math.PI / 2;
  fus.position.z = 0.4;
  group.add(fus);
  // Nose cone + spinner.
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.6, 10), teal);
  nose.rotation.x = -Math.PI / 2;
  nose.position.z = -3.9;
  group.add(nose);
  // Tail cone taper.
  const tail = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2.4, 10), cream);
  tail.rotation.x = Math.PI / 2;
  tail.position.z = 5.0;
  group.add(tail);
  // Teal stripe along the fuselage.
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.28, 6.4), teal);
  stripe.position.set(0, -0.15, 0.2);
  group.add(stripe);
  // Cabin + dark windows.
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.0, 2.6), cream);
  cabin.position.set(0, 0.85, 0.6);
  group.add(cabin);
  const winSide = new THREE.BoxGeometry(1.96, 0.55, 1.1);
  const winL = new THREE.Mesh(winSide, glass); winL.position.set(0, 0.95, 0.1); group.add(winL);
  const winFront = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 0.15), glass);
  winFront.position.set(0, 0.95, -0.75); group.add(winFront);

  // Main wing: flat box with slight dihedral, teal tips.
  const wing = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.22, 2.3), cream);
  wing.position.set(0, 0.35, -0.2);
  wing.rotation.z = 0;
  group.add(wing);
  for (const s of [-1, 1]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.24, 2.3), teal);
    tip.position.set(s * 6.35, 0.35 + Math.abs(s) * 0.28, -0.2);
    tip.rotation.z = -s * 0.06;
    group.add(tip);
  }
  // Horizontal + vertical tail.
  const hTail = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 1.4), cream);
  hTail.position.set(0, 0.35, 5.6);
  group.add(hTail);
  const vTail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 1.6), teal);
  vTail.position.set(0, 1.2, 5.6);
  group.add(vTail);

  // Propeller: hub + 2 blades, spins with throttle. Blades are
  // semi-transparent and a faint disc sits in the prop plane, so a frozen
  // frame reads as a spinning prop instead of a black bar.
  const prop = new THREE.Group();
  prop.position.set(0, 0, -4.85);
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), dark);
  prop.add(hub);
  const bladeMat = new THREE.MeshLambertMaterial({ color: CONFIG.colours.planeDark, transparent: true, opacity: 0.55 });
  const bladeGeo = new THREE.BoxGeometry(0.32, 4.6, 0.12);
  const blade = new THREE.Mesh(bladeGeo, bladeMat);
  prop.add(blade);
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(2.3, 28),
    new THREE.MeshBasicMaterial({ color: 0x2c2f36, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false })
  );
  prop.add(disc);
  group.add(prop);

  // Landing gear: 3 struts + wheels, retracts visually with G.
  const gear = new THREE.Group();
  const strutGeo = new THREE.CylinderGeometry(0.09, 0.09, 1.6, 6);
  const wheelGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.35, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const s of [-1, 1]) {
    const strut = new THREE.Mesh(strutGeo, dark);
    strut.position.set(s * 0.9, -1.5, -0.6);
    strut.rotation.z = s * 0.25;
    gear.add(strut);
    const wheel = new THREE.Mesh(wheelGeo, dark);
    wheel.position.set(s * 1.25, -2.25, -0.6);
    gear.add(wheel);
  }
  const tailStrut = new THREE.Mesh(strutGeo, dark);
  tailStrut.position.set(0, -1.3, 5.2); tailStrut.rotation.x = 0.3;
  gear.add(tailStrut);
  const tailWheel = new THREE.Mesh(wheelGeo, dark);
  tailWheel.scale.setScalar(0.5);
  tailWheel.position.set(0, -1.95, 5.5);
  gear.add(tailWheel);
  group.add(gear);

  // Wingtip nav lights (emissive) + landing light.
  const red = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2211 }));
  red.position.set(-6.8, 0.4, -0.2); group.add(red);
  const green = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0x22ff66 }));
  green.position.set(6.8, 0.4, -0.2); group.add(green);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff6c0 }));
  lamp.position.set(0, -0.4, -4.6); group.add(lamp);

  scene.add(group);
  let propAngle = 0;
  return {
    group, prop,
    update(dt, speed, throttle, gearDown) {
      propAngle += dt * (4 + throttle * 55);
      prop.rotation.z = propAngle;
      gear.visible = gearDown;
    },
  };
}
