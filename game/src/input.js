// Sunnybrook Garden — keyboard + mouse input, one small abstraction the
// world and the shot autopilot both speak through.
const KEY_ACTIONS = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyE: 'interact',
  Digit1: 'seed1', Digit2: 'seed2', Digit3: 'seed3', Digit4: 'seed4',
  KeyB: 'buy',
  KeyP: 'pause', KeyR: 'restart', KeyM: 'mute',
  Space: 'start', Enter: 'start',
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const clicks = [];
  let mouse = { x: 0, y: 0 };
  let mouseDown = false;

  function scaleEvent(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  window.addEventListener('keydown', (e) => {
    const action = KEY_ACTIONS[e.code];
    if (!action) return;
    if (['up', 'down', 'left', 'right', 'start'].includes(action)) e.preventDefault();
    if (!e.repeat) pressed.add(action);
    held.add(action);
  });
  window.addEventListener('keyup', (e) => {
    const action = KEY_ACTIONS[e.code];
    if (action) held.delete(action);
  });
  canvas.addEventListener('mousemove', (e) => { mouse = scaleEvent(e); });
  canvas.addEventListener('mousedown', (e) => {
    mouse = scaleEvent(e);
    mouseDown = true;
    clicks.push({ ...mouse });
  });
  window.addEventListener('mouseup', () => { mouseDown = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    move() {
      let x = 0;
      let y = 0;
      if (held.has('left')) x -= 1;
      if (held.has('right')) x += 1;
      if (held.has('up')) y -= 1;
      if (held.has('down')) y += 1;
      if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
      return { x, y };
    },
    interactHeld() {
      return held.has('interact') || mouseDown;
    },
    mouse() { return { ...mouse, down: mouseDown }; },
    take(action) {
      if (!pressed.has(action)) return false;
      pressed.delete(action);
      return true;
    },
    takeClick() {
      return clicks.shift() ?? null;
    },
    clear() {
      pressed.clear();
      clicks.length = 0;
    },
  };
}
