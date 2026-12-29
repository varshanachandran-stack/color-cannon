/**
 * Color Cannon — Phase 2: Single-Screen Arcade Layout & Background
 * Sets up logical canvas dimensions, responsive DPR scaling, and the arcade background.
 */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const bestScoreEl = document.getElementById("bestScore");
const levelEl = document.getElementById("level");
const livesEl = document.getElementById("lives");
const statusTextEl = document.getElementById("statusText");
const startBtn = document.getElementById("startBtn");

// Phase 3: Menu & modal elements
const mainMenuEl = document.getElementById("mainMenu");
const instructionsModalEl = document.getElementById("instructionsModal");
const exitScreenEl = document.getElementById("exitScreen");
const menuPlayBtn = document.getElementById("menuPlayBtn");
const menuInstructionsBtn = document.getElementById("menuInstructionsBtn");
const menuExitBtn = document.getElementById("menuExitBtn");
const closeInstructionsBtn = document.getElementById("closeInstructionsBtn");
const returnMenuBtn = document.getElementById("returnMenuBtn");

// Logical game resolution (4:3 arcade canvas)
const GAME_CONFIG = {
  width: 800,
  height: 600,
  floorHeight: 68,
  gridSize: 40,
  starCount: 55,
};

// Initial game state
const gameState = {
  score: 0,
  bestScore: 0,
  level: 1,
  lives: 3,
  maxLives: 3,
  isRunning: false,
};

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
 * Renders the current canvas frame.
 */
function render() {
  drawBackground();
}

/**
 * Shows one menu screen overlay and hides the others.
 * Pass null to hide all overlays (active gameplay).
 */
function setActiveScreen(screen) {
  mainMenuEl?.classList.toggle("hidden", screen !== "menu");
  instructionsModalEl?.classList.toggle("hidden", screen !== "instructions");
  exitScreenEl?.classList.toggle("hidden", screen !== "exit");

  gameState.isRunning = screen === null;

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
    } else {
      statusTextEl.textContent = "Stage active — aim with mouse or touch • Click to fire";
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
  updateHUD();
  setActiveScreen("menu");

  window.addEventListener("resize", () => {
    configureCanvas();
    render();
  });

  menuPlayBtn?.addEventListener("click", () => setActiveScreen(null));
  menuInstructionsBtn?.addEventListener("click", () => setActiveScreen("instructions"));
  closeInstructionsBtn?.addEventListener("click", () => setActiveScreen("menu"));
  menuExitBtn?.addEventListener("click", () => setActiveScreen("exit"));
  returnMenuBtn?.addEventListener("click", () => setActiveScreen("menu"));

  startBtn?.addEventListener("click", () => {
    setActiveScreen(gameState.isRunning ? "menu" : null);
  });
}

init();
