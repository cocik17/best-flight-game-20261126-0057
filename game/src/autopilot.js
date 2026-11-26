// autopilot.js — simple controller that steers toward the current target:
// desired heading + pitch from the target position, throttle holds speed,
// flare on final approach. Used for the title-screen demo and shot staging.
import { CONFIG } from './config.js';
import { currentTarget } from './missions.js';
import { heightAt } from './terrain.js';
import { forwardOf } from './flight.js';

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }

export function autopilotInput(flight, mission, dt) {
  const target = currentTarget(mission);
  const dx = target.x - flight.pos.x;
  const dz = target.z - flight.pos.z;
  const dy = target.y - flight.pos.y;
  const dist = Math.hypot(dx, dz);
  // Desired heading: yaw=0 faces -Z, so yaw = atan2(-dx, -dz).
  const desiredYaw = Math.atan2(-dx, -dz);
  const yawErr = angDiff(desiredYaw, flight.yaw);
  // Bank into the turn, proportional to heading error. Sign: a positive
  // roll banks right, which decreases yaw and increases heading.
  const desiredRoll = clamp(-yawErr * 1.1, -0.9, 0.9);
  const roll = clamp((desiredRoll - flight.roll) * 2.2, -1, 1);
  // Desired pitch from altitude error; flare when landing and close.
  let desiredPitch = clamp(dy * 0.004, -0.35, 0.35);
  let targetSpeed = CONFIG.cruiseSpeed;
  if (target.kind === 'runway') {
    targetSpeed = 30;
    if (dist < 350) desiredPitch = clamp((CONFIG.runway.height + 6 - flight.pos.y) * 0.02 + 0.06, -0.15, 0.22);
    if (dist < 120) desiredPitch = 0.10; // flare
  }
  if (target.kind === 'pad') { targetSpeed = 34; desiredPitch = clamp(dy * 0.005, -0.3, 0.2); }
  // Terrain avoidance (not on final approach): never fly into a ridge.
  // Applied last so it can override the target-altitude pitch.
  if (target.kind !== 'runway') {
    const fwd = forwardOf(flight);
    const groundAhead = heightAt(flight.pos.x + fwd.x * 220, flight.pos.z + fwd.z * 220);
    const floorAlt = groundAhead + 65;
    if (flight.pos.y < floorAlt) desiredPitch = Math.max(desiredPitch, clamp((floorAlt - flight.pos.y) * 0.01, 0.1, 0.4));
  }
  const pitch = clamp((desiredPitch - flight.pitch) * 2.0, -1, 1);
  // Throttle holds target speed.
  const throttleDelta = clamp((targetSpeed - flight.speed) * 0.02, -0.02, 0.02);
  return {
    pitch, roll, throttleDelta,
    airbrake: target.kind === 'runway' && dist < 200 && flight.speed > 34,
    wantGear: target.kind === 'runway' && dist < 700,
  };
}
