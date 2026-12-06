// Garden of Europa — dive state and simulation.
// Pure logic, no drawing: main.js feeds it input, render.js reads it.

import {
  W, H, ICE_Y, FLOOR_Y, SAMPLES_TO_WIN, DRILL_SECONDS, DRILL_RANGE,
  VENT_WARM_RANGE, BOREHOLE, START, VENTS, CRACKS, TUNING,
} from './config.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const speedOf = (sub) => Math.hypot(sub.vx, sub.vy);

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  const t = clamp(((px - x1) * dx + (py - y1) * dy) / len2, 0, 1);
  return dist(px, py, x1 + t * dx, y1 + t * dy);
}

export function newDive() {
  return {
    phase: 'title',            // title | dive | end
    won: false,
    endReason: '',
    time: 0,
    sub: { x: START.x, y: START.y, vx: 0, vy: 0, angle: 0, face: 1 },
    waypoint: null,            // {x,y} from a mouse click
    warmth: 78,                // the descent through the ice already chilled you
    oxygen: 100,
    hull: 100,
    samples: 0,
    vents: VENTS.map((v) => ({ ...v, sampled: false, drill: 0 })),
    cracks: CRACKS.map((c) => ({ ...c, phase: Math.random() * 6.28 })),
    nearVent: null,            // vent within drill range, if any
    warming: false,            // inside a vent's warm plume right now
    inCrack: false,
    drilling: false,
    shake: 0,
    flash: 0,                  // sample-collected flash timer
    bubbles: [],
    sparks: [],
    log: [
      'Dive log — submersible NAIAD, Europa ocean.',
      'Ice overhead. Borehole marked. Find life.',
    ],
  };
}

function addLog(state, line) {
  state.log.push(line);
  if (state.log.length > 7) state.log.shift();
}

function endDive(state, won, reason) {
  state.phase = 'end';
  state.won = won;
  state.endReason = reason;
  addLog(state, won ? 'Samples sealed. The garden is real.' : reason);
}

export function startDive(state) {
  const fresh = newDive();
  Object.assign(state, fresh, { phase: 'dive' });
  addLog(state, 'Descending. Warmth and air are ticking.');
}

// input: {left,right,up,down,drill} booleans; clicks arrive via setWaypoint.
export function setWaypoint(state, x, y) {
  state.waypoint = { x: clamp(x, 40, W - 40), y: clamp(y, ICE_Y + 34, FLOOR_Y - 26) };
}

export function step(state, input, dt) {
  if (state.phase !== 'dive') return;
  state.time += dt;
  const sub = state.sub;

  // --- movement: keys thrust, a click sets a waypoint the sub cruises to
  let ax = 0, ay = 0;
  if (input.left) ax -= TUNING.thrust;
  if (input.right) ax += TUNING.thrust;
  if (input.up) ay -= TUNING.thrust;
  if (input.down) ay += TUNING.thrust;
  if (ax || ay) state.waypoint = null;             // keys override the click
  if (state.waypoint) {
    const d = dist(sub.x, sub.y, state.waypoint.x, state.waypoint.y);
    if (d < 16 && speedOf(sub) < 70) state.waypoint = null;
    else {
      // Steer toward a desired velocity that eases off near the point, so
      // the sub settles on the click instead of orbiting past it.
      const want = TUNING.clickSpeed * Math.min(1, d / 130);
      const wantVx = ((state.waypoint.x - sub.x) / (d || 1)) * want;
      const wantVy = ((state.waypoint.y - sub.y) / (d || 1)) * want;
      ax += (wantVx - sub.vx) * 3.2;
      ay += (wantVy - sub.vy) * 3.2;
    }
  }
  sub.vx += ax * dt;
  sub.vy += ay * dt;
  const damp = Math.exp(-TUNING.drag * dt);
  sub.vx *= damp; sub.vy *= damp;
  const speed = Math.hypot(sub.vx, sub.vy);
  if (speed > TUNING.maxSpeed) {
    sub.vx *= TUNING.maxSpeed / speed;
    sub.vy *= TUNING.maxSpeed / speed;
  }
  sub.x = clamp(sub.x + sub.vx * dt, 36, W - 36);
  sub.y = clamp(sub.y + sub.vy * dt, ICE_Y + 30, FLOOR_Y - 22);
  if (Math.abs(sub.vx) > 12) sub.face = Math.sign(sub.vx);
  sub.angle = clamp(sub.vy * 0.0009, -0.28, 0.28) * sub.face;

  // --- resources: cold water and breathing always cost
  state.warmth -= TUNING.warmthDrain * dt;
  state.oxygen -= TUNING.oxygenDrain * dt;

  // --- vents: the twist. A plume warms you and slowly cooks the hull.
  state.nearVent = null;
  state.warming = false;
  for (const vent of state.vents) {
    const d = dist(sub.x, sub.y, vent.x, vent.y - 46);
    if (d < VENT_WARM_RANGE) state.warming = true;
    if (!vent.sampled && d < DRILL_RANGE) state.nearVent = vent;
  }
  if (state.warming) {
    // One plume's worth of heat, however many vents overlap here.
    state.warmth += TUNING.ventWarmth * dt;
    state.hull -= TUNING.ventHull * dt;
  }

  // --- drilling: hold Space beside an unsampled vent
  state.drilling = Boolean(input.drill && state.nearVent);
  for (const vent of state.vents) {
    if (vent !== state.nearVent && !vent.sampled) vent.drill = Math.max(0, vent.drill - dt * 0.5);
  }
  if (state.drilling) {
    const vent = state.nearVent;
    vent.drill += dt / DRILL_SECONDS;
    state.warmth += TUNING.drillWarmth * dt;
    state.shake = Math.max(state.shake, 2.2);
    for (let i = 0; i < 3; i++) {
      state.sparks.push({
        x: vent.x + (Math.random() - 0.5) * 34, y: vent.y - 8,
        vx: (Math.random() - 0.5) * 90, vy: -40 - Math.random() * 90,
        life: 0.55, hue: vent.hue,
      });
    }
    if (vent.drill >= 1) {
      vent.sampled = true;
      vent.drill = 1;
      state.samples += 1;
      state.flash = 0.9;
      state.nearVent = null;
      addLog(state, `Sample ${state.samples}/${SAMPLES_TO_WIN} — ${vent.name}: ${vent.life}.`);
      if (state.samples >= SAMPLES_TO_WIN) {
        addLog(state, 'Enough life. Rise to the borehole, centre ice.');
      }
    }
  }

  // --- ice cracks: scrape, shove, warn
  state.inCrack = false;
  for (const crack of state.cracks) {
    const sway = Math.sin(state.time * 0.5 + crack.phase) * 10 * crack.drift;
    for (let i = 0; i + 1 < crack.pts.length; i++) {
      const [x1, y1] = crack.pts[i];
      const [x2, y2] = crack.pts[i + 1];
      if (distToSegment(sub.x, sub.y, x1 + sway, y1, x2 + sway, y2) < 30) {
        state.inCrack = true;
      }
    }
  }
  if (state.inCrack) {
    state.hull -= TUNING.crackHull * dt;
    state.shake = Math.max(state.shake, 3.4);
    sub.vx += (sub.x < W / 2 ? -1 : 1) * 130 * dt;
  }

  // --- bubbles from the sub, sparks from the drill
  if (Math.random() < dt * 7) {
    state.bubbles.push({
      x: sub.x - sub.face * 30, y: sub.y - 8,
      r: 1.6 + Math.random() * 2.8, vy: -26 - Math.random() * 30, life: 2.4,
    });
  }
  for (const b of state.bubbles) { b.y += b.vy * dt; b.x += Math.sin(state.time * 3 + b.r * 9) * 9 * dt; b.life -= dt; }
  state.bubbles = state.bubbles.filter((b) => b.life > 0 && b.y > ICE_Y + 6);
  for (const s of state.sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy -= 60 * dt; s.life -= dt; }
  state.sparks = state.sparks.filter((s) => s.life > 0);
  state.shake = Math.max(0, state.shake - dt * 7);
  state.flash = Math.max(0, state.flash - dt);

  state.warmth = clamp(state.warmth, 0, 100);
  state.oxygen = clamp(state.oxygen, 0, 100);
  state.hull = clamp(state.hull, 0, 100);

  // --- endings
  const atBorehole = dist(sub.x, sub.y, BOREHOLE.x, BOREHOLE.y + 34) < BOREHOLE.r;
  if (state.samples >= SAMPLES_TO_WIN && atBorehole) {
    endDive(state, true, `Home through the ice with ${state.samples} samples of alien life.`);
  } else if (state.warmth <= 0) {
    endDive(state, false, 'Warmth gone. The cold takes the NAIAD quietly.');
  } else if (state.oxygen <= 0) {
    endDive(state, false, 'Oxygen gone, far below the ice.');
  } else if (state.hull <= 0) {
    endDive(state, false, 'Hull breached. Europa keeps its garden.');
  }
}

export { SAMPLES_TO_WIN };
