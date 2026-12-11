// Golden Acre Farm — entry point: the frame loop and the wiring between
// keyboard and mouse input, the world rules and the renderer.

import { VIEW_W, VIEW_H, CROP_ORDER, TOOLS } from "./config.js";
import {
  createWorld, updateWorld, useToolOn, farmerTile, tileAtPixel, startSleep,
  buySeed, buyFertilizer, buyExpansion, sellHarvest, sellAllHarvest,
} from "./world.js";
import { createInput } from "./input.js";
import {
  drawGame, TOOL_SLOTS, SEED_SLOTS, HARVEST_SLOTS, SELL_ALL_RECT,
  HOUSE_RECT, STALL_RECT, shopHitRects,
} from "./render.js";
import { applyShot, SHOT_NAMES } from "./shots.js";
import { ensureAudio, toggleMute, sfx } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get("seed"));
const world = createWorld(Number.isFinite(seedParam) ? seedParam : 20261210);
const input = createInput(canvas);

const shot = params.get("shot");
if (shot && SHOT_NAMES.includes(shot)) applyShot(world, shot);

// For headless play-tests: the test driver reads and drives the game here.
window.GAME = { world, input };

function inside(p, r) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

function startGame() {
  if (world.mode !== "title") return;
  ensureAudio();
  world.mode = "play";
  sfx.click();
}

function handleClick(p) {
  ensureAudio();
  if (world.mode === "title") { startGame(); return; }
  if (world.mode === "paused") return;

  if (world.mode === "shop") {
    for (const hit of shopHitRects(world)) {
      if (!inside(p, hit.rect)) continue;
      if (hit.kind === "close") { world.mode = "play"; sfx.click(); }
      else if (hit.kind === "buySeed") buySeed(world, hit.type);
      else if (hit.kind === "buyFertilizer") buyFertilizer(world);
      else if (hit.kind === "buyExpansion") buyExpansion(world);
      else if (hit.kind === "sell") sellHarvest(world, hit.type);
      return;
    }
    return;
  }

  if (world.mode === "help") { world.mode = "play"; sfx.click(); return; }
  if (world.mode !== "play") return;

  for (const slot of TOOL_SLOTS) {
    if (inside(p, slot)) { world.selectedTool = slot.tool.id; sfx.click(); return; }
  }
  for (const slot of SEED_SLOTS) {
    if (inside(p, slot)) {
      world.selectedSeed = slot.type;
      world.selectedTool = "plant";
      sfx.click();
      return;
    }
  }
  for (const slot of HARVEST_SLOTS) {
    if (inside(p, slot)) { sellHarvest(world, slot.type); return; }
  }
  if (inside(p, SELL_ALL_RECT)) { sellAllHarvest(world); return; }
  if (inside(p, HOUSE_RECT)) { startSleep(world); return; }
  if (inside(p, STALL_RECT)) { world.mode = "shop"; sfx.click(); return; }

  const hit = tileAtPixel(world, p.x, p.y);
  if (hit) useToolOn(world, hit.col, hit.row);
}

function cycleSeed(dir) {
  const idx = CROP_ORDER.indexOf(world.selectedSeed);
  const next = CROP_ORDER[(idx + dir + CROP_ORDER.length) % CROP_ORDER.length];
  world.selectedSeed = next;
  world.selectedTool = "plant";
  sfx.click();
}

function handleKeys() {
  if (input.pressed.size === 0) return;
  ensureAudio();
  const was = (code) => input.wasPressed(code);

  if (was("Enter") || was("Space")) {
    if (world.mode === "title") { startGame(); return; }
  }
  if (world.mode !== "play") {
    if (was("Escape")) {
      if (world.mode === "shop" || world.mode === "help") world.mode = "play";
      else if (world.mode === "paused") world.mode = "play";
    }
    if (was("KeyH") && world.mode === "help") world.mode = "play";
    return;
  }

  for (let i = 0; i < TOOLS.length; i++) {
    if (was("Digit" + (i + 1))) { world.selectedTool = TOOLS[i].id; sfx.click(); }
  }
  if (was("KeyQ")) cycleSeed(-1);
  if (was("KeyE")) cycleSeed(1);
  if (was("KeyB")) { world.mode = "shop"; sfx.click(); }
  if (was("KeyN")) startSleep(world);
  if (was("KeyH")) { world.mode = "help"; sfx.click(); }
  if (was("KeyM")) toggleMute();
  if (was("Escape")) { world.mode = "paused"; sfx.click(); }
  if (was("Space")) {
    const tile = farmerTile(world);
    if (tile) useToolOn(world, tile.col, tile.row);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleKeys();
  while (input.clicks.length > 0) handleClick(input.clicks.shift());
  updateWorld(world, dt, input.move);
  drawGame(ctx, world, input, now / 1000);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
