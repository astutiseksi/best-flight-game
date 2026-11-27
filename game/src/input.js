// Keyboard, mouse and touch input, gathered into one plain control object
// the flight model reads each step. Nothing here knows the game rules.
//
// Keyboard: Arrow keys or the stick (mouse drag / touch drag) pitch and bank,
// W/S or PageUp/PageDown work the throttle, Enter confirms, P pauses, M mutes.
// Mouse: drag on the canvas to move the stick, wheel to move the throttle.

export function createInput(canvas) {
  const keys = new Set();
  const stick = { x: 0, y: 0, active: false };
  let throttleDelta = 0;
  const pressed = new Set();

  const onKeyDown = (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (!keys.has(event.code)) pressed.add(event.code);
    keys.add(event.code);
  };
  const onKeyUp = (event) => keys.delete(event.code);
  const onBlur = () => keys.clear();

  let dragId = null;
  let dragStart = null;
  const onPointerDown = (event) => {
    dragId = event.pointerId;
    dragStart = { x: event.clientX, y: event.clientY };
    stick.active = true;
    canvas.setPointerCapture?.(event.pointerId);
  };
  const onPointerMove = (event) => {
    if (dragId !== event.pointerId || !dragStart) return;
    stick.x = clamp((event.clientX - dragStart.x) / 110, -1, 1);
    stick.y = clamp((event.clientY - dragStart.y) / 110, -1, 1);
  };
  const onPointerUp = (event) => {
    if (dragId !== event.pointerId) return;
    dragId = null;
    dragStart = null;
    stick.active = false;
    stick.x = 0;
    stick.y = 0;
  };
  const onWheel = (event) => {
    event.preventDefault();
    throttleDelta += event.deltaY < 0 ? 0.07 : -0.07;
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });

  function clamp(value, low, high) {
    return Math.min(high, Math.max(low, value));
  }

  return {
    /** Snapshot of the controls for one simulation step. */
    read() {
      const pitch = (keys.has('ArrowUp') || keys.has('KeyI') ? 1 : 0) - (keys.has('ArrowDown') || keys.has('KeyK') ? 1 : 0);
      const bank = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
      let throttle = 0;
      if (keys.has('KeyW') || keys.has('PageUp')) throttle += 1;
      if (keys.has('KeyS') || keys.has('PageDown')) throttle -= 1;
      if (throttleDelta !== 0) {
        throttle += Math.sign(throttleDelta);
      }
      const out = {
        pitch: clamp(pitch + (stick.active ? -stick.y : 0), -1, 1),
        bank: clamp(bank + (stick.active ? stick.x : 0), -1, 1),
        throttle,
        throttleStep: throttleDelta,
        confirm: pressed.has('Enter') || pressed.has('Space'),
        pause: pressed.has('KeyP') || pressed.has('Escape'),
        mute: pressed.has('KeyM'),
        restart: pressed.has('KeyR'),
      };
      throttleDelta = 0;
      pressed.clear();
      return out;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
    },
  };
}
