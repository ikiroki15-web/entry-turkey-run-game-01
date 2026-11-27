// Keyboard, mouse and touch input. Keys are held in a set; actions (confirm,
// jump, pause, restart, mute) are queued once per press and taken by the loop,
// so a tap is never lost between frames.

export const ACTION_CONFIRM = 1;
export const ACTION_JUMP = 2;
export const ACTION_PAUSE = 4;
export const ACTION_RESTART = 8;
export const ACTION_MUTE = 16;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const DUCK_KEYS = new Set(['ArrowDown', 'KeyS']);
const SPRINT_KEYS = new Set(['ArrowRight', 'KeyD', 'ShiftLeft', 'ShiftRight']);
const SLOW_KEYS = new Set(['ArrowLeft', 'KeyA']);

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let pointerDown = false;

  function press(action) {
    queued |= action;
  }

  function onKeyDown(event) {
    if (event.repeat) {
      if (JUMP_KEYS.has(event.code)) event.preventDefault();
      return;
    }
    held.add(event.code);
    if (JUMP_KEYS.has(event.code)) {
      press(ACTION_JUMP);
      press(ACTION_CONFIRM);
      event.preventDefault();
    } else if (event.code === 'Enter') {
      press(ACTION_CONFIRM);
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      press(ACTION_PAUSE);
    } else if (event.code === 'KeyR') {
      press(ACTION_RESTART);
    } else if (event.code === 'KeyM') {
      press(ACTION_MUTE);
    }
    if (DUCK_KEYS.has(event.code) || SPRINT_KEYS.has(event.code) || SLOW_KEYS.has(event.code)) {
      event.preventDefault();
    }
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onPointerDown(event) {
    pointerDown = true;
    press(ACTION_JUMP);
    press(ACTION_CONFIRM);
    event.preventDefault();
  }

  function onPointerUp() {
    pointerDown = false;
  }

  function onBlur() {
    held.clear();
    pointerDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  function anyHeld(keys) {
    for (const code of keys) if (held.has(code)) return true;
    return false;
  }

  return {
    /** Actions pressed since the last call; clears the queue. */
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    ducking() {
      return anyHeld(DUCK_KEYS);
    },
    sprinting() {
      return anyHeld(SPRINT_KEYS);
    },
    slowing() {
      return anyHeld(SLOW_KEYS);
    },
    jumpHeld() {
      return anyHeld(JUMP_KEYS) || pointerDown;
    },
  };
}
