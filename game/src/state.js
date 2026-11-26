// state.js — game mode + sortie score/fuel/damage/timer state.
export const MODES = { TITLE: 'TITLE', FLYING: 'FLYING', PAUSED: 'PAUSED', LANDED: 'LANDED', CRASHED: 'CRASHED', COMPLETE: 'COMPLETE' };
export function createGameState() {
  return {
    mode: MODES.TITLE,
    score: 0,
    fuel: 100,
    damage: 0,
    time: 0,            // sortie elapsed seconds
    ringsCleared: 0,
    delivered: false,
    landed: false,
    crashed: false,
    muted: false,
    message: '',
    messageUntil: 0,
    result: null,       // { lines: [...], title } shown on the results screen
    cameraMode: 'chase',
    demo: true,         // title-screen attract mode (autopilot flies)
  };
}
export function addScore(state, points, label) {
  state.score += points;
  return label || ('+' + points);
}
