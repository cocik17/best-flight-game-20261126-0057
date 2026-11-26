// shots.js — stageShot(name): synchronously advance the fixed-step
// simulation with the autopilot, freeze one frame, and let main.js render it.
// Deterministic: same seed + same shot name = same frame.
import { CONFIG } from './config.js';
import { PHASES } from './missions.js';

// Each plan: place the plane, choose the mission phase, run N fixed steps.
const PLANS = {
  cover: {
    camera: 'chase',
    setup(w) {
      w.resetSortie(false);
      w.flight.pos.set(60, 200, 1250);
      w.flight.yaw = 0; w.flight.pitch = 0; w.flight.roll = 0;
      w.flight.speed = 46; w.flight.throttle = 0.7;
      w.flight.onGround = false; w.flight.airborne = true; w.flight.gearDown = false;
    },
    steps: 620, // flies over the runway, banking toward ring 1
  },
  approach: {
    camera: 'chase',
    setup(w) {
      w.resetSortie(false);
      w.mission.phase = PHASES.LAND; w.mission.ringIndex = 5; w.mission.delivered = true;
      w.game.score = 900; // 5 rings (650) + supply drop (250), earned before the final
      w.flight.pos.set(0, 165, 1500);
      w.flight.yaw = 0; w.flight.pitch = -0.05; w.flight.roll = 0;
      w.flight.speed = 33; w.flight.throttle = 0.35;
      w.flight.onGround = false; w.flight.airborne = true; w.flight.gearDown = true;
    },
    steps: 640,
  },
  cockpit: {
    camera: 'cockpit',
    setup(w) {
      w.resetSortie(false);
      w.mission.ringIndex = 2; // target: ring 3
      w.game.score = 260; // rings 1-2 already flown (100 + 30 time bonus each)
      w.flight.pos.set(120, 215, -280);
      w.flight.yaw = 0; w.flight.pitch = 0; w.flight.roll = 0;
      w.flight.speed = 46; w.flight.throttle = 0.7;
      w.flight.onGround = false; w.flight.airborne = true; w.flight.gearDown = false;
    },
    steps: 330,
  },
  lake: {
    camera: 'chase',
    setup(w) {
      w.resetSortie(false);
      w.mission.phase = PHASES.DROP; w.mission.ringIndex = 5;
      w.game.score = 650; // all 5 rings already flown (100 + 30 time bonus each)
      w.flight.pos.set(-50, 110, -1560); // over the lake, close enough that the pad reads in frame
      w.flight.yaw = -2.14; w.flight.pitch = -0.02; w.flight.roll = 0; // already heading for the pad, over the lake
      w.flight.speed = 40; w.flight.throttle = 0.55;
      w.flight.onGround = false; w.flight.airborne = true; w.flight.gearDown = false;
    },
    steps: 330,
  },
};

export function stageShot(name, world) {
  const plan = PLANS[name];
  if (!plan) throw new Error('unknown shot: ' + name);
  plan.setup(world);
  world.rings.setActive(world.mission.ringIndex); // highlight the shot's target ring
  world.cameraRig.setMode(plan.camera);
  world.game.cameraMode = plan.camera;
  world.game.mode = 'FLYING';
  world.game.demo = false;
  world.cameraRig.snapTo(world.flight);
  for (let i = 0; i < plan.steps; i++) world.stepSim(1 / 60, true);
  world.cameraRig.snapTo(world.flight);
  world.cameraRig.update(world.flight, 1); // settle the chase rig on the frozen frame
  world.syncAircraft();
  world.updateHud();
  world.renderFrame();
  document.title = 'shot-ready';
  return name;
}
export const SHOT_NAMES = Object.keys(PLANS);
