/**
 * Color Cannon — Phase 1: Project Setup
 * Initializes the HTML5 Canvas and prepares the base game workspace.
 */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const levelEl = document.getElementById("level");
const statusTextEl = document.getElementById("statusText");

// Base game configuration
const GAME_CONFIG = {
  width: canvas.width,
  height: canvas.height,
  backgroundColor: "#0b1120",
  gridColor: "rgba(148, 163, 184, 0.08)",
  gridSize: 40,
};

// Initial game state placeholder
const gameState = {
  score: 0,
  level: 1,
  isRunning: false,
};

/**
 * Draws a subtle background grid inside the canvas workspace.
 */
function drawBackground() {
  ctx.fillStyle = GAME_CONFIG.backgroundColor;
  ctx.fillRect(0, 0, GAME_CONFIG.width, GAME_CONFIG.height);

  ctx.strokeStyle = GAME_CONFIG.gridColor;
  ctx.lineWidth = 1;

  for (let x = GAME_CONFIG.gridSize; x < GAME_CONFIG.width; x += GAME_CONFIG.gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, GAME_CONFIG.height);
    ctx.stroke();
  }

  for (let y = GAME_CONFIG.gridSize; y < GAME_CONFIG.height; y += GAME_CONFIG.gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(GAME_CONFIG.width, y);
    ctx.stroke();
  }
}

/**
 * Draws an initial placeholder to verify the canvas renders correctly.
 */
function drawPlaceholder() {
  const centerX = GAME_CONFIG.width / 2;
  const centerY = GAME_CONFIG.height / 2;

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 36px system-ui, -apple-system, sans-serif";
  ctx.fillText("Color Cannon", centerX, centerY - 20);

  ctx.fillStyle = "#38bdf8";
  ctx.font = "18px system-ui, -apple-system, sans-serif";
  ctx.fillText("Canvas workspace ready for Phase 2", centerX, centerY + 20);

  // Subtle floor indicator where the cannon will sit
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, GAME_CONFIG.height - 48, GAME_CONFIG.width, 48);
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, GAME_CONFIG.height - 48);
  ctx.lineTo(GAME_CONFIG.width, GAME_CONFIG.height - 48);
  ctx.stroke();
}

/**
 * Renders the current frame.
 */
function render() {
  drawBackground();
  drawPlaceholder();
}

/**
 * Updates HUD elements from the current game state.
 */
function updateHUD() {
  if (scoreEl) scoreEl.textContent = gameState.score;
  if (levelEl) levelEl.textContent = gameState.level;
}

/**
 * Initializes the game workspace.
 */
function init() {
  updateHUD();
  render();
  if (statusTextEl) {
    statusTextEl.textContent = "Phase 1 Complete — Ready to build game mechanics";
  }
}

init();
