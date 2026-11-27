// Skyharbor Wings — tuning numbers, palette and course data in one place.
// Every other module reads its constants from here so the feel of the game
// can be adjusted without hunting through the renderer or the flight model.

export const VIEW = {
  width: 1280,
  height: 720,
  horizonBase: 300, // screen y of the horizon when flying level
  cameraHeight: 7, // metres the chase camera rides above and behind the plane
  cameraBack: 16,
  fovScale: 620, // projection scale: screen px per metre at 1 m distance
  drawDistance: 2600, // metres ahead the renderer still draws
  groundStrip: 40, // metres per ground band when painting fields
};

export const PLANE = {
  minSpeed: 0,
  maxSpeed: 92, // m/s, about 179 kt flat out
  cruiseSpeed: 52,
  stallSpeed: 26, // below this the wing stops holding the plane up
  throttleRate: 0.55, // throttle units per second at full key press
  engineAccel: 14, // m/s gained per second at full throttle, level
  drag: 0.0018, // quadratic drag coefficient: full-throttle level speed settles near maxSpeed
  gravityTrade: 9.2, // speed lost per second while climbing hard
  pitchRate: 0.85, // radians per second of pitch authority
  maxPitch: 0.42, // about 24 degrees nose up or down
  bankRate: 1.5, // radians per second of roll-in
  maxBank: 0.95, // about 54 degrees of bank
  turnPerBank: 0.55, // heading change per second at full bank
  liftSink: 2.1, // gentle sink at cruise when the stick is centred
  stallSink: 11, // m/s of sink once the wing stalls
  fuelCapacity: 100,
  fuelBurn: 0.62, // units per second at full throttle
  fuelIdle: 0.08,
  startAltitude: 185, // metres, airborne starts
  startSpeed: 54,
  worldHalfWidth: 520, // soft wall: beyond this the instructor calls you back
};

export const SCORING = {
  ringCentre: 500,
  ringEdge: 250,
  checkpoint: 400,
  secondBonus: 12, // points per second under par
  fuelBonus: 9, // points per unit of fuel left at mission end
  landingSmooth: 900,
  landingFirm: 450,
  scrapeDamage: 12,
};

export const PALETTES = [
  {
    name: 'dawn',
    skyTop: '#2e4a7a',
    skyMid: '#7fa8c9',
    skyLow: '#f4c98a',
    sun: '#ffd9a0',
    sunX: 0.72,
    mountainFar: '#5d7396',
    mountainNear: '#47603f',
    cloud: 'rgba(255,244,230,0.92)',
    fog: 'rgba(244,201,138,0.35)',
  },
  {
    name: 'day',
    skyTop: '#2f6fb4',
    skyMid: '#79b4e0',
    skyLow: '#cfeaf7',
    sun: '#fff3b0',
    sunX: 0.24,
    mountainFar: '#6d8aa8',
    mountainNear: '#4d7247',
    cloud: 'rgba(255,255,255,0.95)',
    fog: 'rgba(207,234,247,0.30)',
  },
  {
    name: 'dusk',
    skyTop: '#33356e',
    skyMid: '#8a5f9e',
    skyLow: '#f79d65',
    sun: '#ffb37a',
    sunX: 0.5,
    mountainFar: '#4c4470',
    mountainNear: '#3d4a3a',
    cloud: 'rgba(255,214,190,0.9)',
    fog: 'rgba(247,157,101,0.32)',
  },
];

export const FIELD_COLOURS = ['#69a24b', '#7db35a', '#5b9344', '#a9b45e', '#c2b280', '#6aa84f', '#8fae5c'];
export const WATER_COLOUR = '#3f7fbf';
export const HARBOUR_COLOUR = '#3574ad';

export const MISSIONS = [
  {
    id: 'rings',
    title: 'Mission 1 — Dawn Ring Run',
    brief: 'Thread all 8 rings over the valley. Centre hits pay double. Watch your fuel on the climb.',
    parSeconds: 95,
    palette: 0,
    startZ: 0,
  },
  {
    id: 'harbour',
    title: 'Mission 2 — Harbour Survey',
    brief: 'Fly the 6 survey gates over Skyharbor town and the harbour. Gates sit high and low — plan your energy.',
    parSeconds: 120,
    palette: 1,
    startZ: 0,
  },
  {
    id: 'landing',
    title: 'Mission 3 — Final Approach',
    brief: 'Four rings line you up with Runway 27. Cross the threshold slow, low and centred: under 72 kt, gentle sink.',
    parSeconds: 130,
    palette: 2,
    startZ: 0,
  },
];

export const STEP = 1 / 120; // fixed simulation step, seconds
export const STORAGE_KEY = 'skyharbor-wings-best';
