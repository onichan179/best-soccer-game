// Keyboard and pointer input. Held keys give a steering vector, Space charges a kick,
// Shift sprints, and a mouse click kicks the ball toward the cursor; one-shot presses
// (start, restart, pause) are queued as bit flags and taken once by the loop, so a press
// between two frames is never lost or counted twice.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Enter']);
const KICK = new Set(['Space']);
const SPRINT = new Set(['ShiftLeft', 'ShiftRight']);
const RESTART = new Set(['KeyR']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(target, toField) {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let kickHeld = false;
  let sprint = false;
  let aimX = 640;
  let aimY = 360;
  let clickKick = false;
  let clickX = 0;
  let clickY = 0;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (KICK.has(event.code)) {
      kickHeld = true;
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (SPRINT.has(event.code)) sprint = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (RESTART.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= 8;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (KICK.has(event.code)) kickHeld = false;
    else if (SPRINT.has(event.code)) sprint = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    up = false; down = false; left = false; right = false; kickHeld = false; sprint = false;
  });
  target.addEventListener('pointermove', (event) => {
    const p = toField(event.clientX, event.clientY);
    aimX = p.x;
    aimY = p.y;
  });
  target.addEventListener('pointerdown', (event) => {
    const p = toField(event.clientX, event.clientY);
    aimX = p.x;
    aimY = p.y;
    clickX = p.x;
    clickY = p.y;
    clickKick = true;
    actions |= ACTION_CONFIRM;
    event.preventDefault();
  });
  target.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    /** The steering vector the world steps with, each axis -1, 0 or 1. */
    movement() {
      return { mx: (right ? 1 : 0) - (left ? 1 : 0), my: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    /** Kick state: Space held to charge, and a click's one-shot kick toward the cursor. */
    kick() {
      const held = kickHeld;
      const click = clickKick;
      clickKick = false;
      return { kickHeld: held, clickKick: click, clickX, clickY };
    },
    sprint() {
      return sprint;
    },
    /** The one-shot presses since the last call, as ACTION_* flags (8 = mute). */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
