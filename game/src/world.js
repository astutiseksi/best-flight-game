// The valley of Skyharbor: terrain features, the ring lines of the three
// missions, the runway, and the rules that score a sortie — ring hits, gate
// passes, ground strikes and the landing grade. Rendering reads this state;
// only this module and physics.js ever change it.

import { MISSIONS, SCORING } from './config.js';
import { createRng, randRange, hash2 } from './random.js';

export const EVENT_RING = 1;
export const EVENT_GATE = 2;
export const EVENT_CRASH = 4;
export const EVENT_LANDED = 8;
export const EVENT_MISSED = 16;

export const RUNWAY = { zStart: 4300, zEnd: 5050, halfWidth: 21, headingDeg: 270 };

/** River centreline: a slow sine the renderer paints and mission 2 follows. */
export function riverX(z) {
  return Math.sin(z * 0.0011) * 190 + Math.sin(z * 0.00037) * 90;
}

/** Ground colour band index for a patch of valley floor. */
export function fieldIndex(x, z) {
  const band = Math.floor(z / 160);
  const side = Math.floor((x + 700) / 230);
  return Math.floor(hash2(band, side) * 7) % 7;
}

export function isWater(x, z, missionIndex) {
  if (Math.abs(x - riverX(z)) < 34) return true;
  // The harbour basin opens on the east side during the survey mission.
  if (missionIndex === 1 && z > 2400 && z < 3900 && x > 120) return true;
  return false;
}

function makeRing(rng, z, x, altitude, radius, kind) {
  return { z, x, altitude, radius, kind, passed: false, missed: false, flash: 0 };
}

/** Build the ring/gate line for one mission. Deterministic per seed. */
export function buildCourse(missionIndex, seed) {
  const rng = createRng(seed * 977 + missionIndex * 131 + 7);
  const rings = [];
  if (missionIndex === 0) {
    let x = 0;
    for (let i = 0; i < 8; i += 1) {
      x = clamp(x + randRange(rng, -130, 130), -260, 260);
      const altitude = 120 + Math.sin(i * 0.9) * 55 + randRange(rng, -14, 14);
      rings.push(makeRing(rng, 620 + i * 560, x, altitude, 26, 'ring'));
    }
  } else if (missionIndex === 1) {
    const heights = [210, 95, 240, 70, 190, 120];
    for (let i = 0; i < 6; i += 1) {
      const z = 640 + i * 620;
      const nearHarbour = z > 2400 && z < 3900;
      const x = nearHarbour ? randRange(rng, 130, 300) : clamp(riverX(z) + randRange(rng, -70, 70), -320, 320);
      rings.push(makeRing(rng, z, x, heights[i], 30, 'gate'));
    }
  } else {
    // Final approach: four rings walk the pilot down the glide slope to 27.
    const slope = [
      { z: 1500, x: -60, altitude: 235 },
      { z: 2300, x: 30, altitude: 180 },
      { z: 3100, x: -12, altitude: 118 },
      { z: 3850, x: 0, altitude: 55 },
    ];
    for (const point of slope) rings.push(makeRing(rng, point.z, point.x, point.altitude, 28, 'ring'));
  }
  return { rings, length: missionIndex === 2 ? RUNWAY.zEnd : 5400 };
}

/** Scenery objects (trees, houses, barns, boats, lights) for a stretch. */
export function buildScenery(missionIndex, seed) {
  const rng = createRng(seed * 331 + missionIndex * 57 + 19);
  const items = [];
  for (let z = 120; z < 5600; z += randRange(rng, 55, 130)) {
    const side = rng() < 0.5 ? -1 : 1;
    const x = side * randRange(rng, 60, 470);
    if (Math.abs(x - riverX(z)) < 55) continue;
    const roll = rng();
    const kind = roll < 0.52 ? 'tree' : roll < 0.72 ? 'house' : roll < 0.86 ? 'barn' : 'tower';
    items.push({ z, x, kind, size: randRange(rng, 0.8, 1.5), tone: rng() });
  }
  if (missionIndex === 1) {
    for (let i = 0; i < 7; i += 1) {
      items.push({ z: 2500 + i * 190, x: 210 + Math.sin(i * 1.7) * 90, kind: 'boat', size: 1.2, tone: i / 7 });
    }
    for (let i = 0; i < 9; i += 1) {
      items.push({ z: 900 + i * 330, x: -190 + (i % 3) * 46, kind: 'house', size: 1.25, tone: rng() });
    }
  }
  return items;
}

export function createWorld(missionIndex, seed) {
  const course = buildCourse(missionIndex, seed);
  return {
    missionIndex,
    mission: MISSIONS[missionIndex],
    rings: course.rings,
    courseLength: course.length,
    scenery: buildScenery(missionIndex, seed),
    nextRing: 0,
    ringsHit: 0,
    score: 0,
    time: 0,
    finished: false,
    crashed: false,
    landed: false,
    landingGrade: '',
    message: '',
    messageTime: 0,
  };
}

/**
 * Score the plane against the course for one step. Returns event flags so
 * the caller can play sounds and flash the HUD.
 */
export function stepWorld(world, plane, dt) {
  let events = 0;
  world.time += dt;
  if (world.messageTime > 0) world.messageTime -= dt;
  for (const ring of world.rings) if (ring.flash > 0) ring.flash -= dt;

  const target = world.rings[world.nextRing];
  if (target && plane.z >= target.z) {
    const dx = plane.x - target.x;
    const dy = plane.altitude - target.altitude;
    const dist = Math.hypot(dx, dy);
    if (dist <= target.radius * 0.55) {
      target.passed = true;
      world.score += target.kind === 'gate' ? SCORING.checkpoint : SCORING.ringCentre;
      world.ringsHit += 1;
      target.flash = 0.7;
      world.message = target.kind === 'gate' ? 'SURVEY GATE LOGGED' : 'CLEAN THROUGH THE RING';
      events |= target.kind === 'gate' ? EVENT_GATE : EVENT_RING;
    } else if (dist <= target.radius) {
      target.passed = true;
      world.score += target.kind === 'gate' ? Math.floor(SCORING.checkpoint / 2) : SCORING.ringEdge;
      world.ringsHit += 1;
      target.flash = 0.7;
      plane.hull = Math.max(0, plane.hull - SCORING.scrapeDamage);
      world.message = 'CLIPPED IT — HULL SCRAPED';
      events |= EVENT_RING;
    } else {
      target.missed = true;
      world.message = 'MISSED — PRESS ON';
      events |= EVENT_MISSED;
    }
    world.messageTime = 2.2;
    world.nextRing += 1;
  }

  if (plane.grounded && !world.finished) {
    const onRunway = world.missionIndex === 2 && plane.z > RUNWAY.zStart && plane.z < RUNWAY.zEnd && Math.abs(plane.x) < RUNWAY.halfWidth;
    if (onRunway) {
      const knots = plane.speed * 1.944;
      const sink = Math.abs(Math.min(0, plane.verticalSpeed));
      if (knots <= 74 && sink <= 3.2 && plane.hull > 0) {
        world.landed = true;
        world.finished = true;
        world.landingGrade = sink <= 1.6 && knots <= 62 ? 'SMOOTH' : 'FIRM';
        world.score += world.landingGrade === 'SMOOTH' ? SCORING.landingSmooth : SCORING.landingFirm;
        events |= EVENT_LANDED;
      } else {
        world.crashed = true;
        world.finished = true;
        world.landingGrade = 'CRASHED ON THE RUNWAY';
        events |= EVENT_CRASH;
      }
    } else {
      world.crashed = true;
      world.finished = true;
      events |= EVENT_CRASH;
    }
  }

  // A sortie also ends when the course runs out with the plane still flying.
  if (!world.finished && plane.z > world.courseLength && world.missionIndex !== 2) {
    world.finished = true;
  }
  if (!world.finished && world.missionIndex === 2 && plane.z > RUNWAY.zEnd + 350) {
    world.finished = true; // overshot the runway entirely
  }
  return events;
}

/** End-of-sortie tally: time and fuel bonuses on top of the ring score. */
export function finaliseScore(world, plane) {
  let bonus = 0;
  if (!world.crashed) {
    bonus += Math.max(0, Math.floor((world.mission.parSeconds - world.time) * SCORING.secondBonus));
    bonus += Math.floor(plane.fuel * SCORING.fuelBonus);
  }
  return { base: world.score, bonus, total: world.score + bonus };
}

function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}
