/**
 * Color Cannon — Phase 2: Single-Screen Arcade Layout & Background
 * Sets up logical canvas dimensions, responsive DPR scaling, and the arcade background.
 */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const bestScoreEl = document.getElementById("bestScore");
const levelEl = document.getElementById("level");
const missesEl = document.getElementById("misses");
const timerEl = document.getElementById("timer");
const livesEl = document.getElementById("lives");
const selectedColorNameEl = document.getElementById("selectedColorName");
const selectedColorDotEl = document.getElementById("selectedColorDot");
const colorPaletteEl = document.getElementById("colorPalette");
const statusTextEl = document.getElementById("statusText");
const muteBtn = document.getElementById("muteBtn");
const footerRestartBtn = document.getElementById("footerRestartBtn");
const startBtn = document.getElementById("startBtn");

// Phase 3 & 13: Menu & modal elements
const mainMenuEl = document.getElementById("mainMenu");
const instructionsModalEl = document.getElementById("instructionsModal");
const exitScreenEl = document.getElementById("exitScreen");
const gameOverScreenEl = document.getElementById("gameOverScreen");
const victoryScreenEl = document.getElementById("victoryScreen");
const winScoreEl = document.getElementById("winScore");
const winBestScoreEl = document.getElementById("winBestScore");
const winRestartBtn = document.getElementById("winRestartBtn");
const winMenuBtn = document.getElementById("winMenuBtn");
const levelCompleteScreenEl = document.getElementById("levelCompleteScreen");
const levelCompleteTitleEl = document.getElementById("levelCompleteTitle");
const lcScoreEl = document.getElementById("lcScore");
const lcBestScoreEl = document.getElementById("lcBestScore");
const finalScoreEl = document.getElementById("finalScore");
const finalBestScoreEl = document.getElementById("finalBestScore");
const finalLevelEl = document.getElementById("finalLevel");
const menuPlayBtn = document.getElementById("menuPlayBtn");
const menuInstructionsBtn = document.getElementById("menuInstructionsBtn");
const menuExitBtn = document.getElementById("menuExitBtn");
const closeInstructionsBtn = document.getElementById("closeInstructionsBtn");
const returnMenuBtn = document.getElementById("returnMenuBtn");
const nextLevelBtn = document.getElementById("nextLevelBtn");
const lcMenuBtn = document.getElementById("lcMenuBtn");
const retryBtn = document.getElementById("retryBtn");
const gameOverMenuBtn = document.getElementById("gameOverMenuBtn");

// Logical game resolution (4:3 arcade canvas)
const GAME_CONFIG = {
  width: 800,
  height: 600,
  floorHeight: 68,
  gridSize: 40,
  starCount: 55,
};

// Initial game state (bestScore & progress persisted across sessions)
const BEST_SCORE_KEY = "colorCannonBestScore";
const PROGRESS_KEY = "colorCannonProgress";
const POINTS_PER_MATCH = 10;
const POINTS_PER_LEVEL = 100;

function saveProgress() {
  try {
    localStorage.setItem(
      PROGRESS_KEY,
      JSON.stringify({
        highestLevel: Math.max(gameState.level, loadProgress().highestLevel || 1),
        lastScore: gameState.score,
      })
    );
  } catch {
    // Ignore storage errors
  }
}

function loadProgress() {
  try {
    return JSON.parse(localStorage.getItem(PROGRESS_KEY) || "{}");
  } catch {
    return {};
  }
}

const gameState = {
  score: 0,
  bestScore: Number(localStorage.getItem(BEST_SCORE_KEY)) || 0,
  level: 1,
  misses: 0,
  maxMisses: 5,
  timeRemaining: null, // Phase 18: Set to a fixed limit in Level 2+
  timeLimit: 60,
  lives: 3,
  maxLives: 3,
  isRunning: false,
};

// Phase 6: Shooting color definitions
const SHOOT_COLORS = [
  { name: "RED", hex: "#f43f5e", key: "1" },
  { name: "AMBER", hex: "#fbbf24", key: "2" },
  { name: "GREEN", hex: "#4ade80", key: "3" },
  { name: "CYAN", hex: "#38bdf8", key: "4" },
  { name: "PURPLE", hex: "#a855f7", key: "5" },
];
const ORB_COLORS = SHOOT_COLORS.map((c) => c.hex);

// Phase 4: Cannon object fixed at bottom-center within game boundaries
const cannon = {
  x: GAME_CONFIG.width / 2,
  y: GAME_CONFIG.height - GAME_CONFIG.floorHeight,
  baseRadius: 34,
  barrelLength: 58,
  barrelWidth: 22,
  angle: -Math.PI / 2, // Straight up
  minAngle: -Math.PI + 0.22,
  maxAngle: -0.22,
  speed: 380, // Pixels per second for smooth movement
  colorIndex: 3, // Cyan default
  currentColor: SHOOT_COLORS[3].hex,
  fireCooldown: 0.25, // Seconds between shots
  fireTimer: 0,
  recoil: 0,
  muzzleFlash: 0, // Phase 20: Brief muzzle flash intensity
};

// Phase 20: Web Audio API sound effects & background music synth
let audioCtx = null;
let isMuted = false;
let musicIntervalId = null;
let musicStep = 0;
const MUSIC_NOTES = [261.63, 329.63, 392.0, 329.63, 293.66, 349.23, 440.0, 349.23];

function getAudioContext() {
  if (isMuted) return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) audioCtx = new AudioContextClass();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freqStart, freqEnd, duration, type = "sine", volume = 0.09) {
  const ac = getAudioContext();
  if (!ac) return;
  const now = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
  }
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + duration);
}

function playShootSound() {
  playTone(540, 180, 0.09, "triangle", 0.08);
}

function playMatchSound() {
  playTone(520, 880, 0.12, "sine", 0.1);
}

function playMismatchSound() {
  playTone(170, 110, 0.1, "square", 0.045);
}

function playMissSound() {
  playTone(220, 110, 0.22, "sawtooth", 0.05);
}

function startMusic() {
  if (musicIntervalId || isMuted) return;
  musicIntervalId = setInterval(() => {
    if (!gameState.isRunning || isMuted) return;
    const freq = MUSIC_NOTES[musicStep % MUSIC_NOTES.length];
    playTone(freq, freq, 0.18, "sine", 0.025);
    musicStep += 1;
  }, 420);
}

function stopMusic() {
  if (musicIntervalId) {
    clearInterval(musicIntervalId);
    musicIntervalId = null;
  }
}

// Phase 5 & 7: Keyboard input state for movement and shooting
const input = {
  left: false,
  right: false,
  fire: false,
};

// Phase 7: Active colored projectiles
const projectiles = [];
const PROJECTILE_CONFIG = {
  radius: 10,
  speed: 620,
};

// Phase 14 & 16: Level definitions (Level 1 warm-up, Level 2+ progressively harder)
const LEVEL_CONFIGS = {
  1: {
    name: "LEVEL 1 • WARM-UP",
    allowedColorIndexes: [0, 2, 3], // Basic colors: Red, Green, Cyan
    minSpeed: 42,
    maxSpeed: 70,
    maxDrift: 12,
    spawnInterval: 2.1,
    waveChance: 0,
    hint: "Use ←/→ or A/D to move • 1-5 / Q-E for color • Space to shoot",
  },
  2: {
    name: "LEVEL 2 • COLOR SURGE",
    allowedColorIndexes: [0, 1, 2, 3, 4], // All 5 colors introduced
    minSpeed: 85,
    maxSpeed: 145,
    maxDrift: 48,
    spawnInterval: 1.05,
    waveChance: 0.25, // Occasional double-target spawn
    hint: "",
  },
};

function getCurrentLevelConfig() {
  if (LEVEL_CONFIGS[gameState.level]) {
    return LEVEL_CONFIGS[gameState.level];
  }

  // Progressive difficulty scaling for Level 3+
  const extraLevels = Math.max(0, gameState.level - 2);
  return {
    name: `LEVEL ${gameState.level} • OVERDRIVE`,
    allowedColorIndexes: [0, 1, 2, 3, 4],
    minSpeed: 85 + extraLevels * 12,
    maxSpeed: 145 + extraLevels * 18,
    maxDrift: Math.min(85, 48 + extraLevels * 6),
    spawnInterval: Math.max(0.55, 1.05 - extraLevels * 0.08),
    waveChance: Math.min(0.5, 0.25 + extraLevels * 0.05),
    hint: "",
  };
}
const targets = [];
const TARGET_CONFIG = {
  radius: 18,
  minSpeed: 70,
  maxSpeed: 150,
  maxDrift: 40,
  spawnInterval: 1.15, // Seconds between target spawns
  margin: 24,
  minSpacing: 16, // Minimum gap between targets to avoid overlap
  laneCount: 7, // Multiple evenly spaced spawn positions across the arena
};
let targetSpawnTimer = 0;

// Precomputed horizontal spawn lane X positions
const SPAWN_LANES = Array.from({ length: TARGET_CONFIG.laneCount }, (_, i) => {
  const usableWidth = GAME_CONFIG.width - (TARGET_CONFIG.radius + TARGET_CONFIG.margin) * 2;
  const startX = TARGET_CONFIG.radius + TARGET_CONFIG.margin;
  return startX + (usableWidth * i) / (TARGET_CONFIG.laneCount - 1);
});

// Phase 11: Visual feedback particles & floating score/miss indicators
const particles = [];
const floatingTexts = [];

// Phase 17: Shifting stage barriers (active in Level 2+ to keep Level 1 beginner-friendly)
let stageShiftTime = 0;
const obstacles = [
  {
    x: 160,
    y: 255,
    baseY: 255,
    width: 110,
    height: 16,
    vx: 72,
    shiftAmp: 22,
    shiftSpeed: 0.9,
    phase: 0,
  },
  {
    x: 530,
    y: 345,
    baseY: 345,
    width: 110,
    height: 16,
    vx: -64,
    shiftAmp: 22,
    shiftSpeed: 0.9,
    phase: Math.PI,
  },
];

/**
 * Accurate circle-vs-axis-aligned-rectangle collision check.
 */
function circleHitsRect(cx, cy, radius, rect) {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.height));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy <= radius * radius;
}

/**
 * Updates shifting stage obstacles (only active in Level 2+).
 */
function updateObstacles(dt) {
  if (gameState.level < 2) return;

  stageShiftTime += dt;
  const minX = 28;
  const maxX = GAME_CONFIG.width - 28;

  for (const obs of obstacles) {
    obs.x += obs.vx * dt;
    if (obs.x < minX) {
      obs.x = minX;
      obs.vx = Math.abs(obs.vx);
    } else if (obs.x + obs.width > maxX) {
      obs.x = maxX - obs.width;
      obs.vx = -Math.abs(obs.vx);
    }

    // Periodic vertical shift kept within a safe mid-stage band
    obs.y = obs.baseY + Math.sin(stageShiftTime * obs.shiftSpeed + obs.phase) * obs.shiftAmp;
  }
}

/**
 * Draws glowing arcade stage barriers when active (Level 2+).
 */
function drawObstacles() {
  if (gameState.level < 2) return;

  for (const obs of obstacles) {
    ctx.save();
    const grad = ctx.createLinearGradient(obs.x, obs.y, obs.x, obs.y + obs.height);
    grad.addColorStop(0, "#334155");
    grad.addColorStop(0.5, "#1e293b");
    grad.addColorStop(1, "#0f172a");

    ctx.fillStyle = grad;
    ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
    ctx.lineWidth = 2;
    ctx.shadowColor = "rgba(56, 189, 248, 0.55)";
    ctx.shadowBlur = 10;

    ctx.beginPath();
    ctx.roundRect(obs.x, obs.y, obs.width, obs.height, 6);
    ctx.fill();
    ctx.stroke();

    // Inner accent strip for visibility
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(56, 189, 248, 0.35)";
    ctx.fillRect(obs.x + 12, obs.y + obs.height / 2 - 2, obs.width - 24, 4);
    ctx.restore();
  }
}

let lastFrameTime = 0;
let animationFrameId = null;

/**
 * Keeps the cannon position and barrel angle strictly within game boundaries.
 */
function clampCannonToBounds() {
  const minX = cannon.baseRadius + 16;
  const maxX = GAME_CONFIG.width - cannon.baseRadius - 16;
  cannon.x = Math.max(minX, Math.min(maxX, cannon.x));
  cannon.y = GAME_CONFIG.height - GAME_CONFIG.floorHeight;
  cannon.angle = Math.max(cannon.minAngle, Math.min(cannon.maxAngle, cannon.angle));
}

/**
 * Draws the cannon body, stabilizers, rotating barrel, and loaded color orb.
 */
function drawCannon() {
  clampCannonToBounds();

  const { x, y, baseRadius, barrelLength, barrelWidth, angle, currentColor } = cannon;

  ctx.save();
  ctx.translate(x, y);

  // Rotating barrel (drawn behind turret dome)
  ctx.save();
  ctx.rotate(angle);

  // Barrel outer body
  const recoilOffset = -cannon.recoil;
  const barrelGrad = ctx.createLinearGradient(0, -barrelWidth / 2, 0, barrelWidth / 2);
  barrelGrad.addColorStop(0, "#334155");
  barrelGrad.addColorStop(0.5, "#64748b");
  barrelGrad.addColorStop(1, "#1e293b");
  ctx.fillStyle = barrelGrad;
  ctx.beginPath();
  ctx.roundRect(recoilOffset, -barrelWidth / 2, barrelLength, barrelWidth, 6);
  ctx.fill();
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Energy band showing current loaded color
  ctx.fillStyle = currentColor;
  ctx.shadowColor = currentColor;
  ctx.shadowBlur = 10;
  ctx.fillRect(recoilOffset + barrelLength - 22, -barrelWidth / 2 + 4, 8, barrelWidth - 8);
  ctx.shadowBlur = 0;

  // Muzzle rim
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.roundRect(recoilOffset + barrelLength - 6, -barrelWidth / 2 - 2, 9, barrelWidth + 4, 4);
  ctx.fill();
  ctx.strokeStyle = "rgba(56, 189, 248, 0.7)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Phase 20: Brief glowing muzzle flash on fire
  if (cannon.muzzleFlash > 0) {
    ctx.save();
    ctx.globalAlpha = cannon.muzzleFlash;
    ctx.fillStyle = "#f8fafc";
    ctx.shadowColor = currentColor;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(recoilOffset + barrelLength + 6, 0, 10 * cannon.muzzleFlash + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();

  // Side stabilizer base plates
  ctx.fillStyle = "#1e293b";
  ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-baseRadius - 10, -4, (baseRadius + 10) * 2, 16, 6);
  ctx.fill();
  ctx.stroke();

  // Main semicircular cannon body/turret
  const bodyGrad = ctx.createRadialGradient(-8, -12, 4, 0, 0, baseRadius);
  bodyGrad.addColorStop(0, "#475569");
  bodyGrad.addColorStop(0.65, "#1e293b");
  bodyGrad.addColorStop(1, "#0f172a");
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.arc(0, 0, baseRadius, Math.PI, 0, false);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Center core showing active orb color
  ctx.fillStyle = currentColor;
  ctx.shadowColor = currentColor;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(0, -11, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Glossy highlight on loaded orb core
  ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
  ctx.beginPath();
  ctx.arc(-3, -14, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// Pre-generated ambient stars for the arcade backdrop
const stars = Array.from({ length: GAME_CONFIG.starCount }, (_, i) => {
  const seed = (i * 9301 + 49297) % 233280;
  const seed2 = ((i + 17) * 9301 + 49297) % 233280;
  return {
    x: (seed / 233280) * GAME_CONFIG.width,
    y: (seed2 / 233280) * (GAME_CONFIG.height - GAME_CONFIG.floorHeight - 30),
    radius: (i % 3 === 0 ? 1.8 : 1.0),
    alpha: 0.25 + ((i * 37) % 55) / 100,
  };
});

/**
 * Configures the canvas internal pixel buffer for crisp rendering on HiDPI displays
 * while keeping logical drawing coordinates fixed at 800x600.
 */
function configureCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = GAME_CONFIG.width * dpr;
  canvas.height = GAME_CONFIG.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

/**
 * Draws the layered arcade-style game background.
 */
function drawBackground() {
  const { width, height, floorHeight, gridSize } = GAME_CONFIG;

  // Deep sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, "#050814");
  skyGrad.addColorStop(0.65, "#0b1428");
  skyGrad.addColorStop(1, "#13203d");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle ambient glow near top-center and bottom horizon
  const topGlow = ctx.createRadialGradient(width / 2, 0, 20, width / 2, 0, 380);
  topGlow.addColorStop(0, "rgba(56, 189, 248, 0.14)");
  topGlow.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, width, height);

  const horizonGlow = ctx.createRadialGradient(
    width / 2,
    height - floorHeight,
    30,
    width / 2,
    height - floorHeight,
    340
  );
  horizonGlow.addColorStop(0, "rgba(244, 114, 182, 0.16)");
  horizonGlow.addColorStop(1, "rgba(244, 114, 182, 0)");
  ctx.fillStyle = horizonGlow;
  ctx.fillRect(0, 0, width, height);

  // Faint arcade grid
  ctx.strokeStyle = "rgba(148, 163, 184, 0.06)";
  ctx.lineWidth = 1;
  for (let x = gridSize; x < width; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height - floorHeight);
    ctx.stroke();
  }
  for (let y = gridSize; y < height - floorHeight; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Ambient stars
  for (const star of stars) {
    ctx.fillStyle = `rgba(226, 232, 240, ${star.alpha})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Launch deck / floor area
  const floorY = height - floorHeight;
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, height);
  floorGrad.addColorStop(0, "#1e293b");
  floorGrad.addColorStop(1, "#0f172a");
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorY, width, floorHeight);

  // Glowing horizon divider line
  ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, floorY);
  ctx.lineTo(width, floorY);
  ctx.stroke();

  // Center cannon mount pad indicator
  ctx.fillStyle = "rgba(56, 189, 248, 0.12)";
  ctx.beginPath();
  ctx.ellipse(width / 2, floorY + 12, 46, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

/**
 * Draws a clean arcade center title overlay before gameplay begins.
 */
function drawTitleOverlay() {
  const centerX = GAME_CONFIG.width / 2;
  const centerY = GAME_CONFIG.height / 2 - 24;

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Subtle decorative color orbs representing the cannon palette
  const palette = ["#f43f5e", "#fbbf24", "#4ade80", "#38bdf8", "#a855f7"];
  const spacing = 36;
  const startX = centerX - ((palette.length - 1) * spacing) / 2;
  palette.forEach((color, idx) => {
    const ox = startX + idx * spacing;
    const oy = centerY - 56;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox, oy, 10, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 44px system-ui, -apple-system, sans-serif";
  ctx.fillText("COLOR CANNON", centerX, centerY);

  ctx.fillStyle = "#38bdf8";
  ctx.font = "600 16px system-ui, -apple-system, sans-serif";
  ctx.fillText("SINGLE-SCREEN ARCADE STAGE READY", centerX, centerY + 38);
}

/**
 * Spawns a colored projectile from the cannon barrel tip if cooldown allows.
 */
function fireProjectile() {
  if (!gameState.isRunning || cannon.fireTimer > 0) return;

  const spawnDist = cannon.barrelLength + PROJECTILE_CONFIG.radius * 0.4;
  const vx = Math.cos(cannon.angle) * PROJECTILE_CONFIG.speed;
  const vy = Math.sin(cannon.angle) * PROJECTILE_CONFIG.speed;

  projectiles.push({
    x: cannon.x + Math.cos(cannon.angle) * spawnDist,
    y: cannon.y + Math.sin(cannon.angle) * spawnDist,
    vx,
    vy,
    radius: PROJECTILE_CONFIG.radius,
    color: cannon.currentColor,
  });

  cannon.fireTimer = cannon.fireCooldown;
  cannon.recoil = 8;
  cannon.muzzleFlash = 1;
  playShootSound();
}

/**
 * Draws all active colored projectiles with a glowing arcade aura.
 */
function drawProjectiles() {
  for (const p of projectiles) {
    ctx.save();

    // Subtle upward motion tail
    const tailGrad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + 24);
    tailGrad.addColorStop(0, p.color);
    tailGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.strokeStyle = tailGrad;
    ctx.lineWidth = p.radius * 1.1;
    ctx.lineCap = "round";
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x, p.y + 24);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Glowing orb body
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Glossy highlight
    ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
    ctx.beginPath();
    ctx.arc(p.x - 3, p.y - 3, p.radius * 0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

/**
 * Spawns a new incoming colored target in an unoccupied spawn lane
 * with a randomized downward speed and smooth horizontal drift.
 */
function spawnTarget() {
  const radius = TARGET_CONFIG.radius;
  const y = radius + 6;
  const minDist = radius * 2 + TARGET_CONFIG.minSpacing;

  // Shuffle lanes so targets use multiple positions across the screen
  const candidateLanes = [...SPAWN_LANES].sort(() => Math.random() - 0.5);

  let chosenX = null;
  for (const laneX of candidateLanes) {
    const blocked = targets.some((t) => {
      const dx = t.x - laneX;
      const dy = t.y - y;
      return Math.hypot(dx, dy) < minDist;
    });
    if (!blocked) {
      chosenX = laneX;
      break;
    }
  }

  // Skip spawning this cycle if all lanes are temporarily occupied near the top
  if (chosenX === null) return;

  const cfg = getCurrentLevelConfig();
  const pool = cfg.allowedColorIndexes.map((idx) => SHOOT_COLORS[idx]);
  const colorObj = pool[Math.floor(Math.random() * pool.length)];
  const vy = cfg.minSpeed + Math.random() * (cfg.maxSpeed - cfg.minSpeed);
  const vx = (Math.random() * 2 - 1) * cfg.maxDrift;

  targets.push({
    x: chosenX,
    y,
    vx,
    vy,
    radius,
    color: colorObj.hex,
    colorName: colorObj.name,
  });
}

/**
 * Gently separates any two targets that get too close so they don't overlap.
 */
function resolveTargetOverlaps() {
  for (let i = 0; i < targets.length; i += 1) {
    for (let j = i + 1; j < targets.length; j += 1) {
      const a = targets[i];
      const b = targets[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = a.radius + b.radius + 6;

      if (dist > 0 && dist < minDist) {
        const overlap = (minDist - dist) / 2;
        const nx = dx / dist;
        const ny = dy / dist;

        a.x -= nx * overlap;
        a.y -= ny * overlap * 0.35;
        b.x += nx * overlap;
        b.y += ny * overlap * 0.35;

        // Exchange horizontal drift direction slightly on bump
        if (Math.abs(nx) > 0.2) {
          const tempVx = a.vx;
          a.vx = b.vx;
          b.vx = tempVx;
        }
      }
    }
  }
}

/**
 * Draws all active incoming colored targets inside the canvas arena.
 */
function drawTargets() {
  for (const t of targets) {
    ctx.save();

    // Outer glowing ring
    ctx.strokeStyle = t.color;
    ctx.lineWidth = 3;
    ctx.shadowColor = t.color;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Filled core
    const grad = ctx.createRadialGradient(
      t.x - t.radius * 0.25,
      t.y - t.radius * 0.25,
      2,
      t.x,
      t.y,
      t.radius
    );
    grad.addColorStop(0, "rgba(255, 255, 255, 0.85)");
    grad.addColorStop(0.4, t.color);
    grad.addColorStop(1, "#0f172a");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.radius - 3, 0, Math.PI * 2);
    ctx.fill();

    // Crisp center dot for arcade target feel
    ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
    ctx.beginPath();
    ctx.arc(t.x, t.y, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

/**
 * Updates game logic each frame using delta time for smooth movement.
 */
function update(dt) {
  if (!gameState.isRunning) return;

  let direction = 0;
  if (input.left) direction -= 1;
  if (input.right) direction += 1;

  if (direction !== 0) {
    cannon.x += direction * cannon.speed * dt;
    clampCannonToBounds();
  }

  // Update shooting cooldown and recoil recovery
  if (cannon.fireTimer > 0) {
    cannon.fireTimer = Math.max(0, cannon.fireTimer - dt);
  }
  if (cannon.recoil > 0) {
    cannon.recoil = Math.max(0, cannon.recoil - 42 * dt);
  }
  if (cannon.muzzleFlash > 0) {
    cannon.muzzleFlash = Math.max(0, cannon.muzzleFlash - 6.5 * dt);
  }

  if (input.fire) {
    fireProjectile();
  }

  // Spawn incoming targets on an interval tuned to the current level
  targetSpawnTimer -= dt;
  if (targetSpawnTimer <= 0) {
    const cfg = getCurrentLevelConfig();
    spawnTarget();
    if (Math.random() < (cfg.waveChance || 0)) {
      spawnTarget(); // Extra simultaneous target in Level 2+
    }
    targetSpawnTimer = cfg.spawnInterval;
  }

  // Phase 17: Shift stage geometry periodically in Level 2+
  updateObstacles(dt);

  // Phase 18: Continuous countdown timer for Level 2+
  if (gameState.level >= 2 && gameState.timeRemaining !== null) {
    gameState.timeRemaining = Math.max(0, gameState.timeRemaining - dt);
    updateTimerHUD();

    if (gameState.timeRemaining <= 0) {
      triggerGameOver("TIME'S UP!");
      return;
    }
  }

  // Move targets and keep them inside canvas boundaries
  const floorY = GAME_CONFIG.height - GAME_CONFIG.floorHeight;
  for (let i = targets.length - 1; i >= 0; i -= 1) {
    const t = targets[i];
    t.x += t.vx * dt;
    t.y += t.vy * dt;

    // Bounce off left and right canvas walls
    const minX = t.radius + TARGET_CONFIG.margin;
    const maxX = GAME_CONFIG.width - t.radius - TARGET_CONFIG.margin;
    if (t.x < minX) {
      t.x = minX;
      t.vx = Math.abs(t.vx);
    } else if (t.x > maxX) {
      t.x = maxX;
      t.vx = -Math.abs(t.vx);
    }

    // Track targets that escape and reach the launch deck
    if (t.y + t.radius >= floorY) {
      const missX = t.x;
      targets.splice(i, 1);
      handleMissedTarget(missX, floorY - 14);
      if (!gameState.isRunning) return;
    }
  }

  // Keep moving targets cleanly separated
  resolveTargetOverlaps();

  // Move projectiles upward and remove off-screen or obstacle-blocked ones
  for (let i = projectiles.length - 1; i >= 0; i -= 1) {
    const p = projectiles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    if (
      p.y + p.radius < 0 ||
      p.x + p.radius < 0 ||
      p.x - p.radius > GAME_CONFIG.width
    ) {
      projectiles.splice(i, 1);
      continue;
    }

    // Phase 17: Check projectile collision against shifting barriers
    if (gameState.level >= 2) {
      const hitBarrier = obstacles.some((obs) => circleHitsRect(p.x, p.y, p.radius, obs));
      if (hitBarrier) {
        spawnParticles(p.x, p.y, "#38bdf8", 7, 110);
        projectiles.splice(i, 1);
      }
    }
  }

  // Phase 10 & 11: Detect projectile-target collisions & color matching
  handleCollisions();

  // Phase 11: Update hit particles and floating feedback text
  updateFeedback(dt);
}

/**
 * Spawns a burst of particles for visual feedback on hit or mismatch.
 */
function spawnParticles(x, y, color, count, speedMax) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * speedMax;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 2 + Math.random() * 3.5,
      color,
      life: 0.35 + Math.random() * 0.25,
      maxLife: 0.6,
    });
  }
}

/**
 * Spawns a floating feedback label (e.g. "+10" or "MISMATCH").
 */
function spawnFloatingText(x, y, text, color) {
  floatingTexts.push({
    x,
    y,
    text,
    color,
    life: 0.65,
    maxLife: 0.65,
  });
}

/**
 * Updates particles and floating feedback labels.
 */
function updateFeedback(dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const pt = particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.life <= 0) {
      particles.splice(i, 1);
    }
  }

  for (let i = floatingTexts.length - 1; i >= 0; i -= 1) {
    const ft = floatingTexts[i];
    ft.y -= 42 * dt;
    ft.life -= dt;
    if (ft.life <= 0) {
      floatingTexts.splice(i, 1);
    }
  }
}

/**
 * Draws particles and floating feedback text.
 */
function drawFeedback() {
  for (const pt of particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.shadowColor = pt.color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const ft of floatingTexts) {
    const alpha = Math.max(0, ft.life / ft.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = "800 16px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }
}

/**
 * Phase 12: Adds points to the score counter, persists best score,
 * updates the HUD immediately, and advances levels while maintaining score.
 */
function addScore(points) {
  gameState.score += points;

  if (gameState.score > gameState.bestScore) {
    gameState.bestScore = gameState.score;
    try {
      localStorage.setItem(BEST_SCORE_KEY, String(gameState.bestScore));
    } catch {
      // Ignore storage errors (e.g., private browsing restrictions)
    }
  }

  // Trigger final Victory screen when Level 2 target score (200) is reached
  if (gameState.level === 2 && gameState.score >= POINTS_PER_LEVEL * 2) {
    saveProgress();
    if (winScoreEl) winScoreEl.textContent = gameState.score;
    if (winBestScoreEl) winBestScoreEl.textContent = gameState.bestScore;
    updateHUD();
    setActiveScreen("victory");
    return;
  }

  // Trigger Level 1 completion overlay when target score is reached
  if (gameState.level === 1 && gameState.score >= POINTS_PER_LEVEL) {
    saveProgress();
    if (levelCompleteTitleEl) levelCompleteTitleEl.textContent = "LEVEL 1 COMPLETE!";
    if (lcScoreEl) lcScoreEl.textContent = gameState.score;
    if (lcBestScoreEl) lcBestScoreEl.textContent = gameState.bestScore;
    updateHUD();
    setActiveScreen("levelcomplete");
    return;
  }

  // Advance level every POINTS_PER_LEVEL while keeping the running score
  const newLevel = Math.floor(gameState.score / POINTS_PER_LEVEL) + 1;
  if (newLevel > gameState.level) {
    gameState.level = newLevel;
    saveProgress();
    spawnFloatingText(
      GAME_CONFIG.width / 2,
      GAME_CONFIG.height / 2 - 40,
      `LEVEL ${gameState.level}!`,
      "#fbbf24"
    );
  }

  updateHUD();

  // Brief visual pulse on the HUD score counter
  if (scoreEl) {
    scoreEl.classList.remove("score-pop");
    void scoreEl.offsetWidth;
    scoreEl.classList.add("score-pop");
    setTimeout(() => scoreEl.classList.remove("score-pop"), 180);
  }
}

/**
 * Checks accurate circle-circle intersections between projectiles and targets.
 * Destroys targets and awards points ONLY when colors match.
 * Incorrect color shots bounce/dissolve without destroying the target or scoring.
 */
function handleCollisions() {
  for (let i = projectiles.length - 1; i >= 0; i -= 1) {
    const p = projectiles[i];

    for (let j = targets.length - 1; j >= 0; j -= 1) {
      const t = targets[j];
      const dx = p.x - t.x;
      const dy = p.y - t.y;
      const distance = Math.hypot(dx, dy);

      if (distance <= p.radius + t.radius) {
        const isMatch = p.color.toLowerCase() === t.color.toLowerCase();

        if (isMatch) {
          // Matching color: destroy target, remove projectile, award score
          targets.splice(j, 1);
          projectiles.splice(i, 1);

          addScore(POINTS_PER_MATCH);
          playMatchSound();

          spawnParticles(t.x, t.y, t.color, 14, 170);
          spawnFloatingText(t.x, t.y - 6, `+${POINTS_PER_MATCH}`, t.color);
        } else {
          // Incorrect color: remove projectile only, keep target, no score increase
          projectiles.splice(i, 1);
          t.vx = -t.vx; // Slight nudge feedback on wrong hit
          playMismatchSound();

          spawnParticles(p.x, p.y, "#94a3b8", 6, 90);
          spawnFloatingText(p.x, p.y - 8, "WRONG COLOR", "#fca5a5");
        }
        break;
      }
    }
  }
}

/**
 * Main animation loop powered by requestAnimationFrame.
 */
function gameLoop(timestamp) {
  if (!lastFrameTime) lastFrameTime = timestamp;
  const dt = Math.min((timestamp - lastFrameTime) / 1000, 0.05); // Cap dt for tab switches
  lastFrameTime = timestamp;

  update(dt);
  render();

  animationFrameId = requestAnimationFrame(gameLoop);
}

/**
 * Switches the cannon's active shooting color by palette index.
 */
function selectColor(index) {
  const count = SHOOT_COLORS.length;
  cannon.colorIndex = ((index % count) + count) % count;
  const chosen = SHOOT_COLORS[cannon.colorIndex];
  cannon.currentColor = chosen.hex;
  updateColorHUD();
}

/**
 * Builds the clickable color swatch buttons inside the HUD palette.
 */
function buildColorPalette() {
  if (!colorPaletteEl) return;
  colorPaletteEl.innerHTML = "";

  SHOOT_COLORS.forEach((color, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "color-swatch";
    btn.style.backgroundColor = color.hex;
    btn.style.color = color.hex;
    btn.title = `${color.name} (Key ${color.key})`;
    btn.setAttribute("aria-label", `Select ${color.name} color (key ${color.key})`);
    btn.addEventListener("click", () => selectColor(idx));
    colorPaletteEl.appendChild(btn);
  });

  updateColorHUD();
}

/**
 * Syncs the active swatch highlight and color name label in the HUD.
 */
function updateColorHUD() {
  const chosen = SHOOT_COLORS[cannon.colorIndex];
  if (selectedColorNameEl) {
    selectedColorNameEl.textContent = chosen.name;
    selectedColorNameEl.style.color = chosen.hex;
  }

  if (selectedColorDotEl) {
    selectedColorDotEl.style.backgroundColor = chosen.hex;
    selectedColorDotEl.style.boxShadow = `0 0 8px ${chosen.hex}`;
  }

  if (colorPaletteEl) {
    const swatches = colorPaletteEl.querySelectorAll(".color-swatch");
    swatches.forEach((swatch, idx) => {
      swatch.classList.toggle("active", idx === cannon.colorIndex);
    });
  }
}

/**
 * Handles keyboard press/release events for Arrow keys, A/D movement,
 * and 1-5 / Q / E color selection.
 */
function handleKeyChange(event, isPressed) {
  const key = event.key.toLowerCase();

  if (key === "arrowleft" || key === "a") {
    input.left = isPressed;
    if (key === "arrowleft") event.preventDefault();
  } else if (key === "arrowright" || key === "d") {
    input.right = isPressed;
    if (key === "arrowright") event.preventDefault();
  } else if (event.code === "Space" || key === " ") {
    input.fire = isPressed;
    event.preventDefault();
    if (isPressed) fireProjectile();
  }

  if (!isPressed) return;

  // Number keys 1-5 pick a specific shooting color
  if (key >= "1" && key <= String(SHOOT_COLORS.length)) {
    selectColor(Number(key) - 1);
  } else if (key === "q") {
    selectColor(cannon.colorIndex - 1);
  } else if (key === "e") {
    selectColor(cannon.colorIndex + 1);
  }
}

/**
 * Renders the current canvas frame.
 */
function render() {
  drawBackground();
  drawObstacles();
  drawTargets();
  drawProjectiles();
  drawFeedback();
  if (gameState.isRunning && gameState.level === 1 && gameState.score === 0) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(148, 163, 184, 0.85)";
    ctx.font = "600 14px system-ui, -apple-system, sans-serif";
    ctx.fillText(
      LEVEL_CONFIGS[1].name,
      GAME_CONFIG.width / 2,
      GAME_CONFIG.height - GAME_CONFIG.floorHeight - 92
    );
    ctx.fillStyle = "rgba(56, 189, 248, 0.78)";
    ctx.font = "500 13px system-ui, -apple-system, sans-serif";
    ctx.fillText(
      LEVEL_CONFIGS[1].hint,
      GAME_CONFIG.width / 2,
      GAME_CONFIG.height - GAME_CONFIG.floorHeight - 70
    );
    ctx.restore();
  }

  drawCannon();
}

/**
 * Shared Game Over trigger used by both miss limit and countdown timer expiry.
 */
function triggerGameOver(reasonText) {
  const eyebrow = gameOverScreenEl?.querySelector(".menu-eyebrow");
  if (eyebrow) eyebrow.textContent = reasonText;
  if (finalScoreEl) finalScoreEl.textContent = gameState.score;
  if (finalBestScoreEl) finalBestScoreEl.textContent = gameState.bestScore;
  if (finalLevelEl) finalLevelEl.textContent = gameState.level;
  setActiveScreen("gameover");
}

/**
 * Phase 18: Updates the countdown timer readout on the HUD.
 */
function updateTimerHUD() {
  if (!timerEl) return;
  if (gameState.timeRemaining === null) {
    timerEl.textContent = "--";
    timerEl.classList.remove("urgent");
    return;
  }
  const seconds = Math.ceil(gameState.timeRemaining);
  timerEl.textContent = `${seconds}s`;
  timerEl.classList.toggle("urgent", seconds <= 10);
}

/**
 * Phase 13: Handles a target escaping past the bottom deck.
 * Increments miss counter, updates HUD, and triggers Game Over at maxMisses.
 */
function handleMissedTarget(x, y) {
  gameState.misses += 1;
  playMissSound();
  spawnFloatingText(x, y, "MISSED!", "#f43f5e");
  spawnParticles(x, y, "#f43f5e", 8, 95);
  updateHUD();

  if (gameState.misses >= gameState.maxMisses) {
    triggerGameOver("MISS LIMIT REACHED");
  }
}

/**
 * Resets active round state for a fresh game while preserving bestScore.
 * Pass a level (1 or 2+) to restart that specific level cleanly.
 */
function resetGame(targetLevel = 1) {
  gameState.score = 0;
  gameState.level = targetLevel;
  gameState.misses = 0;
  gameState.timeRemaining = targetLevel >= 2 ? gameState.timeLimit : null;
  gameState.lives = gameState.maxLives;

  targets.length = 0;
  projectiles.length = 0;
  particles.length = 0;
  floatingTexts.length = 0;
  stageShiftTime = 0;
  targetSpawnTimer = targetLevel === 1 ? 1.6 : 1.0;

  cannon.x = GAME_CONFIG.width / 2;
  cannon.fireTimer = 0;
  cannon.recoil = 0;
  cannon.muzzleFlash = 0;
  selectColor(3); // Reset selected shooting color to default Cyan
  clampCannonToBounds();

  updateHUD();
}

/**
 * Shows one menu screen overlay and hides the others.
 * Pass null to hide all overlays (active gameplay).
 */
function setActiveScreen(screen) {
  mainMenuEl?.classList.toggle("hidden", screen !== "menu");
  instructionsModalEl?.classList.toggle("hidden", screen !== "instructions");
  exitScreenEl?.classList.toggle("hidden", screen !== "exit");
  gameOverScreenEl?.classList.toggle("hidden", screen !== "gameover");
  levelCompleteScreenEl?.classList.toggle("hidden", screen !== "levelcomplete");
  victoryScreenEl?.classList.toggle("hidden", screen !== "victory");

  gameState.isRunning = screen === null;

  if (gameState.isRunning) {
    startMusic();
  } else {
    stopMusic();
    input.left = false;
    input.right = false;
    input.fire = false;
  }

  if (startBtn) {
    startBtn.textContent = gameState.isRunning ? "MENU" : "PLAY";
  }

  if (statusTextEl) {
    if (screen === "menu") {
      statusTextEl.textContent = "Choose PLAY to start • INSTRUCTIONS for controls";
    } else if (screen === "instructions") {
      statusTextEl.textContent = "Review controls and press BACK when ready";
    } else if (screen === "exit") {
      statusTextEl.textContent = "Game exited — return to menu anytime";
    } else if (screen === "gameover") {
      statusTextEl.textContent = `Game Over — ${gameState.misses}/${gameState.maxMisses} misses reached`;
    } else if (screen === "levelcomplete") {
      statusTextEl.textContent = "Level 1 Complete! Click NEXT LEVEL to continue";
    } else if (screen === "victory") {
      statusTextEl.textContent = "Victory! You cleared Color Cannon!";
    } else {
      statusTextEl.textContent = "Move: Arrow / A-D • Shoot: Spacebar • Color: 1-5 / Q-E";
    }
  }

  render();
}

/**
 * Updates HUD elements from the current game state.
 */
function updateHUD() {
  if (scoreEl) scoreEl.textContent = gameState.score;
  if (bestScoreEl) bestScoreEl.textContent = gameState.bestScore;
  if (levelEl) levelEl.textContent = gameState.level;
  if (missesEl) missesEl.textContent = `${gameState.misses}/${gameState.maxMisses}`;
  updateTimerHUD();

  if (livesEl) {
    const dots = livesEl.querySelectorAll(".life-dot");
    dots.forEach((dot, idx) => {
      dot.classList.toggle("active", idx < gameState.lives);
    });
  }
}

/**
 * Initializes the arcade workspace and menu interactions.
 */
function init() {
  configureCanvas();
  buildColorPalette();
  updateHUD();
  setActiveScreen("menu");

  window.addEventListener("resize", () => {
    configureCanvas();
    render();
  });

  menuPlayBtn?.addEventListener("click", () => {
    resetGame();
    setActiveScreen(null);
  });
  menuInstructionsBtn?.addEventListener("click", () => setActiveScreen("instructions"));
  closeInstructionsBtn?.addEventListener("click", () => setActiveScreen("menu"));
  menuExitBtn?.addEventListener("click", () => setActiveScreen("exit"));
  returnMenuBtn?.addEventListener("click", () => setActiveScreen("menu"));
  nextLevelBtn?.addEventListener("click", () => {
    gameState.level = Math.max(2, gameState.level + 1);
    gameState.timeRemaining = gameState.timeLimit; // Start fixed 60s countdown for Level 2+
    saveProgress();
    targets.length = 0;
    projectiles.length = 0;
    targetSpawnTimer = 1.0;
    updateHUD();
    setActiveScreen(null);
  });
  lcMenuBtn?.addEventListener("click", () => {
    resetGame();
    setActiveScreen("menu");
  });
  winRestartBtn?.addEventListener("click", () => {
    resetGame();
    setActiveScreen(null);
  });
  winMenuBtn?.addEventListener("click", () => {
    resetGame();
    setActiveScreen("menu");
  });
  retryBtn?.addEventListener("click", () => {
    resetGame();
    setActiveScreen(null);
  });
  gameOverMenuBtn?.addEventListener("click", () => {
    resetGame();
    setActiveScreen("menu");
  });

  muteBtn?.addEventListener("click", () => {
    isMuted = !isMuted;
    muteBtn.textContent = isMuted ? "SFX: OFF" : "SFX: ON";
    muteBtn.classList.toggle("muted", isMuted);
    if (isMuted) {
      stopMusic();
    } else if (gameState.isRunning) {
      startMusic();
    }
  });

  footerRestartBtn?.addEventListener("click", () => {
    const levelToRestart = gameState.level >= 2 ? 2 : 1;
    resetGame(levelToRestart);
    setActiveScreen(null);
  });

  startBtn?.addEventListener("click", () => {
    if (gameState.isRunning) {
      setActiveScreen("menu");
    } else {
      resetGame();
      setActiveScreen(null);
    }
  });

  window.addEventListener("keydown", (event) => handleKeyChange(event, true));
  window.addEventListener("keyup", (event) => handleKeyChange(event, false));
  window.addEventListener("blur", () => {
    input.left = false;
    input.right = false;
    input.fire = false;
  });

  if (animationFrameId) cancelAnimationFrame(animationFrameId);
  lastFrameTime = 0;
  animationFrameId = requestAnimationFrame(gameLoop);
}

init();
