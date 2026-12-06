// Garden of Europa — boot, game loop, and the screen-reader status line.

import { newDive, startDive, setWaypoint, step } from './world.js';
import { makeInput } from './input.js';
import { draw } from './render.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const state = newDive();

const input = makeInput(canvas, {
  onConfirm() {
    if (state.phase !== 'dive') startDive(state);
  },
  onRestart() {
    if (state.phase === 'end') startDive(state);
  },
  onPoint(x, y) {
    if (state.phase !== 'dive') {
      startDive(state);
      return;
    }
    setWaypoint(state, x, y);
  },
});

let last = performance.now();
let announced = '';

function announce() {
  const line = state.phase === 'dive'
    ? `Warmth ${Math.ceil(state.warmth)}, oxygen ${Math.ceil(state.oxygen)}, hull ${Math.ceil(state.hull)}, samples ${state.samples} of 4. ${state.log[state.log.length - 1]}`
    : state.log[state.log.length - 1];
  if (line !== announced) {
    announced = line;
    status.textContent = line;
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(state, input, dt);
  draw(ctx, state);
  announce();
  requestAnimationFrame(frame);
}

draw(ctx, state);
announce();
requestAnimationFrame(frame);
