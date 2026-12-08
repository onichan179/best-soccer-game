// Every tuning number and colour in one place. The pitch is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The pitch rectangle, inside the HUD band at the top. */
export const PITCH = { left: 60, top: 92, right: 1220, bottom: 668 };
/** The goal mouth, centred vertically on the pitch. */
export const GOAL = { halfHeight: 82, depth: 26 };

export const BALL = { radius: 9, friction: 1.05, maxSpeed: 980, stopSpeed: 10 };

export const PLAYER = {
  radius: 13,
  speed: 235,
  sprintSpeed: 345,
  accel: 2600,
  kickRange: 34,
  kickPowerMin: 320,
  kickPowerMax: 950,
  /** Seconds of holding Space for a full-power kick. */
  chargeTime: 0.6,
};

/** A real-time match of 120 seconds, shown as a 90-minute football clock. */
export const MATCH = {
  realSeconds: 120,
  shownMinutes: 90,
  /** Seconds the goal celebration lasts before the next kickoff. */
  celebrateSeconds: 2.6,
};

export const TEAM_HOME = {
  name: 'Garuda Merah',
  short: 'GRD',
  shirt: '#d7263d',
  trim: '#ffffff',
  shorts: '#8f1020',
  attacksRight: true,
};
export const TEAM_AWAY = {
  name: 'Komodo Biru',
  short: 'KMD',
  shirt: '#1d6fd1',
  trim: '#ffffff',
  shorts: '#0d3f7d',
  attacksRight: false,
};

/** Formation anchors, as fractions of the pitch (x from own goal to opponent goal). */
export const FORMATION = [
  { role: 'GK', x: 0.04, y: 0.5 },
  { role: 'DF', x: 0.26, y: 0.24 },
  { role: 'DF', x: 0.26, y: 0.76 },
  { role: 'FW', x: 0.55, y: 0.32 },
  { role: 'FW', x: 0.55, y: 0.68 },
];

export const PALETTE = {
  backdrop: '#0c1f14',
  grassA: '#2f9e4f',
  grassB: '#2a8f47',
  line: 'rgba(255,255,255,0.92)',
  goalNet: 'rgba(255,255,255,0.85)',
  hud: '#10241a',
  hudEdge: '#1e4d31',
  text: '#f4f7f2',
  muted: '#b9cbbf',
  gold: '#ffd94a',
  ball: '#ffffff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'garuda-cup.best';
