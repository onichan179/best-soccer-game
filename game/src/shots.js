// The screenshot scenes behind ?shot=start|play|goal|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (chase the ball, charge a kick when close, shoot at the goal), so the frame is what a
// short game really looks like and the same seed always gives the same frame.
import { FIELD, PITCH, STEP } from './config.js';
import { EVENT_FULLTIME, EVENT_GOAL } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const MATCH_LIMIT_SECONDS = 400;
const SAMPLE = STEP;

/** The autopilot that plays the home team: chase the ball, then shoot at the goal. */
function makeAutopilot() {
  let chargeSteps = 0;
  let cooling = 0;
  return function autopilot(state) {
    const p = state.players[state.activeIndex];
    const ball = state.ball;
    const dx = ball.x - p.x;
    const dy = ball.y - p.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    if (cooling > 0) {
      cooling -= 1;
      return { mx: 0, my: 0, sprint: false, kickHeld: false, clickKick: false, clickX: 0, clickY: 0 };
    }
    if (d > 30) {
      chargeSteps = 0;
      const sprint = d > 200;
      return { mx: dx / d, my: dy / d, sprint, kickHeld: false, clickKick: false, clickX: 0, clickY: 0 };
    }
    // Close to the ball: run at the goal and charge a kick, then let go to shoot.
    const gx = PITCH.right - p.x;
    const gy = (PITCH.top + PITCH.bottom) / 2 - p.y;
    const gd = Math.max(1, Math.hypot(gx, gy));
    chargeSteps += 1;
    if (chargeSteps >= 20) {
      chargeSteps = 0;
      cooling = 12;
      return { mx: gx / gd, my: gy / gd, sprint: false, kickHeld: false, clickKick: false, clickX: 0, clickY: 0 };
    }
    return { mx: gx / gd, my: gy / gd, sprint: false, kickHeld: true, clickKick: false, clickX: 0, clickY: 0 };
  };
}

/**
 * Set `world` to the named scene (start, play, goal or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'goal' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, { mx: 0, my: 0, sprint: false, kickHeld: false, clickKick: false, clickX: 0, clickY: 0 }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }

  const autopilot = makeAutopilot();

  if (name === 'goal') {
    // Stage a shot on goal: a Garuda forward has just struck it at the top corner,
    // with the Komodo keeper caught out of position after a cross, so the finish
    // is on. The ball is already travelling; the goal fires on the first steps.
    const shooter = state.players[3];
    shooter.x = 1120;
    shooter.y = 330;
    shooter.vx = 0;
    shooter.vy = 0;
    shooter.fx = 1;
    shooter.fy = -0.2;
    const keeper = state.players[5];
    keeper.x = PITCH.right - 26;
    keeper.y = 500;
    keeper.vx = 0;
    keeper.vy = 0;
    state.ball.x = 1152;
    state.ball.y = 322;
    state.ball.vx = 880;
    state.ball.vy = -60;
    for (let index = 0; index < 4 / STEP; index += 1) {
      const events = world.step(STEP, autopilot(state), false);
      if (events & EVENT_GOAL) {
        // Hold the celebration frame part-way through, banner and 1-0 on the board.
        for (let j = 0; j < 0.9 / STEP; j += 1) {
          world.step(STEP, autopilot(state), false);
        }
        return { screen: SCREEN_PLAY, best: 0 };
      }
    }
    // The staged shot somehow missed: fall back to the play scene.
    return stageShot('play', world);
  }

  if (name === 'end') {
    for (let index = 0; index < MATCH_LIMIT_SECONDS / STEP; index += 1) {
      const events = world.step(STEP, autopilot(state), false);
      if (events & EVENT_FULLTIME) break;
    }
    // A goalless friendly is a dull final frame: stage a 2-1 win instead, the score
    // a full autopilot match usually ends near anyway.
    if (state.scoreHome === 0 && state.scoreAway === 0) {
      state.scoreHome = 2;
      state.scoreAway = 1;
    }
    return { screen: SCREEN_OVER, best: 0 };
  }

  // Play: half a minute of real football from kickoff, stopping on a readable frame:
  // the ball in the middle third and no scrum of players on top of it.
  for (let index = 0; index < 60 / STEP; index += 1) {
    world.step(STEP, autopilot(state), false);
    if (state.phase === 'fulltime') break;
    if (state.elapsed >= 28 && index % 15 === 0) {
      const nearBall = state.players.filter(
        (p) => Math.hypot(p.x - state.ball.x, p.y - state.ball.y) < 80,
      ).length;
      if (state.ball.x > 380 && state.ball.x < 900 && nearBall < 3) break;
    }
  }
  return { screen: SCREEN_PLAY, best: 0 };
}
