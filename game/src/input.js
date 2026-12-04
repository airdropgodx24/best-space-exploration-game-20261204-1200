// Keyboard and mouse: WASD/arrows thrust, E or click scans, P pauses.

export function makeInput(canvas, hooks) {
  const input = {
    left: false, right: false, up: false, down: false,
    scan: false, mouseX: 0, mouseY: 0, mouseDown: false,
    clicked: null,
  };
  const keys = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
  };
  window.addEventListener('keydown', (e) => {
    if (keys[e.code]) { input[keys[e.code]] = true; e.preventDefault(); }
    if (e.code === 'KeyE') input.scan = true;
    if (e.code === 'Space' || e.code === 'Enter') { hooks.onConfirm(); e.preventDefault(); }
    if (e.code === 'KeyP' || e.code === 'Escape') hooks.onPause();
    if (e.code === 'KeyR') hooks.onRestart();
  });
  window.addEventListener('keyup', (e) => {
    if (keys[e.code]) input[keys[e.code]] = false;
    if (e.code === 'KeyE') input.scan = false;
  });
  function toCanvas(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }
  canvas.addEventListener('pointermove', (e) => {
    const p = toCanvas(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const p = toCanvas(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseDown = true;
    input.clicked = p;
    hooks.onClick(p);
  });
  window.addEventListener('pointerup', () => { input.mouseDown = false; });
  return input;
}

export function clearTransient(input) {
  input.clicked = null;
}
