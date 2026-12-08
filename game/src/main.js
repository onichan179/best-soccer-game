// GARUDA CUP — boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the renderer paints
// what is there. The game moves between four screens: title, play, paused and full time.
//
// ?seed=N fixes the random pattern. ?shot=start|play|goal|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot.
import { BEST_KEY, FIELD, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_FULLTIME, EVENT_GOAL, EVENT_KICK, EVENT_KICKOFF, EVENT_SAVE, createWorld,
} from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import {
  ensureAudio, playCheer, playFullTime, playKick, playSave, playWhistle, toggleMute,
} from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas, createRandom(seed ^ 0x9e3779b9));

// Debug handle for screenshot tooling: the live world, so a shot script can read the
// score, phase and clock of the frame it just took.
window.__soccer = world;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, world.state.elapsed);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  // The renderer's field transform, so the mouse aims where the ball is.
  let toField = (clientX, clientY) => ({ x: clientX, y: clientY });
  const input = createInput(canvas, (clientX, clientY) => toField(clientX, clientY));
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function updateToField() {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const ox = (rect.width - FIELD.width * scale) / 2;
    const oy = (rect.height - FIELD.height * scale) / 2;
    toField = (clientX, clientY) => ({
      x: (clientX - rect.left - ox) / scale,
      y: (clientY - rect.top - oy) / scale,
    });
  }
  updateToField();
  window.addEventListener('resize', updateToField);

  // Screen readers (and anyone watching the page's text) hear the screen changes and each goal.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    ensureAudio();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    playWhistle(2);
    announce('Kickoff! Garuda Merah melawan Komodo Biru. 2 menit, jam berjalan sampai 90 menit.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    playFullTime();
    if (world.state.scoreHome > best) {
      best = world.state.scoreHome;
      saveBest(best);
    }
    const s = world.state;
    announce(`Full-time. Garuda Merah ${s.scoreHome}, Komodo Biru ${s.scoreAway}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & 8) {
      const muted = toggleMute();
      announce(muted ? 'Suara mati.' : 'Suara hidup.');
    }
    if (actions & (ACTION_CONFIRM | ACTION_RESTART) && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Lanjut.');
    } else if (actions & ACTION_RESTART && screen === SCREEN_PLAY) {
      startGame();
    }
  }

  function react(events) {
    if (events & EVENT_KICK) playKick(600);
    if (events & EVENT_SAVE) playSave();
    if (events & EVENT_GOAL) {
      playCheer();
      const s = world.state;
      announce(`Gol! Garuda Merah ${s.scoreHome}, Komodo Biru ${s.scoreAway}.`);
    }
    if (events & EVENT_KICKOFF) playWhistle(1);
    if (events & EVENT_FULLTIME) endGame();
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { mx: 0, my: 0, sprint: false, kickHeld: false, clickKick: false, clickX: 0, clickY: 0 }, true);
      return;
    }
    const move = input.movement();
    const kick = input.kick();
    const events = world.step(STEP, {
      mx: move.mx, my: move.my, sprint: input.sprint(),
      kickHeld: kick.kickHeld, clickKick: kick.clickKick, clickX: kick.clickX, clickY: kick.clickY,
    }, false);
    react(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, world.state.elapsed);
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    }
  });

  announce('Garuda Cup. Tekan Enter untuk kickoff.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
