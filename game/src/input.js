// input.js — keyboard + mouse virtual stick + HUD buttons.
// Exposes a per-frame input state and edge-triggered consumePressed().
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const stick = { x: 0, y: 0, active: false };
  let mouseDown = false, lastX = 0, lastY = 0;

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => { keys.clear(); stick.x = 0; stick.y = 0; stick.active = false; });

  canvas.addEventListener('mousedown', (e) => { mouseDown = true; lastX = e.clientX; lastY = e.clientY; stick.active = true; });
  window.addEventListener('mouseup', () => { mouseDown = false; stick.x = 0; stick.y = 0; stick.active = false; });
  window.addEventListener('mousemove', (e) => {
    if (!mouseDown) return;
    stick.x = Math.max(-1, Math.min(1, stick.x + (e.clientX - lastX) / 90));
    stick.y = Math.max(-1, Math.min(1, stick.y + (e.clientY - lastY) / 90));
    lastX = e.clientX; lastY = e.clientY;
  });

  const has = (...codes) => codes.some(c => keys.has(c));
  return {
    stick,
    consumePressed(code) {
      if (pressed.has(code)) { pressed.delete(code); return true; }
      return false;
    },
    // Per-frame control state. W/S pitch (W = nose down in arcade feel),
    // A/D roll, Shift/Ctrl or R/F throttle, Space airbrake.
    frame() {
      let pitch = 0, roll = 0;
      if (has('KeyW', 'ArrowUp')) pitch -= 1;
      if (has('KeyS', 'ArrowDown')) pitch += 1;
      if (has('KeyA', 'ArrowLeft')) roll -= 1;
      if (has('KeyD', 'ArrowRight')) roll += 1;
      pitch += stick.y; roll += stick.x;
      let throttleDelta = 0;
      if (has('ShiftLeft', 'ShiftRight')) throttleDelta += 0.55 / 60;
      if (has('ControlLeft', 'ControlRight', 'KeyF')) throttleDelta -= 0.55 / 60;
      return {
        pitch: Math.max(-1, Math.min(1, pitch)),
        roll: Math.max(-1, Math.min(1, roll)),
        throttleDelta,
        airbrake: has('Space'),
      };
    },
  };
}
