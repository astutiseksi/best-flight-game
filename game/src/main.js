// Skyharbor Wings — boot, the fixed-step loop, and the campaign flow:
// title → briefing → fly the sortie → tally → next sortie → campaign end.
// The simulation always advances in STEP-sized pieces through physics.js
// and world.js, so the game plays the same at any refresh rate, and the
// screenshot scenes in shots.js can drive the very same code.

import { VIEW, STEP, MISSIONS, STORAGE_KEY } from './config.js';
import { createInput } from './input.js';
import { createPlane, resetPlane, stepPlane } from './physics.js';
import { createWorld, stepWorld, finaliseScore, EVENT_RING, EVENT_GATE, EVENT_CRASH, EVENT_LANDED, EVENT_MISSED } from './world.js';
import { drawScene } from './render.js';
import { drawHud, drawTitleScreen, drawBriefing, drawPause, drawSortieEnd } from './hud.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7) || 7;
const shotName = params.get('shot');
const audio = createAudio();
const input = createInput(canvas);

let best = 0;
try {
  best = Number(localStorage.getItem(STORAGE_KEY) || 0) || 0;
} catch {
  best = 0;
}

const game = {
  screen: 'title', // title | briefing | play | pause | end
  missionIndex: 0,
  plane: createPlane(),
  world: createWorld(0, seed),
  campaignScore: 0,
  tally: { base: 0, bonus: 0, total: 0 },
  time: 0,
};

// Screenshot mode: stage one real frame and hold it; no loop, no input.
if (shotName) {
  const staged = stageShot(shotName, seed);
  game.plane = staged.plane;
  game.world = staged.world;
  game.missionIndex = staged.world.missionIndex;
  game.screen = staged.screen === 'title' ? 'title' : 'play';
  drawFrame(0);
  if (staged.screen === 'title') drawTitleScreen(ctx, best);
  status.textContent = `Skyharbor Wings screenshot scene ${shotName}`;
} else {
  let last = performance.now();
  let accumulator = 0;
  const frame = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += dt;
    const control = input.read();
    handleControl(control);
    while (accumulator >= STEP) {
      if (game.screen === 'play') simulate(STEP);
      accumulator -= STEP;
    }
    game.time += dt;
    drawFrame(game.time);
    drawScreenOverlay();
    audio.engine(game.plane.throttle, game.plane.speed, game.screen === 'play');
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

function handleControl(control) {
  if (control.mute) audio.setMuted(!audio.isMuted());
  if (control.confirm) {
    audio.unlock();
    if (game.screen === 'title') {
      game.campaignScore = 0;
      game.missionIndex = 0;
      game.screen = 'briefing';
    } else if (game.screen === 'briefing') {
      startSortie(game.missionIndex);
    } else if (game.screen === 'end') {
      advanceAfterEnd();
    }
  }
  if (control.pause && game.screen === 'play') game.screen = 'pause';
  else if (control.pause && game.screen === 'pause') game.screen = 'play';
  if (control.restart && (game.screen === 'play' || game.screen === 'end')) startSortie(game.missionIndex);
  game.pendingControl = control;
}

function startSortie(missionIndex) {
  game.missionIndex = missionIndex;
  resetPlane(game.plane);
  game.world = createWorld(missionIndex, seed);
  game.screen = 'play';
  status.textContent = `${MISSIONS[missionIndex].title}. ${MISSIONS[missionIndex].brief}`;
}

function advanceAfterEnd() {
  if (game.world.crashed) {
    game.screen = 'briefing';
    return;
  }
  if (game.missionIndex >= MISSIONS.length - 1) {
    game.campaignScore = 0;
    game.missionIndex = 0;
    game.screen = 'briefing';
    return;
  }
  game.missionIndex += 1;
  game.screen = 'briefing';
}

function simulate(dt) {
  const control = game.pendingControl || { pitch: 0, bank: 0, throttle: 0, throttleStep: 0 };
  stepPlane(game.plane, control, dt);
  const events = stepWorld(game.world, game.plane, dt);
  if (events & EVENT_RING) audio.ring();
  if (events & EVENT_GATE) audio.gate();
  if (events & EVENT_MISSED) audio.missed();
  if (game.plane.stalled) audio.stallBeep(game.world.time);
  if (events & EVENT_LANDED) {
    audio.touchdown();
    finishSortie();
  }
  if (events & EVENT_CRASH) {
    audio.crash();
    finishSortie();
  }
  if (game.world.finished && !events) finishSortie();
}

function finishSortie() {
  if (game.screen === 'end') return;
  game.tally = finaliseScore(game.world, game.plane);
  if (!game.world.crashed) {
    game.campaignScore += game.tally.total;
    if (game.world.landed) audio.fanfare();
    if (game.campaignScore > best) {
      best = game.campaignScore;
      try {
        localStorage.setItem(STORAGE_KEY, String(best));
      } catch {
        /* private mode: the best score simply does not persist */
      }
    }
  }
  game.screen = 'end';
  status.textContent = game.world.crashed
    ? 'Crashed. Press Enter to brief again.'
    : `Sortie complete. Score ${game.tally.total}. Press Enter to continue.`;
}

function drawFrame(time) {
  drawScene(ctx, game.plane, game.world, game.world.mission.palette, time);
  if (game.screen === 'play' || game.screen === 'pause' || game.screen === 'end') {
    drawHud(ctx, game.plane, game.world, audio.isMuted());
  }
}

function drawScreenOverlay() {
  if (game.screen === 'title') drawTitleScreen(ctx, best);
  else if (game.screen === 'briefing') drawBriefing(ctx, game.missionIndex);
  else if (game.screen === 'pause') drawPause(ctx);
  else if (game.screen === 'end') {
    drawSortieEnd(ctx, game.world, game.plane, game.tally, game.campaignScore, game.missionIndex >= MISSIONS.length - 1 && !game.world.crashed);
  }
}

void input;
