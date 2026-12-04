// Keyboard and mouse, turned into game actions. The world never sees raw
// events: input collects them, and the main loop asks what happened since
// the last frame. Mouse coordinates are converted to the 1280x720 logical
// field, so clicks land where the player aimed at any window size.

import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_RESTART = 8;
export const ACTION_SCAN = 16;
export const ACTION_MINE = 32;
export const ACTION_TRADE = 64;

const KEY_ACTIONS = {
  Space: ACTION_CONFIRM,
  Enter: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyM: ACTION_MUTE,
  KeyR: ACTION_RESTART,
  KeyS: ACTION_SCAN,
  KeyE: ACTION_MINE,
  KeyT: ACTION_TRADE,
};

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let click = null;
  let digit = null;
  let mouse = { x: 0, y: 0 };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    keys.add(event.code);
    const action = KEY_ACTIONS[event.code];
    if (action) {
      actions |= action;
      event.preventDefault();
    }
    if (event.code.startsWith('Digit')) {
      const n = Number(event.code.slice(5));
      if (n >= 1 && n <= 7) digit = n;
    }
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function onMouseDown(event) {
    click = toLogical(event);
  }

  function onMouseMove(event) {
    mouse = toLogical(event);
  }

  function onBlur() {
    keys.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('mousemove', onMouseMove);

  /** Thrust from the arrow keys only (S is the scan key): a unit-ish vector. */
  function thrust() {
    let x = 0;
    let y = 0;
    if (keys.has('ArrowLeft')) x -= 1;
    if (keys.has('ArrowRight')) x += 1;
    if (keys.has('ArrowUp')) y -= 1;
    if (keys.has('ArrowDown')) y += 1;
    return { x, y };
  }

  /** Actions queued since the last call (cleared by reading). */
  function takeActions() {
    const out = actions;
    actions = 0;
    return out;
  }

  /** The last click since the last call, in logical coordinates (or null). */
  function takeClick() {
    const out = click;
    click = null;
    return out;
  }

  /** A trade-row digit (1-7) pressed since the last call, or null. */
  function takeDigit() {
    const out = digit;
    digit = null;
    return out;
  }

  function mousePosition() {
    return mouse;
  }

  return { thrust, takeActions, takeClick, takeDigit, mousePosition };
}
