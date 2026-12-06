// Garden of Europa — keyboard and mouse.
// WASD / arrows thrust, Space drills, a click sets a cruise waypoint,
// Enter starts, R restarts after the dive ends.

import { W, H } from './config.js';

export function makeInput(canvas, hooks) {
  const keys = new Set();
  const input = { left: false, right: false, up: false, down: false, drill: false };

  function refresh() {
    input.left = keys.has('a') || keys.has('arrowleft');
    input.right = keys.has('d') || keys.has('arrowright');
    input.up = keys.has('w') || keys.has('arrowup');
    input.down = keys.has('s') || keys.has('arrowdown');
    input.drill = keys.has(' ');
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(key)) {
      event.preventDefault();
    }
    if (key === 'enter') hooks.onConfirm();
    if (key === 'r') hooks.onRestart();
    keys.add(key);
    refresh();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.key.toLowerCase());
    refresh();
  });
  window.addEventListener('blur', () => { keys.clear(); refresh(); });

  function toGame(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * W,
      y: ((event.clientY - rect.top) / rect.height) * H,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const point = toGame(event);
    hooks.onPoint(point.x, point.y);
  });

  return input;
}
