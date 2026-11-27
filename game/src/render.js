// The chase-view renderer. A simple perspective projection puts the camera
// behind and above the aeroplane: the world ahead is drawn far-to-near —
// sky, sun, mountain ridges, clouds, ground bands with the river and the
// harbour, the runway, scenery billboards, the rings — and the aeroplane
// itself last, banked and pitched over its own shadow on the valley floor.

import { VIEW, FIELD_COLOURS, WATER_COLOUR, HARBOUR_COLOUR, PALETTES } from './config.js';
import { riverX, fieldIndex, isWater, RUNWAY } from './world.js';
import { hash2 } from './random.js';

export function project(plane, wx, wz, wAlt) {
  const dz = wz - plane.z;
  if (dz < 4) return null;
  const dx = wx - plane.x - Math.sin(plane.heading) * dz * 0.92;
  const scale = VIEW.fovScale / dz;
  const horizon = horizonY(plane);
  const sx = VIEW.width / 2 + dx * scale + Math.sin(plane.bank) * dz * 0.012;
  const sy = horizon + (plane.altitude + VIEW.cameraHeight - wAlt) * scale;
  return { x: sx, y: sy, scale, dz };
}

export function horizonY(plane) {
  return VIEW.horizonBase + plane.pitch * 260 - Math.min(60, plane.altitude * 0.06);
}

export function drawScene(ctx, plane, world, palette, time) {
  const pal = PALETTES[palette];
  drawSky(ctx, pal, plane, time);
  drawMountains(ctx, pal, plane);
  drawGround(ctx, plane, world, pal);
  drawRunway(ctx, plane, world);
  drawScenery(ctx, plane, world);
  drawRings(ctx, plane, world, time);
  drawPlaneShadow(ctx, plane);
  drawAircraft(ctx, plane, time);
}

function drawSky(ctx, pal, plane, time) {
  const horizon = horizonY(plane);
  const grad = ctx.createLinearGradient(0, 0, 0, horizon + 90);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.62, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, horizon + 90);

  // Sun disc with a soft halo, fixed to the sky so turns swing it.
  const sunX = VIEW.width * pal.sunX - plane.heading * 420;
  const sunY = horizon - 120 - plane.altitude * 0.05;
  const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 90);
  halo.addColorStop(0, pal.sun);
  halo.addColorStop(0.25, pal.sun + 'cc');
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 95, sunY - 95, 190, 190);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
  ctx.fill();

  // Clouds: flat-bottomed puffs drifting on parallax layers.
  ctx.fillStyle = pal.cloud;
  for (let i = 0; i < 14; i += 1) {
    const layer = i % 3;
    const speed = 6 + layer * 5;
    const baseX = hash2(i, 41) * (VIEW.width + 320) - 160;
    const cx = wrap(baseX - plane.z * 0.02 * (layer + 1) - time * speed * 0.14 - plane.heading * (160 + layer * 90), VIEW.width + 340) - 170;
    const cy = 40 + hash2(i, 97) * (horizon - 120) + layer * 16;
    const s = 0.55 + hash2(i, 7) * 0.9 + layer * 0.22;
    drawCloud(ctx, cx, cy, s);
  }
}

function drawCloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.arc(x, y, 20 * s, Math.PI * 0.95, Math.PI * 1.95);
  ctx.arc(x + 22 * s, y - 8 * s, 26 * s, Math.PI, Math.PI * 2);
  ctx.arc(x + 48 * s, y, 19 * s, Math.PI * 1.05, Math.PI * 2.02);
  ctx.closePath();
  ctx.fill();
}

function drawMountains(ctx, pal, plane) {
  const horizon = horizonY(plane);
  ridge(ctx, pal.mountainFar, horizon, 64, plane.z * 0.008 + plane.heading * 130, 13);
  ridge(ctx, pal.mountainNear, horizon, 34, plane.z * 0.02 + plane.heading * 210, 29);
}

function ridge(ctx, colour, horizon, height, offset, seed) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, horizon + 2);
  for (let x = 0; x <= VIEW.width; x += 32) {
    const n = hash2(Math.floor((x + offset) / 32), seed);
    ctx.lineTo(x, horizon - 8 - n * height);
  }
  ctx.lineTo(VIEW.width, horizon + 2);
  ctx.closePath();
  ctx.fill();
}

function drawGround(ctx, plane, world, pal) {
  const horizon = horizonY(plane);
  ctx.fillStyle = FIELD_COLOURS[2];
  ctx.fillRect(0, horizon, VIEW.width, VIEW.height - horizon);

  // Paint far bands first; each band is a slice of valley floor 40 m deep.
  const startBand = Math.floor(plane.z / VIEW.groundStrip);
  for (let i = 46; i >= 0; i -= 1) {
    const zNear = (startBand + i) * VIEW.groundStrip;
    const zFar = zNear + VIEW.groundStrip;
    const near = project(plane, plane.x, zNear, 0);
    const far = project(plane, plane.x, zFar, 0);
    if (!near || !far) continue;
    const yNear = near.y;
    const yFar = far.y;
    if (yFar > VIEW.height + 40) continue;
    paintBand(ctx, plane, world, zNear, yFar, yNear, far.scale, near.scale);
  }

  // Distance fog washes the far valley toward the sky colour.
  const fog = ctx.createLinearGradient(0, horizon, 0, horizon + 190);
  fog.addColorStop(0, pal.fog);
  fog.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = fog;
  ctx.fillRect(0, horizon, VIEW.width, 190);
}

function paintBand(ctx, plane, world, z, yFar, yNear, scaleFar, scaleNear) {
  const segments = 9;
  for (let s = 0; s < segments; s += 1) {
    const x0 = -630 + s * 140;
    const x1 = x0 + 140;
    const a = project(plane, x0, z, 0);
    const b = project(plane, x1, z, 0);
    if (!a || !b) continue;
    let colour = FIELD_COLOURS[fieldIndex(x0 + 60, z)];
    if (isWater(x0 + 70, z + 20, world.missionIndex)) {
      colour = world.missionIndex === 1 && z > 2400 && z < 3900 && x0 > 100 ? HARBOUR_COLOUR : WATER_COLOUR;
    }
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(a.x, yFar);
    ctx.lineTo(b.x, yFar);
    ctx.lineTo(b.x, yNear);
    ctx.lineTo(a.x, yNear);
    ctx.closePath();
    ctx.fill();
  }
  // The river is a bright ribbon through the bands.
  const rx = riverX(z + 20);
  const left = project(plane, rx - 30, z, 0);
  const right = project(plane, rx + 30, z, 0);
  if (left && right) {
    ctx.fillStyle = WATER_COLOUR;
    ctx.beginPath();
    ctx.moveTo(left.x, yFar);
    ctx.lineTo(right.x, yFar);
    ctx.lineTo(right.x, yNear);
    ctx.lineTo(left.x, yNear);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    ctx.fillRect(left.x + (right.x - left.x) * 0.42, yFar, Math.max(1, (right.x - left.x) * 0.1), Math.max(1, yNear - yFar));
  }
  void scaleFar;
  void scaleNear;
}

function drawRunway(ctx, plane, world) {
  if (world.missionIndex !== 2) return;
  const corners = [
    project(plane, -RUNWAY.halfWidth, RUNWAY.zStart, 0),
    project(plane, RUNWAY.halfWidth, RUNWAY.zStart, 0),
    project(plane, RUNWAY.halfWidth, RUNWAY.zEnd, 0),
    project(plane, -RUNWAY.halfWidth, RUNWAY.zEnd, 0),
  ];
  if (!corners[0] || !corners[2]) return;
  ctx.fillStyle = '#4a4d52';
  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y);
  ctx.lineTo(corners[1].x, corners[1].y);
  ctx.lineTo(corners[2].x, corners[2].y);
  ctx.lineTo(corners[3].x, corners[3].y);
  ctx.closePath();
  ctx.fill();
  // Centreline dashes and the threshold bar.
  ctx.fillStyle = '#f5f2e8';
  for (let z = RUNWAY.zStart + 60; z < RUNWAY.zEnd - 40; z += 90) {
    const a = project(plane, -1.4, z, 0);
    const b = project(plane, 1.4, z + 42, 0);
    if (!a || !b) continue;
    ctx.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.max(2, Math.abs(b.x - a.x)), Math.max(1.5, Math.abs(b.y - a.y)));
  }
  const t = project(plane, 0, RUNWAY.zStart + 8, 0);
  if (t) {
    ctx.font = `700 ${Math.max(10, t.scale * 16)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('27', t.x, t.y + t.scale * 4);
  }
  // PAPI lights: two white, two red when the approach is right.
  for (let i = 0; i < 4; i += 1) {
    const p = project(plane, -RUNWAY.halfWidth - 7, RUNWAY.zStart + 26 + i * 7, 1);
    if (!p) continue;
    ctx.fillStyle = i < 2 ? '#ffffff' : '#ff5040';
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(1.6, p.scale * 1.5), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScenery(ctx, plane, world) {
  const sorted = world.scenery
    .filter((item) => item.z > plane.z + 6 && item.z < plane.z + VIEW.drawDistance)
    .sort((a, b) => b.z - a.z);
  for (const item of sorted) {
    const p = project(plane, item.x, item.z, 0);
    if (!p || p.x < -90 || p.x > VIEW.width + 90) continue;
    const s = p.scale * item.size;
    if (item.kind === 'tree') drawTree(ctx, p.x, p.y, s, item.tone);
    else if (item.kind === 'house') drawHouse(ctx, p.x, p.y, s, item.tone, false);
    else if (item.kind === 'barn') drawHouse(ctx, p.x, p.y, s, item.tone, true);
    else if (item.kind === 'tower') drawTower(ctx, p.x, p.y, s);
    else if (item.kind === 'boat') drawBoat(ctx, p.x, p.y, s, item.tone);
  }
}

function drawTree(ctx, x, y, s, tone) {
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(x - 1.2 * s * 0.14, y - 5 * s, 2.4 * s * 0.14 + 1, 5 * s);
  ctx.fillStyle = tone < 0.5 ? '#2f6b2f' : '#3c7d38';
  ctx.beginPath();
  ctx.arc(x, y - 8 * s, 5.2 * s, 0, Math.PI * 2);
  ctx.arc(x - 3.6 * s, y - 5.4 * s, 3.6 * s, 0, Math.PI * 2);
  ctx.arc(x + 3.6 * s, y - 5.4 * s, 3.6 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawHouse(ctx, x, y, s, tone, barn) {
  const w = 9 * s;
  const h = 5.4 * s;
  ctx.fillStyle = barn ? '#9c4038' : tone < 0.5 ? '#e8ddc4' : '#d9cfd8';
  ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.fillStyle = barn ? '#6e2b25' : '#8a4b32';
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 1.2 * s, y - h);
  ctx.lineTo(x, y - h - 3.6 * s);
  ctx.lineTo(x + w / 2 + 1.2 * s, y - h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe9a3';
  ctx.fillRect(x - w * 0.28, y - h * 0.62, w * 0.18, h * 0.3);
  ctx.fillRect(x + w * 0.12, y - h * 0.62, w * 0.18, h * 0.3);
}

function drawTower(ctx, x, y, s) {
  ctx.fillStyle = '#cfd4d9';
  ctx.fillRect(x - 1.1 * s, y - 17 * s, 2.2 * s, 17 * s);
  ctx.fillStyle = '#ff4438';
  ctx.beginPath();
  ctx.arc(x, y - 17.6 * s, Math.max(1.4, 1.1 * s), 0, Math.PI * 2);
  ctx.fill();
}

function drawBoat(ctx, x, y, s, tone) {
  ctx.fillStyle = tone < 0.5 ? '#e8e4da' : '#c8553d';
  ctx.beginPath();
  ctx.moveTo(x - 6 * s, y);
  ctx.lineTo(x + 6 * s, y);
  ctx.lineTo(x + 4 * s, y + 1.8 * s);
  ctx.lineTo(x - 4 * s, y + 1.8 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f4f1e6';
  ctx.fillRect(x - 0.4 * s, y - 6.4 * s, 0.8 * s, 6.4 * s);
  ctx.beginPath();
  ctx.moveTo(x + 0.4 * s, y - 6.2 * s);
  ctx.lineTo(x + 0.4 * s, y - 0.6 * s);
  ctx.lineTo(x + 3.8 * s, y - 0.6 * s);
  ctx.closePath();
  ctx.fill();
}

function drawRings(ctx, plane, world, time) {
  for (let i = world.rings.length - 1; i >= 0; i -= 1) {
    const ring = world.rings[i];
    if (ring.z < plane.z - 30 || ring.z > plane.z + VIEW.drawDistance) continue;
    const p = project(plane, ring.x, ring.z, ring.altitude);
    if (!p) continue;
    const rx = ring.radius * p.scale;
    const ry = rx * 0.94;
    const isNext = i === world.nextRing;
    let colour = isNext ? '#ffd23e' : 'rgba(255,210,62,0.45)';
    if (ring.passed) colour = '#59e07a';
    if (ring.missed) colour = 'rgba(150,150,150,0.35)';
    if (ring.flash > 0) colour = '#a4ffb8';
    ctx.lineWidth = Math.max(2, p.scale * 2.6) + (isNext ? Math.sin(time * 6) * 0.8 + 0.8 : 0);
    ctx.strokeStyle = colour;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = Math.max(1, p.scale * 0.9);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rx * 0.86, ry * 0.86, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (isNext) {
      // A floating chevron crowns the ring you owe next.
      ctx.fillStyle = '#ffd23e';
      const bob = Math.sin(time * 3.2) * p.scale * 1.4;
      ctx.beginPath();
      ctx.moveTo(p.x - p.scale * 3.4, p.y - ry - p.scale * 5 + bob);
      ctx.lineTo(p.x + p.scale * 3.4, p.y - ry - p.scale * 5 + bob);
      ctx.lineTo(p.x, p.y - ry - p.scale * 1.8 + bob);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawPlaneShadow(ctx, plane) {
  if (plane.altitude > 320) return;
  const p = project(plane, plane.x, plane.z + 26, 0);
  if (!p) return;
  const shrink = clamp(1 - plane.altitude / 380, 0.25, 1);
  ctx.fillStyle = `rgba(20,30,16,${0.34 * shrink})`;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, 44 * shrink + 6, 9 * shrink + 2, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** The aeroplane from behind: fuselage, wing, tail, spinning prop, lights. */
export function drawAircraft(ctx, plane, time) {
  const cx = VIEW.width / 2 + plane.bank * -36;
  const cy = 512 + plane.pitch * 120;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-plane.bank * 0.62);
  const s = 1.55;

  // Main wing.
  ctx.fillStyle = '#d8542e';
  roundRect(ctx, -86 * s, -4 * s, 172 * s, 13 * s, 6 * s);
  ctx.fill();
  ctx.fillStyle = '#f2f0e9';
  roundRect(ctx, -86 * s, -4 * s, 34 * s, 13 * s, 6 * s);
  ctx.fill();
  roundRect(ctx, 52 * s, -4 * s, 34 * s, 13 * s, 6 * s);
  ctx.fill();
  // Tailplane.
  ctx.fillStyle = '#d8542e';
  roundRect(ctx, -34 * s, -34 * s, 68 * s, 9 * s, 4 * s);
  ctx.fill();
  // Fin.
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.moveTo(-4 * s, -30 * s);
  ctx.lineTo(0, -56 * s);
  ctx.lineTo(7 * s, -56 * s);
  ctx.lineTo(9 * s, -28 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d8542e';
  ctx.fillRect(-1 * s, -55 * s, 9 * s, 7 * s);
  // Fuselage, tapering to the tail.
  const body = ctx.createLinearGradient(0, -34 * s, 0, 26 * s);
  body.addColorStop(0, '#fdfbf5');
  body.addColorStop(0.7, '#e6ddcb');
  body.addColorStop(1, '#c9bda2');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 2 * s, 17 * s, 27 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-8 * s, -18 * s);
  ctx.lineTo(8 * s, -18 * s);
  ctx.lineTo(4 * s, -36 * s);
  ctx.lineTo(-4 * s, -36 * s);
  ctx.closePath();
  ctx.fill();
  // Canopy glass with a sky reflection.
  const glass = ctx.createLinearGradient(0, -26 * s, 0, -2 * s);
  glass.addColorStop(0, '#bfe6f7');
  glass.addColorStop(0.55, '#5f97b8');
  glass.addColorStop(1, '#2c4f68');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.ellipse(0, -13 * s, 10.5 * s, 13 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.ellipse(-3.6 * s, -19 * s, 3 * s, 5.4 * s, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Propeller blur disc ahead of the nose (below centre from behind) + spinner.
  const blur = 0.10 + Math.abs(Math.sin(time * 47)) * 0.05 + plane.throttle * 0.05;
  ctx.fillStyle = `rgba(60,60,66,${blur})`;
  ctx.beginPath();
  ctx.ellipse(0, 16 * s, 21 * s, 7.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#37404a';
  ctx.beginPath();
  ctx.ellipse(0, 16 * s, 5 * s, 4 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // Navigation lights: red left, green right, white tail strobe.
  light(ctx, -86 * s, 2 * s, '#ff3b30');
  light(ctx, 86 * s, 2 * s, '#2ee66b');
  if (Math.sin(time * 4.4) > 0.86) light(ctx, 0, -56 * s, '#ffffff');
  ctx.restore();
}

function light(ctx, x, y, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, 3.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawSpeedStreaks(ctx, plane, time) {
  // Kept for future weather work; the clear-sky look reads better without it.
  void ctx;
  void plane;
  void time;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

function wrap(value, span) {
  return ((value % span) + span) % span;
}
