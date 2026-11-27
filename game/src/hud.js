// The cockpit: a lit instrument panel under the chase view — artificial
// horizon, airspeed and altitude tapes, a compass strip, throttle, fuel and
// hull bars — plus the big HUD figures (ALT / SPD / HDG) the pilot actually
// flies by, the mission panel, and every full screen: title, briefing,
// pause, sortie complete and crash.

import { VIEW, MISSIONS } from './config.js';
import { speedKnots, altitudeFeet, headingDegrees } from './physics.js';
import { roundRect } from './render.js';

const INK = '#eaf4ff';
const DIM = '#9db8cc';
const AMBER = '#ffb340';
const GREEN = '#59e07a';
const RED = '#ff5040';

export function drawHud(ctx, plane, world, muted) {
  drawTopReadouts(ctx, plane, world);
  drawCompass(ctx, plane);
  drawMissionPanel(ctx, plane, world);
  drawPanel(ctx, plane, world);
  if (plane.stalled && !world.finished) flashWarning(ctx, 'STALL — NOSE DOWN, ADD POWER');
  else if (plane.fuel <= 22 && !world.finished) flashWarning(ctx, plane.fuel <= 0 ? 'FUEL EMPTY — GLIDE!' : 'LOW FUEL');
  else if (plane.altitude < 42 && plane.verticalSpeed < -4 && !world.finished) flashWarning(ctx, 'TERRAIN — CLIMB');
  if (world.messageTime > 0 && world.message) {
    ctx.font = '700 25px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,18,28,0.55)';
    const w = ctx.measureText(world.message).width + 36;
    roundRect(ctx, VIEW.width / 2 - w / 2, 150, w, 40, 9);
    ctx.fill();
    ctx.fillStyle = GREEN;
    ctx.fillText(world.message, VIEW.width / 2, 179);
  }
  if (muted) {
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = DIM;
    ctx.fillText('SOUND OFF (M)', VIEW.width - 16, VIEW.height - 12);
  }
}

function drawTopReadouts(ctx, plane, world) {
  ctx.fillStyle = 'rgba(8,15,24,0.62)';
  roundRect(ctx, 14, 12, 352, 64, 10);
  ctx.fill();
  ctx.textAlign = 'left';
  readout(ctx, 30, 'ALT', `${Math.round(altitudeFeet(plane))} FT`, INK);
  readout(ctx, 158, 'SPD', `${Math.round(speedKnots(plane))} KT`, INK);
  readout(ctx, 282, 'HDG', `${String(Math.round(headingDegrees(plane))).padStart(3, '0')}°`, INK);
  void world;
}

function readout(ctx, x, label, value, colour) {
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText(label, x, 34);
  ctx.font = '700 27px system-ui, sans-serif';
  ctx.fillStyle = colour;
  ctx.fillText(value, x, 64);
}

function drawCompass(ctx, plane) {
  const cx = VIEW.width / 2;
  ctx.fillStyle = 'rgba(8,15,24,0.55)';
  roundRect(ctx, cx - 170, 12, 340, 34, 8);
  ctx.fill();
  const hdg = headingDegrees(plane);
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx - 162, 14, 324, 30);
  ctx.clip();
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (let deg = 0; deg < 360; deg += 5) {
    const offset = ((deg - hdg + 540) % 360) - 180;
    if (Math.abs(offset) > 52) continue;
    const x = cx + offset * 3.1;
    if (deg % 30 === 0) {
      ctx.fillStyle = deg % 90 === 0 ? INK : DIM;
      ctx.fillText(deg === 0 ? 'N' : deg === 90 ? 'E' : deg === 180 ? 'S' : deg === 270 ? 'W' : String(deg / 10).padStart(2, '0'), x, 36);
    } else if (deg % 15 === 0) {
      ctx.fillStyle = DIM;
      ctx.fillRect(x - 0.75, 30, 1.5, 7);
    }
  }
  ctx.restore();
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.moveTo(cx - 6, 46);
  ctx.lineTo(cx + 6, 46);
  ctx.lineTo(cx, 52);
  ctx.closePath();
  ctx.fill();
}

function drawMissionPanel(ctx, plane, world) {
  const next = world.rings[world.nextRing];
  ctx.fillStyle = 'rgba(8,15,24,0.62)';
  roundRect(ctx, VIEW.width - 300, 12, 286, 118, 10);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText(world.mission.title.toUpperCase(), VIEW.width - 284, 36);
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  const done = world.ringsHit;
  const total = world.rings.length;
  ctx.fillText(world.missionIndex === 2 && !next ? 'RUNWAY 27 AHEAD — LAND GENTLY' : `TARGETS ${done}/${total}`, VIEW.width - 284, 58);
  if (next) {
    const dist = Math.max(0, Math.round(next.z - plane.z));
    const dAlt = Math.round((next.altitude - plane.altitude) * 3.281);
    ctx.fillStyle = AMBER;
    ctx.fillText(`NEXT ${next.kind === 'gate' ? 'GATE' : 'RING'} ${dist} M · ${dAlt >= 0 ? 'CLIMB' : 'SINK'} ${Math.abs(dAlt)} FT`, VIEW.width - 284, 80);
  }
  ctx.fillStyle = DIM;
  ctx.fillText(`TIME ${world.time.toFixed(1)} S · PAR ${world.mission.parSeconds} S`, VIEW.width - 284, 100);
  ctx.fillStyle = AMBER;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(`SCORE ${world.score}`, VIEW.width - 284, 122);
}

function drawPanel(ctx, plane, world) {
  const y = VIEW.height - 118;
  ctx.fillStyle = 'rgba(10,16,24,0.88)';
  roundRect(ctx, 150, y, VIEW.width - 300, 106, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,180,210,0.35)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, 150, y, VIEW.width - 300, 106, 14);
  ctx.stroke();

  drawHorizonGauge(ctx, 246, y + 50, 39, plane);
  tape(ctx, 356, y + 12, 'SPD KT', Math.round(speedKnots(plane)), [0, 40, 80, 120, 160, 200], 120);
  tape(ctx, 478, y + 12, 'ALT FT', Math.round(altitudeFeet(plane)), [0, 200, 400, 600, 800, 1000, 1200, 1400, 1600], 600);
  bar(ctx, 606, y + 18, 'THROTTLE', plane.throttle, '#ffb340');
  bar(ctx, 606, y + 58, 'FUEL', plane.fuel / 100, plane.fuel <= 22 ? RED : '#59b7e0');
  bar(ctx, 838, y + 18, 'HULL', plane.hull / 100, plane.hull <= 40 ? RED : '#59e07a');
  vspeed(ctx, 838, y + 58, plane);
  // Gear-and-flap style annunciators: lit chips that read as a flown panel.
  chip(ctx, 1010, y + 16, 'PROP', true);
  chip(ctx, 1010, y + 46, 'STALL', plane.stalled);
  chip(ctx, 1010, y + 76, 'GEAR', world.missionIndex === 2 && plane.altitude < 130);
  void world;
}

function drawHorizonGauge(ctx, cx, cy, r, plane) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-plane.bank);
  const shift = clamp(plane.pitch * 90, -30, 30);
  ctx.fillStyle = '#3f7fbf';
  ctx.fillRect(-r, -r + shift - 4, r * 2, r + 4);
  ctx.fillStyle = '#8a6b42';
  ctx.fillRect(-r, shift, r * 2, r);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-r, shift - 1.2, r * 2, 2.4);
  for (const mark of [-20, -10, 10, 20]) {
    ctx.fillRect(-9, shift - mark * 1.4 - 0.8, 18, 1.6);
  }
  ctx.restore();
  ctx.strokeStyle = '#cfd9e2';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.moveTo(cx - 16, cy);
  ctx.lineTo(cx - 4, cy);
  ctx.lineTo(cx, cy + 5);
  ctx.lineTo(cx + 4, cy);
  ctx.lineTo(cx + 16, cy);
  ctx.lineTo(cx + 16, cy + 3.4);
  ctx.lineTo(cx - 16, cy + 3.4);
  ctx.closePath();
  ctx.fill();
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = DIM;
  ctx.fillText('ATTITUDE', cx, cy + r + 15);
}

function tape(ctx, x, y, label, value, marks, windowSize) {
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = DIM;
  ctx.fillText(label, x, y + 4);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  roundRect(ctx, x, y + 10, 96, 58, 6);
  ctx.fill();
  ctx.font = '600 12px system-ui, sans-serif';
  let lastY = -100;
  for (const mark of marks) {
    const my = y + 62 - ((mark - (value - windowSize / 2)) / windowSize) * 52;
    if (my < y + 16 || my > y + 66 || my - lastY < 12) continue;
    lastY = my;
    ctx.fillStyle = DIM;
    ctx.fillText(String(mark), x + 6, my + 4);
  }
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.moveTo(x + 40, y + 39);
  ctx.lineTo(x + 48, y + 33);
  ctx.lineTo(x + 48, y + 45);
  ctx.closePath();
  ctx.fill();
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText(String(value), x + 52, y + 45);
}

function bar(ctx, x, y, label, fraction, colour) {
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = DIM;
  ctx.fillText(label, x, y + 4);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  roundRect(ctx, x, y + 9, 190, 13, 5);
  ctx.fill();
  ctx.fillStyle = colour;
  if (fraction > 0.01) {
    roundRect(ctx, x, y + 9, 190 * clamp(fraction, 0, 1), 13, 5);
    ctx.fill();
  }
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText(`${Math.round(fraction * 100)}%`, x + 196, y + 20);
}

function vspeed(ctx, x, y, plane) {
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = DIM;
  ctx.fillText('VERTICAL SPEED', x, y + 4);
  const fpm = Math.round(plane.verticalSpeed * 196.85);
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillStyle = fpm < -500 ? RED : INK;
  ctx.fillText(`${fpm >= 0 ? '+' : ''}${fpm} FPM`, x, y + 28);
}

function chip(ctx, x, y, label, lit) {
  ctx.fillStyle = lit ? 'rgba(255,179,64,0.85)' : 'rgba(255,255,255,0.08)';
  roundRect(ctx, x, y, 74, 22, 5);
  ctx.fill();
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = lit ? '#241a05' : DIM;
  ctx.fillText(label, x + 37, y + 15);
}

function flashWarning(ctx, text) {
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = RED;
  ctx.fillText(text, VIEW.width / 2, 128);
}

export function drawTitleScreen(ctx, best) {
  veil(ctx, 0.45);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = '700 64px system-ui, sans-serif';
  ctx.fillText('SKYHARBOR WINGS', VIEW.width / 2, 218);
  ctx.fillStyle = INK;
  ctx.font = '600 21px system-ui, sans-serif';
  ctx.fillText('Three sorties over the valley: rings at dawn, a harbour survey, and one gentle landing.', VIEW.width / 2, 262);
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText('ARROWS / DRAG — stick · W/S or WHEEL — throttle · P — pause · M — sound', VIEW.width / 2, 300);
  ctx.fillText('Mind the stall, mind the fuel, and put her down softly on Runway 27.', VIEW.width / 2, 328);
  if (best > 0) {
    ctx.fillStyle = AMBER;
    ctx.font = '700 19px system-ui, sans-serif';
    ctx.fillText(`BEST CAMPAIGN SCORE ${best}`, VIEW.width / 2, 372);
  }
  pulse(ctx, 'PRESS ENTER TO FLY');
}

export function drawBriefing(ctx, missionIndex) {
  const mission = MISSIONS[missionIndex];
  veil(ctx, 0.55);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = '700 40px system-ui, sans-serif';
  ctx.fillText(mission.title.toUpperCase(), VIEW.width / 2, 250);
  ctx.fillStyle = INK;
  ctx.font = '600 20px system-ui, sans-serif';
  wrapText(ctx, mission.brief, VIEW.width / 2, 300, 760, 28);
  ctx.fillStyle = DIM;
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText(`Par ${mission.parSeconds} seconds — beat it for a time bonus. Fuel left over pays too.`, VIEW.width / 2, 366);
  pulse(ctx, 'PRESS ENTER TO TAKE OFF');
}

export function drawPause(ctx) {
  veil(ctx, 0.5);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = '700 44px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, 320);
  ctx.fillStyle = DIM;
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText('P to resume', VIEW.width / 2, 356);
}

export function drawSortieEnd(ctx, world, plane, tally, campaignScore, isCampaignEnd) {
  veil(ctx, 0.58);
  ctx.textAlign = 'center';
  if (world.crashed) {
    ctx.fillStyle = RED;
    ctx.font = '700 52px system-ui, sans-serif';
    ctx.fillText(world.landingGrade ? 'CRASHED ON THE RUNWAY' : 'DOWN IN THE VALLEY', VIEW.width / 2, 208);
    ctx.fillStyle = INK;
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillText('The Skyharbor flying club will send the bill. The aeroplane deserved better.', VIEW.width / 2, 248);
  } else if (world.landed) {
    ctx.fillStyle = GREEN;
    ctx.font = '700 52px system-ui, sans-serif';
    ctx.fillText(`TOUCHDOWN — ${world.landingGrade}`, VIEW.width / 2, 208);
    ctx.fillStyle = INK;
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillText('Roll out, throttle idle, and log the landing. Campaign complete!', VIEW.width / 2, 248);
  } else {
    ctx.fillStyle = GREEN;
    ctx.font = '700 48px system-ui, sans-serif';
    ctx.fillText('SORTIE COMPLETE', VIEW.width / 2, 208);
    ctx.fillStyle = INK;
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillText(`Targets ${world.ringsHit}/${world.rings.length} · Time ${world.time.toFixed(1)} s · Fuel ${Math.round(plane.fuel)} left · Hull ${Math.round(plane.hull)}%`, VIEW.width / 2, 248);
  }
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText(`Ring & gate points ${tally.base} · Bonuses ${tally.bonus} · Sortie total ${tally.total}`, VIEW.width / 2, 292);
  ctx.fillStyle = AMBER;
  ctx.font = '700 23px system-ui, sans-serif';
  ctx.fillText(`CAMPAIGN SCORE ${campaignScore}`, VIEW.width / 2, 330);
  pulse(ctx, world.crashed ? 'PRESS ENTER TO FLY IT AGAIN' : isCampaignEnd ? 'PRESS ENTER FOR A NEW CAMPAIGN' : 'PRESS ENTER FOR THE NEXT SORTIE');
}

function veil(ctx, alpha) {
  ctx.fillStyle = `rgba(6,12,20,${alpha})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function pulse(ctx, text) {
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(text, VIEW.width / 2, 428);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, yy);
}

function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}
