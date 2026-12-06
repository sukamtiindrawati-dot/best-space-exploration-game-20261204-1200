// Garden of Europa — canvas rendering.
// Everything is drawn with paths and gradients: no images, no fonts to load.

import { W, H, ICE_Y, FLOOR_Y, BOREHOLE, SAMPLES_TO_WIN } from './config.js';

const FONT = 'Georgia, "Times New Roman", serif';
const SANS = 'Verdana, Geneva, sans-serif';

// Fixed scatter so the seabed and marine snow do not jitter between frames.
function scatter(seed, count, fn) {
  let s = seed;
  const rand = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  for (let i = 0; i < count; i++) fn(rand(), rand(), rand());
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawOcean(ctx, state) {
  const sea = ctx.createLinearGradient(0, 0, 0, H);
  sea.addColorStop(0, '#0a3a58');
  sea.addColorStop(0.45, '#06263f');
  sea.addColorStop(1, '#03131f');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, W, H);

  // Light falling through the borehole.
  const beam = ctx.createLinearGradient(0, ICE_Y, 0, 560);
  beam.addColorStop(0, 'rgba(190,235,255,0.30)');
  beam.addColorStop(1, 'rgba(190,235,255,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(BOREHOLE.x - 34, ICE_Y);
  ctx.lineTo(BOREHOLE.x + 34, ICE_Y);
  ctx.lineTo(BOREHOLE.x + 150, 560);
  ctx.lineTo(BOREHOLE.x - 150, 560);
  ctx.closePath();
  ctx.fill();

  // Marine snow.
  ctx.fillStyle = 'rgba(220,240,255,0.5)';
  scatter(1234567, 130, (a, b, c) => {
    const y = ICE_Y + ((b * H + state.time * (4 + c * 7)) % (FLOOR_Y - ICE_Y));
    ctx.beginPath();
    ctx.arc(a * W, y, 0.8 + c * 1.7, 0, 6.29);
    ctx.fill();
  });

  // Distant silhouettes: slow Europan swimmers, pure decoration.
  ctx.strokeStyle = 'rgba(140,200,230,0.20)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const x = ((state.time * (9 + i * 5) + i * 470) % (W + 260)) - 130;
    const y = 300 + i * 105 + Math.sin(state.time * 0.7 + i * 2) * 14;
    ctx.beginPath();
    ctx.moveTo(x - 46, y);
    ctx.quadraticCurveTo(x, y - 17, x + 46, y);
    ctx.quadraticCurveTo(x, y + 13, x - 46, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 46, y);
    ctx.lineTo(x - 68, y - 15);
    ctx.lineTo(x - 66, y + 14);
    ctx.closePath();
    ctx.stroke();
  }
}

function drawIceAndFloor(ctx, state) {
  // Ice ceiling with a jagged underside.
  const ice = ctx.createLinearGradient(0, 0, 0, ICE_Y + 26);
  ice.addColorStop(0, '#dff4ff');
  ice.addColorStop(1, '#8fc6e4');
  ctx.fillStyle = ice;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(W, 0);
  ctx.lineTo(W, ICE_Y - 14);
  scatter(98765, 26, () => {});
  for (let x = W; x >= 0; x -= 64) {
    const tooth = 6 + ((x * 37) % 13);
    ctx.lineTo(x - 32, ICE_Y + tooth - 10);
    ctx.lineTo(x - 64, ICE_Y - 12);
  }
  ctx.closePath();
  ctx.fill();

  // Borehole: the way home, glowing once enough samples are aboard.
  const ready = state.samples >= SAMPLES_TO_WIN;
  const pulse = ready ? 0.65 + Math.sin(state.time * 4) * 0.35 : 0.35;
  ctx.fillStyle = `rgba(255,244,190,${pulse})`;
  ctx.beginPath();
  ctx.ellipse(BOREHOLE.x, ICE_Y - 16, 40, 17, 0, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = ready ? '#ffe9a3' : 'rgba(230,248,255,0.75)';
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.arc(BOREHOLE.x, ICE_Y + 34, BOREHOLE.r - 8, 0, 6.29);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#eaf8ff';
  ctx.font = `bold 15px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText(ready ? 'BOREHOLE — RISE HERE' : 'BOREHOLE', BOREHOLE.x, ICE_Y + 104);

  // Seabed.
  const rock = ctx.createLinearGradient(0, FLOOR_Y - 30, 0, H);
  rock.addColorStop(0, '#274b5c');
  rock.addColorStop(1, '#0b2233');
  ctx.fillStyle = rock;
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, FLOOR_Y + 18);
  for (let x = 0; x <= W; x += 80) {
    ctx.lineTo(x + 40, FLOOR_Y - 6 - ((x * 53) % 19));
    ctx.lineTo(x + 80, FLOOR_Y + 16);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  scatter(24680, 90, (a, b, c) => {
    ctx.fillStyle = c > 0.6 ? 'rgba(150,220,205,0.35)' : 'rgba(20,50,66,0.8)';
    ctx.beginPath();
    ctx.ellipse(a * W, FLOOR_Y + 14 + b * 58, 3 + c * 9, 2 + c * 4, 0, 0, 6.29);
    ctx.fill();
  });
}

function drawVent(ctx, state, vent) {
  const { x, y } = vent;
  // Warm plume.
  const plume = ctx.createRadialGradient(x, y - 52, 6, x, y - 52, 132);
  plume.addColorStop(0, 'rgba(255,166,88,0.34)');
  plume.addColorStop(1, 'rgba(255,120,60,0)');
  ctx.fillStyle = plume;
  ctx.beginPath();
  ctx.arc(x, y - 52, 132, 0, 6.29);
  ctx.fill();

  // Chimney rock.
  ctx.fillStyle = '#17384a';
  ctx.beginPath();
  ctx.moveTo(x - 34, y + 16);
  ctx.lineTo(x - 15, y - 44);
  ctx.lineTo(x - 4, y - 62);
  ctx.lineTo(x + 10, y - 56);
  ctx.lineTo(x + 20, y - 30);
  ctx.lineTo(x + 36, y + 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = vent.sampled ? '#5c7a72' : vent.hue;
  ctx.beginPath();
  ctx.ellipse(x + 3, y - 58, 11, 5, 0, 0, 6.29);
  ctx.fill();

  // Rising shimmer particles.
  ctx.fillStyle = vent.sampled ? 'rgba(170,220,205,0.45)' : 'rgba(255,190,120,0.75)';
  for (let i = 0; i < 9; i++) {
    const rise = (state.time * (26 + i * 4) + i * 37) % 118;
    const px = x + Math.sin(state.time * 2.2 + i * 1.7) * (5 + rise * 0.16);
    ctx.beginPath();
    ctx.arc(px, y - 62 - rise, 1.6 + (i % 3), 0, 6.29);
    ctx.fill();
  }

  // Garden life: little glowing fans around the base.
  for (let i = -2; i <= 2; i++) {
    if (i === 0) continue;
    const gx = x + i * 24;
    const sway = Math.sin(state.time * 1.6 + i + x) * 4;
    ctx.strokeStyle = vent.sampled ? 'rgba(120,200,180,0.8)' : 'rgba(255,205,140,0.9)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(gx, y + 12);
    ctx.quadraticCurveTo(gx + sway, y - 8, gx + sway * 1.6, y - 20 - Math.abs(i) * -3);
    ctx.stroke();
    ctx.fillStyle = vent.sampled ? '#9fe8cf' : '#ffe3ae';
    ctx.beginPath();
    ctx.arc(gx + sway * 1.6, y - 22, 3.4, 0, 6.29);
    ctx.fill();
  }

  // Name above the plume (clear of the log panel) + drill progress ring.
  ctx.font = `bold 14px ${SANS}`;
  ctx.textAlign = 'center';
  const label = vent.sampled ? `${vent.name} ✓` : vent.name;
  const labelW = ctx.measureText(label).width + 18;
  ctx.fillStyle = 'rgba(3,20,34,0.62)';
  roundRect(ctx, x - labelW / 2, y - 166, labelW, 24, 8);
  ctx.fill();
  ctx.fillStyle = vent.sampled ? 'rgba(180,235,215,0.95)' : '#ffe9c9';
  ctx.fillText(label, x, y - 149);
  if (!vent.sampled && vent.drill > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(x, y - 96, 24, 0, 6.29);
    ctx.stroke();
    ctx.strokeStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(x, y - 96, 24, -Math.PI / 2, -Math.PI / 2 + vent.drill * 6.29);
    ctx.stroke();
  }
}

function drawCracks(ctx, state) {
  for (const crack of state.cracks) {
    const sway = Math.sin(state.time * 0.5 + crack.phase) * 10 * crack.drift;
    ctx.strokeStyle = 'rgba(190,235,255,0.85)';
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    crack.pts.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x + sway, y);
      else ctx.lineTo(x + sway, y);
    });
    ctx.stroke();
    ctx.strokeStyle = 'rgba(90,170,220,0.55)';
    ctx.lineWidth = 11;
    ctx.stroke();
    // Splinter branches.
    ctx.strokeStyle = 'rgba(190,235,255,0.5)';
    ctx.lineWidth = 2.4;
    crack.pts.forEach(([x, y], i) => {
      ctx.beginPath();
      ctx.moveTo(x + sway, y);
      ctx.lineTo(x + sway + (i % 2 ? 34 : -30), y + 26);
      ctx.stroke();
    });
  }
}

function drawSub(ctx, state) {
  const sub = state.sub;
  // Headlamp cone.
  const lamp = ctx.createRadialGradient(sub.x, sub.y, 8, sub.x + sub.face * 190, sub.y, 210);
  lamp.addColorStop(0, 'rgba(255,240,190,0.20)');
  lamp.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = lamp;
  ctx.beginPath();
  ctx.moveTo(sub.x + sub.face * 26, sub.y);
  ctx.lineTo(sub.x + sub.face * 215, sub.y - 74);
  ctx.lineTo(sub.x + sub.face * 215, sub.y + 74);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.translate(sub.x, sub.y);
  ctx.rotate(sub.angle);
  ctx.scale(sub.face, 1);
  // Hull.
  const hull = ctx.createLinearGradient(0, -20, 0, 20);
  hull.addColorStop(0, '#ffd166');
  hull.addColorStop(0.55, '#f4a259');
  hull.addColorStop(1, '#c96f2e');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.ellipse(0, 0, 38, 19, 0, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,45,10,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Sail and periscope.
  ctx.fillStyle = '#e88f43';
  roundRect(ctx, -12, -30, 26, 15, 5);
  ctx.fill();
  ctx.fillRect(6, -40, 4, 12);
  // Portholes.
  ctx.fillStyle = '#bfefff';
  for (const px of [-18, -2, 15]) {
    ctx.beginPath();
    ctx.arc(px, -2, 6, 0, 6.29);
    ctx.fill();
    ctx.strokeStyle = '#7a4a1c';
    ctx.stroke();
  }
  // Tail fin + propeller blur.
  ctx.fillStyle = '#d97e36';
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.lineTo(-50, -17);
  ctx.lineTo(-46, 0);
  ctx.lineTo(-50, 17);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,235,200,0.75)';
  ctx.lineWidth = 3;
  const spin = Math.sin(state.time * 26) * 13;
  ctx.beginPath();
  ctx.moveTo(-52, -spin);
  ctx.lineTo(-52, spin);
  ctx.stroke();
  // Drill arm when drilling.
  if (state.drilling) {
    ctx.strokeStyle = '#ffe9a3';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(18, 14);
    ctx.lineTo(34, 38 + Math.sin(state.time * 40) * 3);
    ctx.stroke();
  }
  ctx.restore();

  // Waypoint marker.
  if (state.waypoint) {
    const { x, y } = state.waypoint;
    ctx.strokeStyle = 'rgba(160,240,255,0.9)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(x, y, 11 + Math.sin(state.time * 5) * 2.5, 0, 6.29);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 16, y); ctx.lineTo(x - 5, y);
    ctx.moveTo(x + 5, y); ctx.lineTo(x + 16, y);
    ctx.moveTo(x, y - 16); ctx.lineTo(x, y - 5);
    ctx.moveTo(x, y + 5); ctx.lineTo(x, y + 16);
    ctx.stroke();
  }
}

function bar(ctx, x, y, label, value, colour) {
  ctx.fillStyle = 'rgba(4,24,38,0.72)';
  roundRect(ctx, x, y, 218, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#dff4ff';
  ctx.font = `bold 13px ${SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 10, y + 20);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, x + 82, y + 8, 96, 14, 7);
  ctx.fill();
  ctx.fillStyle = value < 26 ? '#ff6b6b' : colour;
  if (value > 0) {
    roundRect(ctx, x + 82, y + 8, Math.max(8, (96 * value) / 100), 14, 7);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 13px ${SANS}`;
  ctx.fillText(String(Math.ceil(value)), x + 186, y + 20);
}

function drawHud(ctx, state) {
  bar(ctx, 18, 112, 'WARMTH', state.warmth, '#ffb35c');
  bar(ctx, 18, 150, 'OXYGEN', state.oxygen, '#7fe3ff');
  bar(ctx, 18, 188, 'HULL', state.hull, '#9fe8a8');

  // Samples, top right.
  ctx.fillStyle = 'rgba(4,24,38,0.72)';
  roundRect(ctx, W - 250, 112, 232, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#ffe9c9';
  ctx.font = `bold 16px ${SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText(`SAMPLES  ${state.samples} / ${SAMPLES_TO_WIN}`, W - 232, 140);
  for (let i = 0; i < SAMPLES_TO_WIN; i++) {
    ctx.fillStyle = i < state.samples ? '#ffd166' : 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.arc(W - 96 + i * 20, 134, 7, 0, 6.29);
    ctx.fill();
  }

  // Context prompt, centre bottom above the log.
  let prompt = '';
  if (state.phase === 'dive') {
    if (state.drilling) prompt = 'DRILLING… keep holding Space';
    else if (state.nearVent) prompt = `Hold SPACE to drill ${state.nearVent.name}`;
    else if (state.samples >= SAMPLES_TO_WIN) prompt = 'Samples complete — rise into the borehole ring';
    else if (state.warming) prompt = 'Vent heat: warmth rising, hull cooking — do not linger';
    else if (state.inCrack) prompt = 'ICE CRACK — hull scraping, get clear!';
  }
  if (prompt) {
    ctx.font = `bold 19px ${SANS}`;
    const w = ctx.measureText(prompt).width + 36;
    ctx.fillStyle = state.inCrack ? 'rgba(120,20,20,0.82)' : 'rgba(4,24,38,0.78)';
    roundRect(ctx, (W - w) / 2, 462, w, 38, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(prompt, W / 2, 487);
  }

  // Discovery log, bottom left.
  ctx.fillStyle = 'rgba(3,18,30,0.78)';
  roundRect(ctx, 18, H - 118, 560, 100, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,210,240,0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#8fd8f2';
  ctx.font = `bold 12px ${SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', 34, H - 96);
  ctx.font = `14px ${SANS}`;
  state.log.slice(-4).forEach((line, i) => {
    ctx.fillStyle = i === state.log.slice(-4).length - 1 ? '#ffffff' : 'rgba(215,240,255,0.78)';
    ctx.fillText(line, 34, H - 74 + i * 19);
  });

  // Controls reminder, bottom right.
  ctx.fillStyle = 'rgba(3,18,30,0.66)';
  roundRect(ctx, W - 372, H - 64, 354, 46, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(225,246,255,0.92)';
  ctx.font = `13px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText('WASD / arrows or click to swim · hold Space to drill', W - 195, H - 36);
}

function panel(ctx, title, lines, footer) {
  ctx.fillStyle = 'rgba(2,14,24,0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(5,30,48,0.96)';
  roundRect(ctx, W / 2 - 430, 104, 860, 584, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.75)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = `bold 56px ${FONT}`;
  ctx.fillText(title, W / 2, 188);
  ctx.fillStyle = '#e8f7ff';
  ctx.font = `18px ${SANS}`;
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 240 + i * 29));
  ctx.fillStyle = '#9fe8cf';
  ctx.font = `bold 21px ${SANS}`;
  ctx.fillText(footer, W / 2, 652);
}

export function draw(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake * 2, (Math.random() - 0.5) * state.shake * 2);
  }
  drawOcean(ctx, state);
  drawIceAndFloor(ctx, state);
  for (const vent of state.vents) drawVent(ctx, state, vent);
  drawCracks(ctx, state);

  // Bubbles and drill sparks.
  ctx.strokeStyle = 'rgba(210,245,255,0.8)';
  ctx.lineWidth = 1.4;
  for (const b of state.bubbles) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, 6.29);
    ctx.stroke();
  }
  for (const s of state.sparks) {
    ctx.fillStyle = s.hue;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 2.6, 0, 6.29);
    ctx.fill();
  }

  drawSub(ctx, state);
  ctx.restore();

  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,220,150,${state.flash * 0.22})`;
    ctx.fillRect(0, 0, W, H);
  }

  if (state.phase === 'dive') drawHud(ctx, state);

  if (state.phase === 'title') {
    panel(ctx, 'Garden of Europa', [
      'Beneath Europa’s ice lies a dark ocean — and, maybe, life.',
      'Pilot the submersible NAIAD down to the hydrothermal vents.',
      '',
      'RULES  Drill 4 vents for life samples, then rise back',
      'through the borehole before warmth or oxygen runs out.',
      'Avoid the drifting ice cracks: they scrape your hull.',
      '',
      'TWIST  A vent plume warms you — but cooks your hull.',
      'Warm up, sample, and leave. Lingering is fatal.',
      '',
      'CONTROLS  WASD / arrows or click to swim · hold Space to drill',
    ], 'Click or press Enter to dive');
  } else if (state.phase === 'end') {
    const mins = Math.floor(state.time / 60);
    const secs = String(Math.floor(state.time % 60)).padStart(2, '0');
    panel(ctx, state.won ? 'The Garden Is Real' : 'Lost Under the Ice', [
      state.endReason,
      '',
      `Samples aboard: ${state.samples} / ${SAMPLES_TO_WIN}`,
      `Dive time: ${mins}:${secs} · Warmth ${Math.ceil(state.warmth)} · Oxygen ${Math.ceil(state.oxygen)} · Hull ${Math.ceil(state.hull)}`,
      '',
      ...state.log.slice(-4),
    ], 'Click or press R to dive again');
  }
}
