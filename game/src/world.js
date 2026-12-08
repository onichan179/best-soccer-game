// GARUDA CUP rules and state, with no drawing and no browser in it: two 5-a-side teams
// (a keeper, two defenders, two forwards each), the ball, goals, a 2-minute match shown
// as a 90-minute football clock, kickoffs, celebrations and full time. step() advances one
// fixed step and returns what happened as bit flags, so the caller can react (sounds,
// announcements) without the world knowing about screens or sound. Nothing here allocates
// after createWorld returns.
import {
  BALL, FIELD, FORMATION, GOAL, MATCH, PITCH, PLAYER, TEAM_AWAY, TEAM_HOME,
} from './config.js';

export const EVENT_GOAL = 1;
export const EVENT_FULLTIME = 2;
export const EVENT_KICK = 4;
export const EVENT_KICKOFF = 8;
export const EVENT_SAVE = 16;

const CENTRE_X = (PITCH.left + PITCH.right) / 2;
const CENTRE_Y = (PITCH.top + PITCH.bottom) / 2;
const PITCH_W = PITCH.right - PITCH.left;
const PITCH_H = PITCH.bottom - PITCH.top;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function displayMinute(state) {
  return Math.min(MATCH.shownMinutes, Math.floor((state.elapsed / MATCH.realSeconds) * MATCH.shownMinutes));
}

export function resultText(state) {
  if (state.scoreHome > state.scoreAway) return 'MENANG';
  if (state.scoreHome < state.scoreAway) return 'KALAH';
  return 'SERI';
}

export function createWorld(random) {
  const players = [];
  for (let team = 0; team < 2; team += 1) {
    for (let i = 0; i < 5; i += 1) {
      players.push({
        team, index: i, role: FORMATION[i].role, number: i + 1,
        x: 0, y: 0, vx: 0, vy: 0, fx: team === 0 ? 1 : -1, fy: 0,
        homeX: 0, homeY: 0, hasBall: false,
      });
    }
  }
  const ball = { x: CENTRE_X, y: CENTRE_Y, vx: 0, vy: 0 };
  const state = {
    players, ball,
    scoreHome: 0, scoreAway: 0,
    elapsed: 0, phase: 'play', celebrateTimer: 0, celebrateScorer: 0,
    kickoffTeam: 0, activeIndex: 3,
    kickCharge: 0, kickCharging: false,
    goalsHome: 0, goalsAway: 0, saves: 0, kicks: 0,
    banner: '', bannerTimer: 0,
  };

  function anchorX(team, frac) {
    return team === 0 ? PITCH.left + frac * PITCH_W : PITCH.right - frac * PITCH_W;
  }
  function anchorY(frac) {
    return PITCH.top + frac * PITCH_H;
  }

  /** Put both teams on their formation spots and the ball on the centre spot. */
  function kickoff(team) {
    state.kickoffTeam = team;
    for (const p of players) {
      const f = FORMATION[p.index];
      p.homeX = anchorX(p.team, f.x);
      p.homeY = anchorY(f.y);
      p.x = p.homeX;
      p.y = p.homeY;
      p.vx = 0; p.vy = 0;
      p.fx = p.team === 0 ? 1 : -1; p.fy = 0;
      p.hasBall = false;
    }
    // The kickoff team's forwards stand by the ball; one of them takes it.
    const taker = players[team * 5 + 3];
    taker.x = CENTRE_X + (team === 0 ? -22 : 22);
    taker.y = CENTRE_Y - 6;
    const partner = players[team * 5 + 4];
    partner.x = CENTRE_X + (team === 0 ? -40 : 40);
    partner.y = CENTRE_Y + 34;
    ball.x = CENTRE_X;
    ball.y = CENTRE_Y;
    ball.vx = 0; ball.vy = 0;
    state.phase = 'play';
    state.celebrateTimer = 0;
    state.banner = '';
    state.bannerTimer = 0;
    state.kickCharge = 0;
    state.kickCharging = false;
    state.activeIndex = 3;
    return EVENT_KICKOFF;
  }

  function reset() {
    state.scoreHome = 0;
    state.scoreAway = 0;
    state.elapsed = 0;
    state.goalsHome = 0;
    state.goalsAway = 0;
    state.saves = 0;
    state.kicks = 0;
    kickoff(0);
  }

  function ownGoalX(team) {
    return team === 0 ? PITCH.left : PITCH.right;
  }
  function attackGoalX(team) {
    return team === 0 ? PITCH.right : PITCH.left;
  }
  function goalCentreY() {
    return CENTRE_Y;
  }

  function nearestToBall(team, skipKeeper) {
    let best = null;
    let bestD = Infinity;
    for (const p of players) {
      if (p.team !== team) continue;
      if (skipKeeper && p.role === 'GK') continue;
      const d = dist2(p.x, p.y, ball.x, ball.y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  function movePlayer(p, tx, ty, dt, speed) {
    const dx = tx - p.x;
    const dy = ty - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 4) {
      p.vx *= Math.max(0, 1 - 8 * dt);
      p.vy *= Math.max(0, 1 - 8 * dt);
    } else {
      const want = Math.min(speed, (d / Math.max(dt, 0.001)) * 0.35);
      const k = Math.min(1, (PLAYER.accel * dt) / Math.max(1, want));
      p.vx += ((dx / d) * want - p.vx) * k;
      p.vy += ((dy / d) * want - p.vy) * k;
    }
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > speed) {
      p.vx = (p.vx / sp) * speed;
      p.vy = (p.vy / sp) * speed;
    }
    p.x = clamp(p.x + p.vx * dt, PITCH.left + PLAYER.radius, PITCH.right - PLAYER.radius);
    p.y = clamp(p.y + p.vy * dt, PITCH.top + PLAYER.radius, PITCH.bottom - PLAYER.radius);
    if (sp > 20) {
      p.fx = p.vx / sp;
      p.fy = p.vy / sp;
    }
  }

  function kickBall(fromX, fromY, dirX, dirY, power) {
    const d = Math.max(0.001, Math.hypot(dirX, dirY));
    ball.vx = (dirX / d) * power;
    ball.vy = (dirY / d) * power;
    state.kicks += 1;
    return EVENT_KICK;
  }

  /** AI for one outfield player or keeper. `controlled` is the human's active player. */
  function aiPlayer(p, dt, controlled) {
    if (p === controlled) return;
    const gx = attackGoalX(p.team);
    const gy = goalCentreY();
    const dBall = Math.hypot(ball.x - p.x, ball.y - p.y);
    const closest = nearestToBall(p.team, false);
    const ballSpeed = Math.hypot(ball.vx, ball.vy);

    if (p.role === 'GK') {
      // Guard the line: track the ball's height, rush out only when it is close.
      const lineX = ownGoalX(p.team) + (p.team === 0 ? 26 : -26);
      const rush = dBall < 130 && ballSpeed > 120;
      const tx = rush ? ball.x : lineX;
      const ty = rush ? ball.y : clamp(ball.y, CENTRE_Y - GOAL.halfHeight - 30, CENTRE_Y + GOAL.halfHeight + 30);
      movePlayer(p, tx, ty, dt, rush ? PLAYER.speed * 1.25 : PLAYER.speed * 0.85);
      return;
    }

    if (p.hasBall) {
      // With the ball: dribble at the goal, shoot when in range, pass when crowded.
      const dGoal = Math.hypot(gx - p.x, gy - p.y);
      if (dGoal < 330) {
        const err = (random() - 0.5) * 46;
        return kickBall(p.x, p.y, gx - p.x, gy - p.y + err, 780 + random() * 120);
      }
      // A team-mate far ahead and open is worth a pass.
      let mate = null;
      for (const q of players) {
        if (q.team !== p.team || q === p || q.role === 'GK') continue;
        const ahead = p.team === 0 ? q.x > p.x + 60 : q.x < p.x - 60;
        if (ahead && (mate === null || (p.team === 0 ? q.x > mate.x : q.x < mate.x))) mate = q;
      }
      if (mate !== null && random() < 0.35) {
        return kickBall(p.x, p.y, mate.x - p.x, mate.y - p.y, 520);
      }
      movePlayer(p, gx, gy + (random() - 0.5) * 60, dt, PLAYER.speed * 0.92);
      return;
    }

    if (closest === p) {
      // Closest to the ball: chase it, cutting in front of its path.
      const lead = 0.18;
      movePlayer(p, ball.x + ball.vx * lead, ball.y + ball.vy * lead, dt, PLAYER.speed);
      return;
    }

    // Support: hold a shifted formation spot, leaning toward the ball.
    const shiftX = (ball.x - CENTRE_X) * 0.22;
    const shiftY = (ball.y - CENTRE_Y) * 0.28;
    const tx = clamp(p.homeX + shiftX, PITCH.left + 30, PITCH.right - 30);
    const ty = clamp(p.homeY + shiftY, PITCH.top + 30, PITCH.bottom - 30);
    movePlayer(p, tx, ty, dt, PLAYER.speed * 0.8);
  }

  /** The human's active player, from the held keys; Space charges a kick. */
  function humanPlayer(p, dt, input) {
    const sprint = input.sprint ? PLAYER.sprintSpeed : PLAYER.speed;
    const mx = input.mx || 0;
    const my = input.my || 0;
    if (mx !== 0 || my !== 0) {
      const d = Math.hypot(mx, my);
      p.vx += ((mx / d) * sprint - p.vx) * Math.min(1, 10 * dt);
      p.vy += ((my / d) * sprint - p.vy) * Math.min(1, 10 * dt);
    } else {
      p.vx *= Math.max(0, 1 - 9 * dt);
      p.vy *= Math.max(0, 1 - 9 * dt);
    }
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > sprint) {
      p.vx = (p.vx / sp) * sprint;
      p.vy = (p.vy / sp) * sprint;
    }
    p.x = clamp(p.x + p.vx * dt, PITCH.left + PLAYER.radius, PITCH.right - PLAYER.radius);
    p.y = clamp(p.y + p.vy * dt, PITCH.top + PLAYER.radius, PITCH.bottom - PLAYER.radius);
    if (sp > 20) {
      p.fx = p.vx / sp;
      p.fy = p.vy / sp;
    }

    const dBall = Math.hypot(ball.x - p.x, ball.y - p.y);
    let events = 0;
    if (input.kickHeld && dBall < PLAYER.kickRange + 14) {
      state.kickCharging = true;
      state.kickCharge = Math.min(PLAYER.chargeTime, state.kickCharge + dt);
    } else if (state.kickCharging && !input.kickHeld) {
      // Release: kick where the player is running, or at the goal if standing still.
      state.kickCharging = false;
      if (dBall < PLAYER.kickRange + 14 && state.kickCharge > 0.04) {
        const power = PLAYER.kickPowerMin
          + (PLAYER.kickPowerMax - PLAYER.kickPowerMin) * (state.kickCharge / PLAYER.chargeTime);
        let dirX = p.fx;
        let dirY = p.fy;
        if (Math.hypot(p.vx, p.vy) < 30) {
          dirX = attackGoalX(0) - p.x;
          dirY = goalCentreY() - p.y;
        }
        events |= kickBall(p.x, p.y, dirX, dirY, power);
      }
      state.kickCharge = 0;
    } else if (!input.kickHeld) {
      state.kickCharge = 0;
    }
    // A mouse click kicks the ball toward the cursor.
    if (input.clickKick && dBall < PLAYER.kickRange + 14) {
      const power = clamp(420 + Math.hypot(input.clickX - ball.x, input.clickY - ball.y) * 0.5, 480, 920);
      events |= kickBall(p.x, p.y, input.clickX - ball.x, input.clickY - ball.y, power);
    }
    return events;
  }

  function stepBall(dt) {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    const damp = Math.exp(-BALL.friction * dt);
    ball.vx *= damp;
    ball.vy *= damp;
    if (Math.hypot(ball.vx, ball.vy) < BALL.stopSpeed) {
      ball.vx = 0;
      ball.vy = 0;
    }
    // Top and bottom of the pitch always bounce.
    if (ball.y < PITCH.top + BALL.radius) {
      ball.y = PITCH.top + BALL.radius;
      ball.vy = Math.abs(ball.vy) * 0.55;
    } else if (ball.y > PITCH.bottom - BALL.radius) {
      ball.y = PITCH.bottom - BALL.radius;
      ball.vy = -Math.abs(ball.vy) * 0.55;
    }
  }

  /** Goal-line logic. Returns EVENT_GOAL when a goal goes in, 0 otherwise. */
  function stepGoalLines() {
    const inMouth = Math.abs(ball.y - CENTRE_Y) < GOAL.halfHeight;
    if (ball.x < PITCH.left - 2) {
      if (inMouth) return 'away';
      ball.x = PITCH.left - 2;
      ball.vx = Math.abs(ball.vx) * 0.55;
    } else if (ball.x > PITCH.right + 2) {
      if (inMouth) return 'home';
      ball.x = PITCH.right + 2;
      ball.vx = -Math.abs(ball.vx) * 0.55;
    }
    return null;
  }

  /** Players nudge the ball when they run into it; a keeper smothers a hard shot. */
  function stepPlayerBall(dt) {
    let events = 0;
    for (const p of players) {
      const dx = ball.x - p.x;
      const dy = ball.y - p.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER.radius + BALL.radius;
      if (d >= min || d === 0) continue;
      const nx = dx / d;
      const ny = dy / d;
      ball.x = p.x + nx * min;
      ball.y = p.y + ny * min;
      const ballSpeed = Math.hypot(ball.vx, ball.vy);
      const towardOwnGoal = p.team === 0 ? ball.vx < -80 : ball.vx > 80;
      const onTarget = Math.abs(ball.y - CENTRE_Y) < GOAL.halfHeight + 20;
      if (p.role === 'GK' && ballSpeed > 550 && towardOwnGoal && onTarget && d < min + 6) {
        // The keeper parries a shot: the ball pops out and away from goal.
        const outX = p.team === 0 ? 1 : -1;
        ball.vx = outX * (320 + random() * 160);
        ball.vy = (random() - 0.5) * 520;
        state.saves += 1;
        events |= EVENT_SAVE;
        continue;
      }
      // Dribble: the ball eases toward the player's run, so it stays at their feet.
      const blend = Math.min(1, 8 * dt);
      ball.vx += (p.vx * 1.4 - ball.vx) * blend;
      ball.vy += (p.vy * 1.4 - ball.vy) * blend;
      const sp = Math.hypot(ball.vx, ball.vy);
      if (sp > BALL.maxSpeed) {
        ball.vx = (ball.vx / sp) * BALL.maxSpeed;
        ball.vy = (ball.vy / sp) * BALL.maxSpeed;
      }
      p.hasBall = d < PLAYER.kickRange;
    }
    // hasBall is true only for the closest player to the ball on each team.
    for (let team = 0; team < 2; team += 1) {
      let best = null;
      let bestD = Infinity;
      for (const p of players) {
        if (p.team !== team) continue;
        const d = Math.hypot(ball.x - p.x, ball.y - p.y);
        if (d < bestD) { bestD = d; best = p; }
        p.hasBall = false;
      }
      if (best !== null && bestD < PLAYER.kickRange) best.hasBall = true;
    }
    return events;
  }

  function scoreGoal(team) {
    if (team === 'home') {
      state.scoreHome += 1;
      state.goalsHome += 1;
      state.banner = `GOOOL! ${TEAM_HOME.name.toUpperCase()}!`;
    } else {
      state.scoreAway += 1;
      state.goalsAway += 1;
      state.banner = `GOOOL! ${TEAM_AWAY.name.toUpperCase()}!`;
    }
    state.celebrateScorer = team === 'home' ? 0 : 1;
    state.phase = 'celebrate';
    state.celebrateTimer = MATCH.celebrateSeconds;
    state.bannerTimer = MATCH.celebrateSeconds;
    ball.vx = 0;
    ball.vy = 0;
    return EVENT_GOAL;
  }

  /**
   * One fixed step. `input` is { mx, my, sprint, kickHeld, clickKick, clickX, clickY }
   * in field coordinates. With `harmless` set (the title screen's backdrop) both teams
   * are AI-driven, the clock is frozen and no goal counts.
   */
  function step(dt, input, harmless) {
    let events = 0;
    if (state.bannerTimer > 0) state.bannerTimer = Math.max(0, state.bannerTimer - dt);

    if (state.phase === 'celebrate') {
      state.celebrateTimer -= dt;
      stepBall(dt);
      if (state.celebrateTimer <= 0) {
        if (state.elapsed >= MATCH.realSeconds) {
          state.phase = 'fulltime';
          events |= EVENT_FULLTIME;
        } else {
          events |= kickoff(state.celebrateScorer === 0 ? 1 : 0);
        }
      }
      return events;
    }
    if (state.phase === 'fulltime') return events;

    if (!harmless) {
      state.elapsed += dt;
      if (state.elapsed >= MATCH.realSeconds) {
        state.elapsed = MATCH.realSeconds;
        state.phase = 'fulltime';
        return events | EVENT_FULLTIME;
      }
    }

    // The human controls the outfield Garuda nearest the ball; it switches by itself.
    const active = harmless ? null : nearestToBall(0, true);
    if (active !== null) state.activeIndex = active.index;
    const controlled = active;

    for (const p of players) {
      if (p === controlled) {
        events |= humanPlayer(p, dt, input);
      } else {
        const r = aiPlayer(p, dt, controlled);
        if (typeof r === 'number') events |= r;
      }
    }

    stepBall(dt);
    events |= stepPlayerBall(dt);

    if (harmless) {
      // A title-screen ball never scores: bounce it off the goal line too.
      if (ball.x < PITCH.left + BALL.radius) {
        ball.x = PITCH.left + BALL.radius;
        ball.vx = Math.abs(ball.vx) * 0.55;
      } else if (ball.x > PITCH.right - BALL.radius) {
        ball.x = PITCH.right - BALL.radius;
        ball.vx = -Math.abs(ball.vx) * 0.55;
      }
    } else {
      const goal = stepGoalLines();
      if (goal !== null) events |= scoreGoal(goal);
    }
    return events;
  }

  reset();
  return { state, reset, step, kickoff };
}
