// main.js — boot, fixed-timestep loop, mode wiring, shot contract.
// Modes: TITLE (demo autopilot behind the title screen), FLYING, PAUSED,
// LANDED / COMPLETE / CRASHED (results screen). ?shot= freezes one frame.
import * as THREE from 'three';
import { CONFIG, DT } from './config.js';
import { createGameState, MODES } from './state.js';
import { buildTerrain, heightAt } from './terrain.js';
import { buildSky } from './sky.js';
import { buildAircraft } from './aircraft.js';
import { createFlightState, stepFlight, forwardOf } from './flight.js';
import { createCameraRig } from './camera.js';
import { createInput } from './input.js';
import { createHud } from './hud.js';
import { createMission, currentTarget, onRingPassed, tryDrop, onLanded, PHASES } from './missions.js';
import { buildRings } from './rings.js';
import { autopilotInput } from './autopilot.js';
import { createEffects } from './effects.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const SHOT_MODE = !!shotName;

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
const terrain = buildTerrain(scene);
const sky = buildSky(scene);
const aircraft = buildAircraft(scene);
const rings = buildRings(scene);
const effects = createEffects(scene);
const cameraRig = createCameraRig(scene);
const hud = createHud();
const input = createInput(canvas);
const audio = createAudio();
const game = createGameState();

const world = {
  flight: createFlightState(),
  mission: createMission(),
  game, cameraRig, rings,
  resetSortie, stepSim, syncAircraft, updateHud, renderFrame,
};
let dropHintAt = -10;
let fuelWarned = false;

function resetSortie(demo) {
  world.flight = createFlightState();
  world.mission = createMission();
  rings.reset();
  game.score = 0; game.fuel = 100; game.damage = 0; game.time = 0;
  game.ringsCleared = 0; game.delivered = false; game.landed = false; game.crashed = false;
  game.result = null; fuelWarned = false; dropHintAt = -10;
  game.demo = !!demo;
  if (demo) {
    // Demo sortie starts already airborne, cruising toward ring 1.
    const f = world.flight;
    f.pos.set(0, 210, 1300); f.yaw = 0; f.pitch = 0; f.roll = 0;
    f.speed = 46; f.throttle = 0.65; f.onGround = false; f.airborne = true; f.gearDown = false;
  }
  cameraRig.snapTo(world.flight);
  syncAircraft();
}

function fmtTime(t) { return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'); }

function showResults(title, lines) {
  game.result = { title, lines };
  hud.showResults(title, lines);
}

function endCrash(reason) {
  game.crashed = true; game.mode = MODES.CRASHED;
  effects.burst(world.flight.pos, 'crash');
  if (!SHOT_MODE) audio.crash();
  hud.showMessage('CRASHED!', 3000);
  showResults('CRASHED', [
    ['Cause', reason], ['Rings cleared', world.mission.ringIndex + ' / 5'],
    ['Supplies', world.mission.delivered ? 'Delivered' : 'Not delivered'],
    ['Time', fmtTime(game.time)], ['FINAL SCORE', String(game.score)],
  ]);
}

function stepSim(dt, useAutopilot) {
  const flight = world.flight;
  const mission = world.mission;
  if (game.mode !== MODES.FLYING && game.mode !== MODES.TITLE) return;
  game.time += dt;

  // --- Input: autopilot (demo / shots) or the player -----------------------
  let inp;
  if (useAutopilot || game.demo) {
    inp = autopilotInput(flight, mission, dt);
    if (inp.wantGear) flight.gearDown = true;
    else if (flight.airborne && flight.speed > 35) flight.gearDown = false;
  } else {
    inp = input.frame();
    if (input.consumePressed('KeyG')) flight.gearDown = !flight.gearDown;
  }
  // Fuel: empty tank kills the engine.
  if (game.fuel <= 0) { inp.throttleSet = 0; flight.throttle = 0; if (!fuelWarned) { fuelWarned = true; hud.showMessage('FUEL EMPTY — GLIDE!'); } }
  else if (flight.throttle > 0) game.fuel = Math.max(0, game.fuel - flight.throttle * CONFIG.fuelBurn * dt);

  const prevPos = flight.pos.clone();
  const events = stepFlight(flight, inp, dt, []);
  for (const ev of events) {
    if (ev.type === 'takeoff') hud.showMessage('TAKEOFF!');
    else if (ev.type === 'touchdown') {
      effects.burst(flight.pos, 'dust');
      if (!SHOT_MODE) audio.thud();
      if (mission.phase === PHASES.LAND) {
        const pts = onLanded(mission, ev.quality, game);
        game.landed = true; game.mode = MODES.COMPLETE;
        hud.showMessage('LANDED! +' + pts, 3000);
        showResults('SORTIE COMPLETE', [
          ['Rings', '5 / 5  (+500)'], ['Supply drop', '+250'],
          ['Landing quality', '+' + pts], ['Time', fmtTime(game.time)],
          ['Damage', Math.round(game.damage) + '%'], ['FINAL SCORE', String(game.score)],
        ]);
      } else if (ev.hard) {
        game.damage = Math.min(100, game.damage + 20);
        hud.showMessage('HARD LANDING! +20% DAMAGE');
      } else hud.showMessage('TOUCHDOWN — THROTTLE UP!');
    } else if (ev.type === 'crash') endCrash(ev.reason);
  }
  if (game.mode === MODES.CRASHED || game.mode === MODES.COMPLETE) return;

  // --- Rings ----------------------------------------------------------------
  const passed = rings.checkPass(flight.pos, prevPos);
  if (passed >= 0) {
    const pts = onRingPassed(mission, passed, game);
    game.ringsCleared = mission.ringIndex;
    rings.setActive(mission.ringIndex);
    effects.burst(new THREE.Vector3(CONFIG.rings[passed].x, CONFIG.rings[passed].y, CONFIG.rings[passed].z), 'ring');
    if (!SHOT_MODE) audio.chime();
    hud.showMessage(passed + 1 >= 5 ? 'ALL RINGS! DROP THE SUPPLIES!' : 'RING ' + (passed + 1) + '/5! +' + pts);
  }
  // --- Supply drop -----------------------------------------------------------
  if (mission.phase === PHASES.DROP) {
    const res = tryDrop(mission, flight, game);
    if (res && res.ok) {
      game.delivered = true;
      effects.burst(new THREE.Vector3(CONFIG.pad.x, 45, CONFIG.pad.z), 'ring');
      if (!SHOT_MODE) audio.chime();
      hud.showMessage('DELIVERED! +250');
    } else if (res && !res.ok && game.time - dropHintAt > 3) {
      dropHintAt = game.time;
      hud.showMessage(res.reason);
    }
  }
  if (game.damage >= 100) endCrash('Damage 100% — airframe failure');
  if (!SHOT_MODE) audio.update(flight.throttle, flight.speed, flight.speed > 2);
}

function syncAircraft() {
  const f = world.flight;
  aircraft.group.position.copy(f.pos);
  aircraft.group.rotation.order = 'YXZ';
  aircraft.group.rotation.set(f.pitch, f.yaw, -f.roll);
  // From the cockpit the prop is a blur the pilot looks through, not a disc
  // filling the windscreen: hide the whole prop group in cockpit view.
  aircraft.prop.visible = game.cameraMode !== 'cockpit';
  aircraft.update(1 / 60, f.speed, f.throttle, f.gearDown);
}

function updateHud() {
  const f = world.flight;
  const target = currentTarget(world.mission);
  const dx = target.x - f.pos.x, dz = target.z - f.pos.z;
  const dist = Math.hypot(dx, dz, target.y - f.pos.y);
  const desiredYaw = Math.atan2(-dx, -dz);
  const bearingDeg = ((-(desiredYaw * 180 / Math.PI)) % 360 + 360) % 360;
  hud.update({
    flight: f, game, mission: world.mission,
    targetDist: dist, targetBearingDeg: bearingDeg,
    targetKind: target.kind,
  });
}

function renderFrame() {
  renderer.render(scene, cameraRig.camera);
}

// --- Screen / button wiring --------------------------------------------------
function startSortie() {
  audio.unlock();
  resetSortie(false);
  game.mode = MODES.FLYING; game.demo = false;
  hud.setScreen(null);
  hud.showMessage('TAKEOFF! — FULL THROTTLE', 2500);
}
document.getElementById('btn-start').addEventListener('click', startSortie);
document.getElementById('btn-again').addEventListener('click', startSortie);
document.getElementById('btn-resume').addEventListener('click', () => { game.mode = MODES.FLYING; hud.setScreen(null); });
document.getElementById('btn-restart').addEventListener('click', startSortie);
document.getElementById('btn-restart2').addEventListener('click', startSortie);
document.getElementById('btn-pause').addEventListener('click', () => {
  if (game.mode === MODES.FLYING) { game.mode = MODES.PAUSED; hud.setScreen('pause'); }
  else if (game.mode === MODES.PAUSED) { game.mode = MODES.FLYING; hud.setScreen(null); }
});
document.getElementById('btn-camera').addEventListener('click', () => toggleCamera());
document.getElementById('btn-mute').addEventListener('click', () => toggleMute());
function toggleCamera() {
  game.cameraMode = game.cameraMode === 'chase' ? 'cockpit' : 'chase';
  cameraRig.setMode(game.cameraMode);
  if (game.cameraMode === 'cockpit') cameraRig.snapTo(world.flight);
}
function toggleMute() {
  game.muted = !game.muted;
  audio.setMuted(game.muted);
  document.getElementById('btn-mute').textContent = game.muted ? 'Muted' : 'Sound';
}
window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  cameraRig.camera.aspect = window.innerWidth / window.innerHeight;
  cameraRig.camera.updateProjectionMatrix();
});
window.addEventListener('pointerdown', () => audio.unlock(), { once: true });

// --- Boot ----------------------------------------------------------------------
resetSortie(true);
game.mode = MODES.TITLE;
hud.setScreen('title');
cameraRig.snapTo(world.flight);
syncAircraft();
updateHud();
renderFrame();

if (SHOT_MODE) {
  // Shot contract: stage synchronously, render ONE frame, freeze.
  hud.setScreen(null);
  stageShot(shotName, world);
} else {
  let acc = 0, last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const frameDt = Math.min(0.1, (now - last) / 1000);
    last = now;
    // One-shot keys (pause / restart / camera / mute).
    if (game.mode === MODES.FLYING || game.mode === MODES.PAUSED || game.mode === MODES.TITLE) {
      if (input.consumePressed('KeyP')) {
        if (game.mode === MODES.FLYING) { game.mode = MODES.PAUSED; hud.setScreen('pause'); }
        else if (game.mode === MODES.PAUSED) { game.mode = MODES.FLYING; hud.setScreen(null); }
      }
      if (input.consumePressed('KeyR') && game.mode !== MODES.TITLE) startSortie();
      if (input.consumePressed('KeyC')) toggleCamera();
      if (input.consumePressed('KeyM')) toggleMute();
    }
    if (game.mode === MODES.TITLE && world.mission.phase === PHASES.DONE) resetSortie(true);
    acc += frameDt;
    let n = 0;
    while (acc >= DT && n < 5) { stepSim(DT, false); acc -= DT; n++; }
    sky.update(frameDt);
    effects.update(frameDt);
    syncAircraft();
    cameraRig.update(world.flight, frameDt);
    updateHud();
    renderFrame();
  }
  requestAnimationFrame(loop);
}
