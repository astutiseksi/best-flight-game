// Screenshot staging behind ?shot=cover|rings|harbour|landing. Each scene
// builds the real world for its mission and flies the real flight model
// forward with a simple autopilot — steer at the next ring, hold its
// altitude, keep the speed in the green — so every screenshot is a frame
// the game itself produces, from the same seed every time.

import { createPlane, stepPlane } from './physics.js';
import { createWorld, stepWorld, RUNWAY } from './world.js';
import { STEP } from './config.js';

const SCENES = {
  cover: { mission: 0, seconds: 12.5, screen: 'title' },
  rings: { mission: 0, seconds: 30, screen: 'play' },
  harbour: { mission: 1, seconds: 34, screen: 'play' },
  landing: { mission: 2, seconds: 0, screen: 'play' },
};

function autopilotControl(plane, world) {
  const target = world.rings[world.nextRing];
  let wantX = 0;
  let wantAlt = 170;
  if (target) {
    wantX = target.x;
    wantAlt = target.altitude;
  } else if (world.missionIndex === 2) {
    wantX = 0;
    wantAlt = Math.max(6, 60 - (plane.z - RUNWAY.zStart) * 0.02);
  }
  const dx = wantX - plane.x;
  const bank = clamp(dx * 0.012 - plane.heading * 0.7, -0.8, 0.8);
  const dAlt = wantAlt - plane.altitude;
  const pitch = clamp(dAlt * 0.012 - plane.verticalSpeed * 0.03, -0.75, 0.8);
  let throttle = 0.62;
  if (plane.speed < 46) throttle = 0.85;
  if (plane.speed > 62) throttle = 0.4;
  if (world.missionIndex === 2) throttle = plane.speed > 36 ? 0.14 : 0.34;
  return { pitch, bank, throttle: 0, throttleStep: 0, _setThrottle: throttle };
}

function flySeconds(plane, world, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const control = autopilotControl(plane, world);
    plane.throttle = control._setThrottle;
    stepPlane(plane, control, STEP);
    stepWorld(world, plane, STEP);
    if (world.finished) break;
  }
}

/**
 * Stage the named scene. Returns { plane, world, screen } for main.js to
 * draw once (or to hold still behind the title screen).
 */
export function stageShot(name, seed) {
  const scene = SCENES[name] || SCENES.cover;
  const plane = createPlane();
  const world = createWorld(scene.mission, seed);
  if (name === 'landing') {
    // Place the pilot on final: lined up on the last ring, configured,
    // with the runway filling the windscreen ahead of it.
    plane.x = 3;
    plane.z = RUNWAY.zStart - 905;
    plane.altitude = 80;
    plane.speed = 34;
    plane.throttle = 0.24;
    world.nextRing = 3;
    for (let i = 0; i < 3; i += 1) world.rings[i].passed = true;
    world.ringsHit = 3;
    flySeconds(plane, world, 3.0);
  } else {
    flySeconds(plane, world, scene.seconds);
  }
  return { plane, world, screen: scene.screen };
}

function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}
