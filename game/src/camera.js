// camera.js — chase rig (smooth follow) + cockpit rig (pilot head +
// simple dashboard and canopy struts in front of the lens).
import * as THREE from 'three';
import { forwardOf } from './flight.js';

export function createCameraRig(scene) {
  const camera = new THREE.PerspectiveCamera(62, 1280 / 800, 0.1, 9000);
  scene.add(camera);
  // Cockpit furniture: dashboard + two canopy struts, parented to the camera.
  const cockpit = new THREE.Group();
  const dashMat = new THREE.MeshLambertMaterial({ color: 0x23272e });
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.42, 0.22), dashMat);
  dash.position.set(0, -0.72, -1.45);
  cockpit.add(dash);
  // Six little gauge faces on the dash.
  const gaugeMat = new THREE.MeshBasicMaterial({ color: 0x9fe8ff });
  for (let i = -2; i <= 2; i++) {
    const g = new THREE.Mesh(new THREE.CircleGeometry(0.075, 12), gaugeMat);
    g.position.set(i * 0.28, -0.66, -1.33);
    cockpit.add(g);
  }
  const strutMat = new THREE.MeshLambertMaterial({ color: 0x2c2f36 });
  for (const s of [-1, 1]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.5, 0.07), strutMat);
    strut.position.set(s * 0.85, 0.35, -1.0);
    strut.rotation.z = -s * 0.22;
    cockpit.add(strut);
  }
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.07, 0.07), strutMat);
  topBar.position.set(0, 1.02, -1.0);
  cockpit.add(topBar);
  cockpit.visible = false;
  camera.add(cockpit);

  let mode = 'chase';
  const smoothed = new THREE.Vector3(0, 60, 1100);
  const look = new THREE.Vector3();
  return {
    camera, mode,
    setMode(m) { mode = m; cockpit.visible = (m === 'cockpit'); },
    snapTo(flight) {
      const fwd = forwardOf(flight);
      if (mode === 'chase') {
        smoothed.copy(flight.pos).addScaledVector(fwd, -17).add(new THREE.Vector3(0, 5.5, 0));
      }
    },
    update(flight, dt) {
      const fwd = forwardOf(flight);
      if (mode === 'chase') {
        const desired = new THREE.Vector3().copy(flight.pos).addScaledVector(fwd, -17).add(new THREE.Vector3(0, 5.5, 0));
        const k = 1 - Math.exp(-dt * 5);
        smoothed.lerp(desired, k);
        camera.position.copy(smoothed);
        look.copy(flight.pos).addScaledVector(fwd, 14);
        camera.lookAt(look);
        camera.up.set(0, 1, 0);
      } else {
        // Pilot head: ahead of the windshield, above the cabin roof,
        // looking over the nose (dashboard + struts frame the view).
        camera.position.copy(flight.pos).addScaledVector(fwd, 1.3).add(new THREE.Vector3(0, 1.6, 0));
        // Roll the view slightly with the aircraft for feel.
        camera.up.set(Math.sin(flight.roll) * 0.9, Math.cos(flight.roll), 0).normalize();
        look.copy(flight.pos).addScaledVector(fwd, 60);
        camera.lookAt(look);
      }
    },
  };
}
