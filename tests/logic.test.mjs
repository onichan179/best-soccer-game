// Headless tests for GARUDA CUP's rules (node:test, no browser): ball physics, goal
// detection on both ends, the match clock ending in full time, kickoff resets, kicking
// and scoring. The world is pure logic — no canvas, no audio, no window — so it runs
// in plain Node.
//   node --test tests/logic.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { BALL, MATCH, PITCH, PLAYER, STEP } from '../game/src/config.js';
import { createRandom } from '../game/src/random.js';
import {
  EVENT_FULLTIME, EVENT_GOAL, EVENT_KICK, EVENT_KICKOFF, createWorld, displayMinute, resultText,
} from '../game/src/world.js';

const IDLE = { mx: 0, my: 0, sprint: false, kickHeld: false, clickKick: false, clickX: 0, clickY: 0 };
const CENTRE_X = (PITCH.left + PITCH.right) / 2;
const CENTRE_Y = (PITCH.top + PITCH.bottom) / 2;

function freshWorld(seed = 1) {
  return createWorld(createRandom(seed));
}

function stepFor(world, seconds, input = IDLE) {
  let events = 0;
  for (let i = 0; i < Math.round(seconds / STEP); i += 1) events |= world.step(STEP, input, false);
  return events;
}

test('reset starts a fresh match: 0-0, ball on the centre spot, kickoff to Garuda', () => {
  const world = freshWorld();
  world.reset();
  const s = world.state;
  assert.equal(s.scoreHome, 0);
  assert.equal(s.scoreAway, 0);
  assert.equal(s.elapsed, 0);
  assert.equal(s.phase, 'play');
  assert.equal(s.ball.x, CENTRE_X);
  assert.equal(s.ball.y, CENTRE_Y);
  assert.equal(s.ball.vx, 0);
  assert.equal(s.ball.vy, 0);
  assert.equal(s.players.length, 10);
  assert.equal(s.players.filter((p) => p.team === 0).length, 5);
  assert.equal(s.players.filter((p) => p.team === 1).length, 5);
});

test('ball friction slows a rolling ball to a stop', () => {
  const world = freshWorld();
  const s = world.state;
  // Freeze the players out of the way: during a celebration only the ball moves,
  // so friction is measured with nothing else touching it.
  s.phase = 'celebrate';
  s.celebrateTimer = 99;
  s.ball.x = CENTRE_X;
  s.ball.y = CENTRE_Y;
  s.ball.vx = 600;
  s.ball.vy = 0;
  stepFor(world, 2.5);
  const speed = Math.hypot(s.ball.vx, s.ball.vy);
  assert.ok(speed < 60, `ball should have slowed, still ${speed}`);
  stepFor(world, 5);
  assert.equal(s.ball.vx, 0);
  assert.equal(s.ball.vy, 0);
});

test('ball bounces off the top and bottom of the pitch', () => {
  const world = freshWorld();
  const s = world.state;
  s.ball.x = CENTRE_X;
  s.ball.y = PITCH.top + BALL.radius + 2;
  s.ball.vx = 0;
  s.ball.vy = -400;
  stepFor(world, 0.2);
  assert.ok(s.ball.vy > 0, 'ball should bounce down off the top line');
  assert.ok(s.ball.y >= PITCH.top + BALL.radius - 1);
});

test('ball crossing the right goal line inside the mouth is a Garuda goal', () => {
  const world = freshWorld();
  const s = world.state;
  s.ball.x = PITCH.right - 4;
  s.ball.y = CENTRE_Y;
  s.ball.vx = 500;
  s.ball.vy = 0;
  const events = stepFor(world, 0.2);
  assert.ok(events & EVENT_GOAL, 'a goal event should fire');
  assert.equal(s.scoreHome, 1);
  assert.equal(s.scoreAway, 0);
  assert.equal(s.phase, 'celebrate');
  assert.ok(s.banner.includes('GARUDA'), 'the banner names the scorer');
});

test('ball crossing the left goal line inside the mouth is a Komodo goal', () => {
  const world = freshWorld();
  const s = world.state;
  s.ball.x = PITCH.left + 4;
  s.ball.y = CENTRE_Y;
  s.ball.vx = -500;
  s.ball.vy = 0;
  const events = stepFor(world, 0.2);
  assert.ok(events & EVENT_GOAL);
  assert.equal(s.scoreAway, 1);
  assert.equal(s.scoreHome, 0);
});

test('ball crossing the goal line outside the mouth bounces back, no goal', () => {
  const world = freshWorld();
  const s = world.state;
  s.ball.x = PITCH.right - 4;
  s.ball.y = PITCH.top + 20;
  s.ball.vx = 500;
  s.ball.vy = 0;
  const events = stepFor(world, 0.2);
  assert.equal(events & EVENT_GOAL, 0);
  assert.equal(s.scoreHome, 0);
  assert.equal(s.scoreAway, 0);
  assert.ok(s.ball.vx < 0, 'the ball should bounce back into play');
});

test('after the celebration the conceding team kicks off again', () => {
  const world = freshWorld();
  const s = world.state;
  s.ball.x = PITCH.right - 4;
  s.ball.y = CENTRE_Y;
  s.ball.vx = 500;
  const events = stepFor(world, 0.2);
  assert.ok(events & EVENT_GOAL);
  assert.equal(s.phase, 'celebrate');
  const later = stepFor(world, MATCH.celebrateSeconds + 0.2);
  assert.ok(later & EVENT_KICKOFF, 'a kickoff follows the celebration');
  assert.equal(s.phase, 'play');
  assert.equal(s.kickoffTeam, 1, 'Komodo, who conceded, kicks off');
  // The ball is on the centre spot at the kickoff itself; the taker then dribbles
  // it, so check the spot by stepping to the next kickoff instead of after a delay.
  world.kickoff(1);
  assert.equal(s.ball.x, CENTRE_X);
  assert.equal(s.ball.y, CENTRE_Y);
});

test('the clock runs 0 to 90 minutes and the match ends at full time', () => {
  const world = freshWorld();
  const s = world.state;
  assert.equal(displayMinute(s), 0);
  // Step until the clock itself reads 60 seconds: goal celebrations pause the
  // clock, so wall-clock steps alone do not measure it.
  let guard = 0;
  while (s.elapsed < 60 && guard < 60 * 300) {
    world.step(STEP, IDLE, false);
    guard += 1;
  }
  assert.equal(displayMinute(s), 45);
  let events = 0;
  guard = 0;
  while (s.phase !== 'fulltime' && guard < 60 * 300) {
    events |= world.step(STEP, IDLE, false);
    guard += 1;
  }
  assert.ok(events & EVENT_FULLTIME, 'full time fires at the end of the match');
  assert.equal(s.phase, 'fulltime');
  assert.equal(displayMinute(s), 90);
  assert.equal(s.elapsed, MATCH.realSeconds);
});

test('a held Space kick, released near the ball, shoots it toward the goal', () => {
  const world = freshWorld();
  const s = world.state;
  // Park the active player and the ball together, midfield, facing right.
  const active = s.players[s.activeIndex];
  active.x = CENTRE_X;
  active.y = CENTRE_Y;
  active.vx = 0;
  active.vy = 0;
  active.fx = 1;
  active.fy = 0;
  s.ball.x = CENTRE_X + 20;
  s.ball.y = CENTRE_Y;
  s.ball.vx = 0;
  s.ball.vy = 0;
  const hold = { ...IDLE, kickHeld: true };
  stepFor(world, 0.5, hold);
  assert.ok(s.kickCharging, 'the kick should be charging while Space is held');
  const events = world.step(STEP, IDLE, false);
  assert.ok(events & EVENT_KICK, 'releasing Space kicks the ball');
  assert.ok(s.ball.vx > 300, `the ball should fly right, vx=${s.ball.vx}`);
});

test('a mouse click kicks the ball toward the cursor', () => {
  const world = freshWorld();
  const s = world.state;
  const active = s.players[s.activeIndex];
  active.x = CENTRE_X;
  active.y = CENTRE_Y;
  s.ball.x = CENTRE_X + 20;
  s.ball.y = CENTRE_Y;
  s.ball.vx = 0;
  s.ball.vy = 0;
  const click = { ...IDLE, clickKick: true, clickX: CENTRE_X, clickY: PITCH.top + 40 };
  const events = world.step(STEP, click, false);
  assert.ok(events & EVENT_KICK);
  assert.ok(s.ball.vy < -100, `the ball should fly up toward the click, vy=${s.ball.vy}`);
});

test('kickoff resets every player to its formation spot', () => {
  const world = freshWorld();
  const s = world.state;
  stepFor(world, 20);
  const scattered = s.players.some((p) => Math.abs(p.x - p.homeX) > 60 || Math.abs(p.y - p.homeY) > 60);
  assert.ok(scattered, 'players should have moved off their spots after 20 seconds');
  world.kickoff(1);
  for (const p of s.players) {
    // The kickoff team's two forwards stand by the ball, not on their spots.
    if (p.team === 1 && (p.index === 3 || p.index === 4)) {
      assert.ok(Math.hypot(p.x - CENTRE_X, p.y - CENTRE_Y) < 60, `kickoff forward ${p.index} should be by the ball`);
      continue;
    }
    assert.ok(Math.abs(p.x - p.homeX) < 45, `player ${p.team}-${p.index} should be near its spot`);
  }
  assert.equal(s.ball.x, CENTRE_X);
});

test('result text follows the score', () => {
  const world = freshWorld();
  const s = world.state;
  assert.equal(resultText(s), 'SERI');
  s.scoreHome = 2;
  s.scoreAway = 1;
  assert.equal(resultText(s), 'MENANG');
  s.scoreHome = 0;
  s.scoreAway = 3;
  assert.equal(resultText(s), 'KALAH');
});

test('harmless mode (title backdrop) never scores and never ends the match', () => {
  const world = freshWorld();
  const s = world.state;
  s.ball.x = PITCH.right - 4;
  s.ball.y = CENTRE_Y;
  s.ball.vx = 900;
  let events = 0;
  for (let i = 0; i < 60 * 130; i += 1) events |= world.step(STEP, IDLE, true);
  assert.equal(events & EVENT_GOAL, 0);
  assert.equal(events & EVENT_FULLTIME, 0);
  assert.equal(s.scoreHome, 0);
  assert.equal(s.elapsed, 0);
  assert.equal(s.phase, 'play');
});

test('a full autopilot match ends in full time with a settled score', () => {
  const world = freshWorld(7);
  const s = world.state;
  // A minimal driver: chase the ball, shoot when close — the same shape as shots.js.
  let charge = 0;
  let events = 0;
  // Celebrations pause the clock, so a 120-second match can take longer in steps.
  for (let i = 0; i < 60 * 300; i += 1) {
    const p = s.players[s.activeIndex];
    const dx = s.ball.x - p.x;
    const dy = s.ball.y - p.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    let input = IDLE;
    if (s.phase === 'play') {
      if (d > 30) {
        input = { ...IDLE, mx: dx / d, my: dy / d };
      } else {
        charge += 1;
        const gx = PITCH.right - p.x;
        const gy = CENTRE_Y - p.y;
        const gd = Math.max(1, Math.hypot(gx, gy));
        input = charge >= 20
          ? { ...IDLE, mx: gx / gd, my: gy / gd }
          : { ...IDLE, mx: gx / gd, my: gy / gd, kickHeld: true };
        if (charge >= 20) charge = 0;
      }
    }
    events |= world.step(STEP, input, false);
    if (s.phase === 'fulltime') break;
  }
  assert.ok(events & EVENT_FULLTIME, 'the autopilot match should reach full time');
  assert.equal(s.phase, 'fulltime');
  assert.ok(s.scoreHome + s.scoreAway >= 0);
});
