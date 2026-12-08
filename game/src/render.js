// Drawing only: the pitch, the goals, the two teams, the ball, the scoreboard and the
// clock, plus the title, pause and full-time screens. It never touches the rules.
import {
  BALL, FIELD, FONT, GOAL, PALETTE, PITCH, PLAYER, TEAM_AWAY, TEAM_HOME,
} from './config.js';
import { displayMinute, resultText } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const CENTRE_X = (PITCH.left + PITCH.right) / 2;
const CENTRE_Y = (PITCH.top + PITCH.bottom) / 2;
const TEAM_COLOR = [TEAM_HOME, TEAM_AWAY];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas, random) {
  const ctx = canvas.getContext('2d');
  // The crowd in the stands: fixed dots, so the backdrop is the same every frame.
  const crowd = [];
  for (let i = 0; i < 900; i += 1) {
    const side = Math.floor(random() * 4);
    let x;
    let y;
    if (side === 0) { x = 8 + random() * (FIELD.width - 16); y = 4 + random() * 74; }
    else if (side === 1) { x = 8 + random() * (FIELD.width - 16); y = FIELD.height - 78 + random() * 74; }
    else if (side === 2) { x = 4 + random() * 44; y = 90 + random() * (FIELD.height - 180); }
    else { x = FIELD.width - 48 + random() * 44; y = 90 + random() * (FIELD.height - 180); }
    const palette = ['#e8e4d8', '#d7263d', '#1d6fd1', '#ffd94a', '#7ec8e3', '#f2f2f2'];
    crowd.push({ x, y, color: palette[Math.floor(random() * palette.length)], r: 2 + random() * 2.2 });
  }

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.floor(canvas.clientWidth * dpr);
    const h = Math.floor(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  function drawStands() {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const dot of crowd) {
      ctx.fillStyle = dot.color;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawPitch() {
    // Mowing stripes.
    const stripes = 12;
    const sw = (PITCH.right - PITCH.left) / stripes;
    for (let i = 0; i < stripes; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
      ctx.fillRect(PITCH.left + i * sw, PITCH.top, sw + 1, PITCH.bottom - PITCH.top);
    }
    ctx.strokeStyle = PALETTE.line;
    ctx.lineWidth = 3;
    ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
    // Halfway line, centre circle and spot.
    ctx.beginPath();
    ctx.moveTo(CENTRE_X, PITCH.top);
    ctx.lineTo(CENTRE_X, PITCH.bottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(CENTRE_X, CENTRE_Y, 92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.line;
    ctx.beginPath();
    ctx.arc(CENTRE_X, CENTRE_Y, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes and six-yard boxes, both ends.
    for (const side of [0, 1]) {
      const x0 = side === 0 ? PITCH.left : PITCH.right;
      const dir = side === 0 ? 1 : -1;
      ctx.strokeRect(Math.min(x0, x0 + dir * 150), CENTRE_Y - 150, 150, 300);
      ctx.strokeRect(Math.min(x0, x0 + dir * 62), CENTRE_Y - 82, 62, 164);
      // Penalty spot and arc.
      ctx.beginPath();
      ctx.arc(x0 + dir * 108, CENTRE_Y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x0 + dir * 108, CENTRE_Y, 78, side === 0 ? -0.9 : Math.PI - 0.9, side === 0 ? 0.9 : Math.PI + 0.9);
      ctx.stroke();
    }
    // Corner arcs.
    for (const [cx, cy, a0, a1] of [
      [PITCH.left, PITCH.top, 0, Math.PI / 2],
      [PITCH.right, PITCH.top, Math.PI / 2, Math.PI],
      [PITCH.right, PITCH.bottom, Math.PI, Math.PI * 1.5],
      [PITCH.left, PITCH.bottom, Math.PI * 1.5, Math.PI * 2],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 18, a0, a1);
      ctx.stroke();
    }
  }

  function drawGoals() {
    for (const side of [0, 1]) {
      const x0 = side === 0 ? PITCH.left : PITCH.right;
      const dir = side === 0 ? -1 : 1;
      const y0 = CENTRE_Y - GOAL.halfHeight;
      const y1 = CENTRE_Y + GOAL.halfHeight;
      // Net: a pale box behind the line, with a mesh.
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.fillRect(Math.min(x0, x0 + dir * GOAL.depth), y0, GOAL.depth, y1 - y0);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= GOAL.depth; gx += 8) {
        ctx.beginPath();
        ctx.moveTo(x0 + dir * gx, y0);
        ctx.lineTo(x0 + dir * gx, y1);
        ctx.stroke();
      }
      for (let gy = y0; gy <= y1; gy += 10) {
        ctx.beginPath();
        ctx.moveTo(x0, gy);
        ctx.lineTo(x0 + dir * GOAL.depth, gy);
        ctx.stroke();
      }
      // Posts and crossbar.
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + dir * GOAL.depth, y0);
      ctx.lineTo(x0 + dir * GOAL.depth, y1);
      ctx.lineTo(x0, y1);
      ctx.stroke();
    }
  }

  function drawPlayers(state, screen) {
    for (const p of state.players) {
      const team = TEAM_COLOR[p.team];
      const isActive = screen === SCREEN_PLAY && p.team === 0 && p.index === state.activeIndex;
      // Shadow.
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(p.x + 3, p.y + PLAYER.radius - 2, PLAYER.radius * 0.95, PLAYER.radius * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      if (isActive) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, PLAYER.radius + 7, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Shirt.
      ctx.fillStyle = team.shirt;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = team.trim;
      ctx.lineWidth = 2;
      ctx.stroke();
      if (p.role === 'GK') {
        // Keepers wear a gold band, so they read at a glance.
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, PLAYER.radius - 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Facing tick.
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.fx * (PLAYER.radius + 4), p.y + p.fy * (PLAYER.radius + 4));
      ctx.stroke();
      // Number.
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold 13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(p.number), p.x, p.y + 0.5);
    }
  }

  function drawBall(state) {
    const b = state.ball;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(b.x + 2, b.y + BALL.radius - 1, BALL.radius * 0.9, BALL.radius * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.ball;
    ctx.beginPath();
    ctx.arc(b.x, b.y, BALL.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#222222';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(b.x - 5, b.y - 4, 1.8, 0, Math.PI * 2);
    ctx.arc(b.x + 5, b.y - 3, 1.8, 0, Math.PI * 2);
    ctx.arc(b.x + 4, b.y + 5, 1.8, 0, Math.PI * 2);
    ctx.arc(b.x - 4, b.y + 5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawHud(state, screen) {
    const minute = displayMinute(state);
    const clock = state.phase === 'fulltime' ? 'FT' : `${minute}'`;
    ctx.fillStyle = PALETTE.hud;
    roundRect(ctx, FIELD.width / 2 - 330, 10, 660, 64, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.hudEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Home side.
    ctx.fillStyle = TEAM_HOME.shirt;
    roundRect(ctx, FIELD.width / 2 - 318, 22, 34, 40, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(TEAM_HOME.short, FIELD.width / 2 - 301, 43);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 17px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(TEAM_HOME.name, FIELD.width / 2 - 256, 43);
    // Score.
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 34px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${state.scoreHome} - ${state.scoreAway}`, FIELD.width / 2, 44);
    // Away side.
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 17px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(TEAM_AWAY.name, FIELD.width / 2 + 256, 43);
    ctx.fillStyle = TEAM_AWAY.shirt;
    roundRect(ctx, FIELD.width / 2 + 284, 22, 34, 40, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(TEAM_AWAY.short, FIELD.width / 2 + 301, 43);
    // Clock, under the score.
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(clock, FIELD.width / 2, 66);
    // Kick charge bar, above the active player.
    if (screen === SCREEN_PLAY && state.kickCharging) {
      const p = state.players[state.activeIndex];
      const w = 54;
      const frac = state.kickCharge / 0.6;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      roundRect(ctx, p.x - w / 2 - 2, p.y - PLAYER.radius - 22, w + 4, 10, 5);
      ctx.fill();
      ctx.fillStyle = frac < 0.66 ? PALETTE.gold : '#ff5d3d';
      roundRect(ctx, p.x - w / 2, p.y - PLAYER.radius - 20, w * frac, 6, 3);
      ctx.fill();
    }
    // Goal banner.
    if (state.bannerTimer > 0 && state.banner !== '') {
      const pop = 1 + 0.12 * Math.sin(Math.min(1, state.bannerTimer) * Math.PI);
      ctx.save();
      ctx.translate(FIELD.width / 2, 150);
      ctx.scale(pop, pop);
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      roundRect(ctx, -260, -42, 520, 84, 16);
      ctx.fill();
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `bold 52px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.banner, 0, 2);
      ctx.restore();
    }
  }

  function overlay(dim) {
    ctx.fillStyle = `rgba(6,18,11,${dim})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(10,26,17,0.92)';
    roundRect(ctx, x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.hudEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawTitle() {
    overlay(0.62);
    panel(FIELD.width / 2 - 340, 130, 680, 440);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillText('GARUDA CUP', FIELD.width / 2, 192);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 24px ${FONT}`;
    ctx.fillText('Garuda Merah  vs  Komodo Biru', FIELD.width / 2, 244);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `17px ${FONT}`;
    ctx.fillText('Laga 2 menit · jam berjalan 0\u2032 sampai 90\u2032 · gol terbanyak menang', FIELD.width / 2, 282);
    const lines = [
      ['WASD / Panah', 'gerak (pemain terdekat bola otomatis aktif)'],
      ['Spasi (tahan)', 'tendang — tahan lebih lama, tendangan lebih keras'],
      ['Klik mouse', 'tendang ke arah kursor'],
      ['Shift', 'sprint'],
      ['P / Esc', 'jeda      ·      M: suara      ·      R: main lagi'],
    ];
    ctx.textAlign = 'left';
    let y = 322;
    for (const [key, desc] of lines) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `bold 17px ${FONT}`;
      ctx.fillText(key, FIELD.width / 2 - 300, y);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `17px ${FONT}`;
      ctx.fillText(desc, FIELD.width / 2 - 140, y);
      y += 30;
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText('Tekan ENTER untuk kickoff', FIELD.width / 2, 522);
  }

  function drawPaused() {
    overlay(0.55);
    panel(FIELD.width / 2 - 220, FIELD.height / 2 - 90, 440, 180);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 44px ${FONT}`;
    ctx.fillText('JEDA', FIELD.width / 2, FIELD.height / 2 - 34);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `18px ${FONT}`;
    ctx.fillText('Tekan P untuk lanjut', FIELD.width / 2, FIELD.height / 2 + 28);
  }

  function drawOver(state, best) {
    overlay(0.6);
    panel(FIELD.width / 2 - 300, 150, 600, 400);
    const result = resultText(state);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = result === 'MENANG' ? PALETTE.gold : result === 'KALAH' ? '#ff7a6e' : PALETTE.text;
    ctx.font = `bold 56px ${FONT}`;
    ctx.fillText(result === 'MENANG' ? 'MENANG!' : result === 'KALAH' ? 'KALAH' : 'SERI!', FIELD.width / 2, 212);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 22px ${FONT}`;
    ctx.fillText('FULL-TIME', FIELD.width / 2, 258);
    ctx.font = `bold 46px ${FONT}`;
    ctx.fillText(`${TEAM_HOME.short}  ${state.scoreHome} - ${state.scoreAway}  ${TEAM_AWAY.short}`, FIELD.width / 2, 316);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `18px ${FONT}`;
    ctx.fillText(
      `${TEAM_HOME.name} ${state.scoreHome} · ${TEAM_AWAY.name} ${state.scoreAway}   —   tendangan ${state.kicks} · penyelamatan ${state.saves}`,
      FIELD.width / 2, 372,
    );
    if (best > 0) {
      ctx.fillText(`Skor terbaik sesi ini: ${best}`, FIELD.width / 2, 404);
    }
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText('Tekan R untuk main lagi', FIELD.width / 2, 494);
  }

  function draw(state, screen, best) {
    resize();
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const ox = (canvas.width - FIELD.width * scale) / 2;
    const oy = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    drawStands();
    drawPitch();
    drawGoals();
    drawPlayers(state, screen);
    drawBall(state);
    drawHud(state, screen);
    if (screen === SCREEN_TITLE) drawTitle();
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  return { draw };
}
