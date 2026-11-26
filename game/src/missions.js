// missions.js — sortie state machine: rings (in order) -> supply drop ->
// landing. Owns score, phase text and the drop check.
import { CONFIG } from './config.js';

export const PHASES = { RINGS: 'RINGS', DROP: 'DROP', LAND: 'LAND', DONE: 'DONE' };

export function createMission() {
  return { phase: PHASES.RINGS, ringIndex: 0, delivered: false, dropDone: false, landingScore: 0 };
}

export function currentTarget(mission) {
  if (mission.phase === PHASES.RINGS) return { kind: 'ring', ...CONFIG.rings[mission.ringIndex] };
  if (mission.phase === PHASES.DROP) return { kind: 'pad', x: CONFIG.pad.x, y: 90, z: CONFIG.pad.z };
  return { kind: 'runway', x: CONFIG.runway.x, y: CONFIG.runway.height + 30, z: CONFIG.runway.z };
}

export function phaseLabel(mission) {
  if (mission.phase === PHASES.RINGS) return 'Fly the rings ' + (mission.ringIndex + 1) + '/5';
  if (mission.phase === PHASES.DROP) return 'Drop supplies on the orange pad';
  if (mission.phase === PHASES.LAND) return 'Land on the runway — gear down';
  return 'Sortie complete';
}

// Called when the aircraft passes a ring. Returns points earned (0 if wrong ring).
export function onRingPassed(mission, index, gameState) {
  if (mission.phase !== PHASES.RINGS || index !== mission.ringIndex) return 0;
  mission.ringIndex++;
  gameState.score += CONFIG.ringScore;
  const timeBonus = Math.max(0, 30 - Math.floor(gameState.time / 10));
  gameState.score += timeBonus;
  if (mission.ringIndex >= CONFIG.rings.length) mission.phase = PHASES.DROP;
  return CONFIG.ringScore + timeBonus;
}

// Supply drop: low + slow over the pad. Returns {ok, points} or null (not over pad).
export function tryDrop(mission, flight, gameState) {
  if (mission.phase !== PHASES.DROP || mission.dropDone) return null;
  const dx = flight.pos.x - CONFIG.pad.x, dz = flight.pos.z - CONFIG.pad.z;
  const dist = Math.hypot(dx, dz);
  const heightAbovePad = flight.pos.y - 41;
  if (dist > CONFIG.dropRadius) return null;
  if (heightAbovePad <= CONFIG.dropMaxHeight && flight.speed <= CONFIG.dropMaxSpeed) {
    mission.dropDone = true; mission.delivered = true; mission.phase = PHASES.LAND;
    gameState.score += CONFIG.dropScore;
    return { ok: true, points: CONFIG.dropScore };
  }
  return { ok: false, points: 0, reason: heightAbovePad > CONFIG.dropMaxHeight ? 'Too high — come in lower' : 'Too fast — slow down' };
}

export function onLanded(mission, quality, gameState) {
  if (mission.phase !== PHASES.LAND) return 0;
  const pts = Math.round(quality * CONFIG.landingScoreMax);
  mission.landingScore = pts;
  gameState.score += pts;
  mission.phase = PHASES.DONE;
  return pts;
}
