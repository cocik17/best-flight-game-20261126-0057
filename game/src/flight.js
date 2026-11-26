// flight.js — arcade flight model, fixed timestep 1/60.
// State: position, yaw/pitch/roll, scalar speed along the nose, throttle.
// Returns events: takeoff, touchdown (with quality), crash, stall.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { heightAt } from './terrain.js';

export function createFlightState() {
  const rw = CONFIG.runway;
  return {
    pos: new THREE.Vector3(rw.x, rw.height + 2.3, rw.z + rw.length / 2 - 60),
    yaw: 0, pitch: 0, roll: 0,
    speed: 0, throttle: 0,
    gearDown: true, onGround: true, airborne: false,
    vs: 0, headingDeg: 0, stalled: false,
  };
}

export function forwardOf(s) {
  const cp = Math.cos(s.pitch);
  return new THREE.Vector3(-Math.sin(s.yaw) * cp, Math.sin(s.pitch), -Math.cos(s.yaw) * cp);
}
export function headingDegOf(s) {
  return ((-(s.yaw * 180 / Math.PI)) % 360 + 360) % 360;
}
function onRunway(x, z) {
  const rw = CONFIG.runway;
  return Math.abs(x - rw.x) <= rw.width / 2 + 2 && Math.abs(z - rw.z) <= rw.length / 2 + 2;
}

export function stepFlight(s, input, dt, events) {
  const cfg = CONFIG;
  // --- Throttle ------------------------------------------------------------
  s.throttle = Math.max(0, Math.min(1, s.throttle + (input.throttleDelta || 0)));
  if (input.throttleSet != null) s.throttle = Math.max(0, Math.min(1, input.throttleSet));
  // --- Speed toward throttle * maxSpeed, with drag + airbrake --------------
  let target = s.throttle * cfg.maxSpeed;
  if (input.airbrake) target *= 0.45;
  const accel = target > s.speed ? 6.5 : 9.0;
  s.speed += Math.max(-accel * dt, Math.min(accel * dt, target - s.speed));
  if (s.onGround) s.speed = Math.max(0, s.speed - (input.airbrake ? 14 : 2.5) * dt * (s.throttle < 0.05 ? 1 : 0.15));

  // --- Pitch / roll ---------------------------------------------------------
  const authority = Math.max(0.3, Math.min(1, s.speed / cfg.stallSpeed));
  s.pitch += (input.pitch || 0) * 0.85 * authority * dt;
  s.pitch = Math.max(-0.65, Math.min(0.65, s.pitch));
  if (s.speed < cfg.stallSpeed) s.pitch -= 0.35 * (1 - s.speed / cfg.stallSpeed) * dt; // nose drops
  s.roll += (input.roll || 0) * 1.7 * authority * dt;
  s.roll = Math.max(-1.15, Math.min(1.15, s.roll));
  if (!(input.roll)) s.roll *= Math.max(0, 1 - 0.9 * dt); // gentle auto-level
  // Coordinated turn: bank turns the nose.
  s.yaw += -Math.sin(s.roll) * cfg.gravity / Math.max(s.speed, 15) * dt;

  // --- Move -----------------------------------------------------------------
  const fwd = forwardOf(s);
  s.vs = fwd.y * s.speed;
  if (s.speed < cfg.stallSpeed && !s.onGround) s.pos.y -= (cfg.stallSpeed - s.speed) * 0.5 * dt; // sink
  s.pos.addScaledVector(fwd, s.speed * dt);
  s.stalled = s.speed < cfg.stallSpeed && !s.onGround;

  // --- Ground / terrain ------------------------------------------------------
  const groundY = heightAt(s.pos.x, s.pos.z);
  const gearY = groundY + 2.3;
  if (s.onGround) {
    s.pos.y = gearY;
    s.pitch *= Math.max(0, 1 - 3 * dt);
    s.roll *= Math.max(0, 1 - 3 * dt);
    if (s.speed > cfg.takeoffSpeed && s.pitch > 0.06) {
      s.onGround = false; s.airborne = true;
      events.push({ type: 'takeoff' });
    }
  } else if (s.pos.y <= gearY) {
    const runway = onRunway(s.pos.x, s.pos.z);
    const soft = Math.abs(s.vs) <= cfg.landingMaxVs + 2 && Math.abs(s.roll) < 0.4 && s.speed < 55;
    if (runway && s.gearDown && soft) {
      s.pos.y = gearY; s.onGround = true;
      const quality = Math.max(0, 1 - Math.abs(s.vs) / cfg.landingMaxVs * 0.6 - Math.abs(s.roll) * 0.8 - Math.max(0, s.speed - 30) / 60);
      events.push({ type: 'touchdown', vs: s.vs, roll: s.roll, quality, hard: Math.abs(s.vs) > cfg.landingMaxVs });
    } else if (runway && s.gearDown && Math.abs(s.vs) <= 9 && s.speed < 60) {
      // Hard but survivable touchdown on the runway.
      s.pos.y = gearY; s.onGround = true;
      events.push({ type: 'touchdown', vs: s.vs, roll: s.roll, quality: 0.15, hard: true });
    } else {
      events.push({ type: 'crash', reason: runway ? 'Belly landing — gear was up' : 'Terrain impact' });
    }
  }
  if (s.pos.y < groundY + 0.8 && !s.onGround && !events.some(e => e.type === 'crash')) {
    events.push({ type: 'crash', reason: 'Terrain impact' });
  }
  s.headingDeg = headingDegOf(s);
  return events;
}
