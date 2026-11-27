// The flight model: one fixed step of throttle, pitch, bank, lift and stall.
// Deliberately arcade-true rather than simulator-deep — the throttle buys
// speed, the nose trades speed for height, the wing quits below stall speed,
// and a banked wing is what turns the aeroplane. Fuel and hull live here too,
// because every decision the pilot makes is paid for in one of the three.

import { PLANE } from './config.js';

export function createPlane() {
  return {
    x: 0, // metres right of the course centreline
    z: 0, // metres along the course
    altitude: PLANE.startAltitude, // metres above the valley floor
    speed: PLANE.startSpeed, // m/s
    heading: 0, // radians, 0 = straight down the course
    pitch: 0, // radians, positive = nose up
    bank: 0, // radians, positive = right wing down
    throttle: 0.62, // 0..1
    verticalSpeed: 0, // m/s, positive climbing
    fuel: PLANE.fuelCapacity,
    hull: 100,
    stalled: false,
    engineOut: false,
    grounded: false,
  };
}

export function resetPlane(plane) {
  const fresh = createPlane();
  Object.assign(plane, fresh);
  return plane;
}

/** Advance the plane one step. Returns nothing; read the plane afterwards. */
export function stepPlane(plane, control, dt) {
  // Throttle lever, with the mouse wheel arriving as small steps.
  plane.throttle = clamp(plane.throttle + control.throttle * PLANE.throttleRate * dt + (control.throttleStep || 0), 0, 1);
  plane.engineOut = plane.fuel <= 0;
  const power = plane.engineOut ? 0 : plane.throttle;

  // Stick moves pitch and bank toward the commanded attitude, not instantly:
  // the aeroplane answers at every speed, but it still has weight.
  const authority = clamp(plane.speed / 40, 0.35, 1);
  plane.pitch = approach(plane.pitch, control.pitch * PLANE.maxPitch, PLANE.pitchRate * authority * dt);
  plane.bank = approach(plane.bank, control.bank * PLANE.maxBank, PLANE.bankRate * dt);

  // Speed: engine pushes, drag resists, and pointing the nose up or down
  // trades height for speed exactly the way a student pilot learns it.
  const climbRate = Math.sin(plane.pitch);
  let accel = power * PLANE.engineAccel - PLANE.drag * plane.speed * plane.speed - climbRate * PLANE.gravityTrade;
  plane.speed = clamp(plane.speed + accel * dt, PLANE.minSpeed, PLANE.maxSpeed + 6);

  // Heading follows bank; a steeper bank turns faster but costs lift.
  plane.heading += Math.sin(plane.bank) * PLANE.turnPerBank * authority * dt * 1.6;

  // Vertical: lift from speed and pitch, sink when slow, a hard drop stalled.
  plane.stalled = plane.speed < PLANE.stallSpeed;
  let vs = Math.sin(plane.pitch) * plane.speed * 0.62 - PLANE.liftSink * (1 - clamp(plane.speed / 60, 0, 1));
  if (plane.stalled) vs -= PLANE.stallSink * (1 - plane.speed / PLANE.stallSpeed);
  vs -= Math.abs(Math.sin(plane.bank)) * 2.4; // banked wings lift less upward
  plane.verticalSpeed = vs;
  plane.altitude += vs * dt;

  // Travel along the heading, not just down the course.
  plane.x += Math.sin(plane.heading) * plane.speed * dt;
  plane.z += Math.cos(plane.heading) * plane.speed * dt;

  // Fuel burns with the throttle; a dry tank means gliding from here on.
  if (!plane.engineOut) {
    plane.fuel = Math.max(0, plane.fuel - (PLANE.fuelIdle + power * PLANE.fuelBurn) * dt);
  }
  plane.grounded = plane.altitude <= 0;
  if (plane.altitude < 0) plane.altitude = 0;
}

export function scrape(plane, amount) {
  plane.hull = Math.max(0, plane.hull - amount);
}

export function speedKnots(plane) {
  return plane.speed * 1.944;
}

export function altitudeFeet(plane) {
  return plane.altitude * 3.281;
}

export function headingDegrees(plane) {
  const deg = (plane.heading * 180) / Math.PI;
  return ((deg % 360) + 360) % 360;
}

function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

function approach(value, target, maxDelta) {
  if (value < target) return Math.min(target, value + maxDelta);
  return Math.max(target, value - maxDelta);
}
