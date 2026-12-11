// Golden Acre Farm — game state, rules and the day loop.
// Everything the player can do to the farm lives here; rendering only reads it.

import {
  FIELD_COLS, FIELD_ROWS_START, FIELD_ROWS_MAX, TILE, FIELD_X, FIELD_Y,
  DAY_LENGTH_SEC, DAYS_PER_SEASON, SEASONS, CROPS, CROP_ORDER,
  FERTILIZER_PRICE, EXPANSIONS, START_COINS, START_SEEDS, START_HARVEST,
  WEATHER_TABLE, mulberry32,
} from "./config.js";
import { sfx } from "./audio.js";

export const HARVEST_GOAL = 40;
export const GOAL_REWARD = 100;

export function seasonOf(day) {
  const index = Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length;
  const dayInSeason = ((day - 1) % DAYS_PER_SEASON) + 1;
  return { index, name: SEASONS[index].name, dayInSeason, season: SEASONS[index] };
}

function rollWeather(rng) {
  let roll = rng();
  for (const w of WEATHER_TABLE) {
    if (roll < w.weight) return w.id;
    roll -= w.weight;
  }
  return "sunny";
}

function blankTile() {
  return { tilled: false, wet: false, crop: null };
}

export function createWorld(seed = 20261210) {
  const rng = mulberry32(seed);
  const tiles = [];
  for (let i = 0; i < FIELD_COLS * FIELD_ROWS_START; i++) tiles.push(blankTile());
  const world = {
    rng,
    day: 1,
    timeOfDay: 0.3, // late morning: good light for the first day
    weather: "sunny",
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: { ...START_HARVEST },
    fertilizer: 0,
    rows: FIELD_ROWS_START,
    expansions: 0,
    tiles,
    farmer: {
      x: FIELD_X + FIELD_COLS * TILE / 2,
      y: FIELD_Y + FIELD_ROWS_START * TILE + 46,
      dir: 1, moving: false, swing: 0, swingTool: "hoe",
    },
    selectedTool: "hoe",
    selectedSeed: "wheat",
    chicken: { x: 1050, y: 520, tx: 1050, ty: 520, peck: 0, dir: 1 },
    butterflies: [
      { x: 300, y: 180, phase: 0, speed: 0.6 },
      { x: 500, y: 240, phase: 2.1, speed: 0.45 },
      { x: 180, y: 320, phase: 4.0, speed: 0.5 },
    ],
    rainDrops: [],
    mode: "title",
    nightLatch: false,
    fade: 0, // sleep fade 0..1
    fadeDir: 0,
    message: "",
    messageT: 0,
    stats: { planted: 0, harvested: 0, earned: 0, watered: 0 },
    goalDone: false,
    shopScroll: 0,
    mutedNote: false,
  };
  for (let i = 0; i < 90; i++) {
    world.rainDrops.push({ x: rng() * 1280, y: rng() * 720, speed: 420 + rng() * 240 });
  }
  return world;
}

export function tileIndex(world, col, row) {
  if (col < 0 || col >= FIELD_COLS || row < 0 || row >= world.rows) return -1;
  return row * FIELD_COLS + col;
}

export function tileAtPixel(world, px, py) {
  const col = Math.floor((px - FIELD_X) / TILE);
  const row = Math.floor((py - FIELD_Y) / TILE);
  const idx = tileIndex(world, col, row);
  return idx === -1 ? null : { col, row, tile: world.tiles[idx] };
}

export function farmerTile(world) {
  return tileAtPixel(world, world.farmer.x, world.farmer.y - 6);
}

export function isRipe(tile) {
  return tile.crop !== null && tile.crop.growth >= CROPS[tile.crop.type].growthNights;
}

export function cropDrawStage(tile) {
  if (!tile.crop) return -1;
  const need = CROPS[tile.crop.type].growthNights;
  if (tile.crop.growth >= need) return 3;
  if (tile.crop.growth <= 0) return 0;
  return tile.crop.growth === 1 ? 1 : 2;
}

function toast(world, text) {
  world.message = text;
  world.messageT = 3;
}

function checkGoal(world) {
  if (!world.goalDone && world.stats.harvested >= HARVEST_GOAL) {
    world.goalDone = true;
    world.coins += GOAL_REWARD;
    toast(world, `Harvest goal reached! +${GOAL_REWARD} coins`);
    sfx.coin();
  }
}

// --- Player actions on a tile. Each returns true when it did something. ---

export function useToolOn(world, col, row) {
  const idx = tileIndex(world, col, row);
  if (idx === -1) return false;
  const tile = world.tiles[idx];
  const tool = world.selectedTool;
  const f = world.farmer;
  f.swing = 0.28;
  f.swingTool = tool;
  f.dir = (FIELD_X + col * TILE + TILE / 2) >= f.x ? 1 : -1;

  if (tool === "hoe") {
    if (tile.tilled) { sfx.error(); toast(world, "Already tilled"); return false; }
    if (tile.crop) { sfx.error(); return false; }
    tile.tilled = true;
    sfx.till();
    return true;
  }
  if (tool === "plant") {
    if (!tile.tilled || tile.crop) { sfx.error(); toast(world, tile.crop ? "Something grows here" : "Till the soil first"); return false; }
    const type = world.selectedSeed;
    if (world.seeds[type] <= 0) { sfx.error(); toast(world, `No ${CROPS[type].name} seeds — buy some at the shop (B)`); return false; }
    world.seeds[type]--;
    tile.crop = { type, growth: 0 };
    world.stats.planted++;
    sfx.plant();
    return true;
  }
  if (tool === "water") {
    if (!tile.tilled) { sfx.error(); toast(world, "Nothing to water here"); return false; }
    if (tile.wet) { sfx.error(); toast(world, "Already watered"); return false; }
    tile.wet = true;
    world.stats.watered++;
    sfx.water();
    return true;
  }
  if (tool === "harvest") {
    if (!tile.crop || !isRipe(tile)) { sfx.error(); toast(world, tile.crop ? "Not ripe yet — water it and sleep" : "Nothing to harvest"); return false; }
    const type = tile.crop.type;
    world.harvest[type]++;
    world.stats.harvested++;
    tile.crop = null;
    tile.wet = false;
    sfx.harvest();
    checkGoal(world);
    return true;
  }
  if (tool === "fertilizer") {
    if (!tile.crop || isRipe(tile)) { sfx.error(); toast(world, tile.crop ? "Already ripe" : "Feed a growing crop"); return false; }
    if (world.fertilizer <= 0) { sfx.error(); toast(world, "No fertilizer — buy some at the shop (B)"); return false; }
    world.fertilizer--;
    tile.crop.growth = Math.min(tile.crop.growth + 1, CROPS[tile.crop.type].growthNights);
    sfx.feed();
    return true;
  }
  return false;
}

// --- Shop ---

export function buySeed(world, type) {
  const price = CROPS[type].buy;
  if (world.coins < price) { sfx.error(); toast(world, "Not enough coins"); return false; }
  world.coins -= price;
  world.seeds[type]++;
  world.selectedSeed = type;
  sfx.coin();
  return true;
}

export function buyFertilizer(world) {
  if (world.coins < FERTILIZER_PRICE) { sfx.error(); toast(world, "Not enough coins"); return false; }
  world.coins -= FERTILIZER_PRICE;
  world.fertilizer++;
  sfx.coin();
  return true;
}

export function buyExpansion(world) {
  if (world.expansions >= EXPANSIONS.length) { sfx.error(); toast(world, "The farm is as big as it gets"); return false; }
  const price = EXPANSIONS[world.expansions];
  if (world.coins < price) { sfx.error(); toast(world, `Need ${price} coins to clear more land`); return false; }
  world.coins -= price;
  world.expansions++;
  world.rows += 2;
  for (let i = 0; i < FIELD_COLS * 2; i++) world.tiles.push(blankTile());
  sfx.coin();
  toast(world, "New land cleared! Two more rows to farm");
  return true;
}

export function sellHarvest(world, type) {
  const count = world.harvest[type];
  if (count <= 0) { sfx.error(); toast(world, `No ${CROPS[type].name} to sell`); return false; }
  const gain = count * CROPS[type].sell;
  world.harvest[type] = 0;
  world.coins += gain;
  world.stats.earned += gain;
  sfx.coin();
  toast(world, `Sold ${count} ${CROPS[type].name} for ${gain} coins`);
  return true;
}

export function sellAllHarvest(world) {
  let gain = 0;
  for (const type of CROP_ORDER) {
    gain += world.harvest[type] * CROPS[type].sell;
    world.harvest[type] = 0;
  }
  if (gain <= 0) { sfx.error(); toast(world, "Nothing harvested to sell yet"); return false; }
  world.coins += gain;
  world.stats.earned += gain;
  sfx.coin();
  toast(world, `Sold the whole harvest for ${gain} coins`);
  return true;
}

// --- Days, weather, sleep ---

export function startSleep(world) {
  if (world.mode !== "play" || world.fadeDir !== 0) return;
  world.fadeDir = 1;
  sfx.sleep();
}

export function advanceDay(world) {
  // Crops on watered soil grow one night; rain counts as watering.
  for (const tile of world.tiles) {
    if (tile.crop && tile.wet) {
      const need = CROPS[tile.crop.type].growthNights;
      tile.crop.growth = Math.min(tile.crop.growth + 1, need);
    }
    tile.wet = false;
  }
  world.day++;
  world.timeOfDay = 0.12;
  world.nightLatch = false;
  world.weather = rollWeather(world.rng);
  if (world.weather === "rainy") {
    for (const tile of world.tiles) if (tile.tilled) tile.wet = true;
    toast(world, "Rain today — the soil is watered for free");
    sfx.rain();
  }
}

export function updateWorld(world, dt, move) {
  // Day clock runs only while playing.
  if (world.mode === "play") {
    world.timeOfDay += dt / DAY_LENGTH_SEC;
    if (world.timeOfDay >= 1 && !world.nightLatch) {
      world.nightLatch = true;
      toast(world, "It is late — press N or visit the house to sleep");
    }
    if (world.timeOfDay > 1.18) startSleep(world);
  }
  if (world.messageT > 0) {
    world.messageT -= dt;
    if (world.messageT <= 0) world.message = "";
  }

  // Sleep fade: out, change the day, back in.
  if (world.fadeDir === 1) {
    world.fade = Math.min(1, world.fade + dt * 1.6);
    if (world.fade >= 1) {
      advanceDay(world);
      world.fadeDir = -1;
    }
  } else if (world.fadeDir === -1) {
    world.fade = Math.max(0, world.fade - dt * 1.6);
    if (world.fade <= 0) world.fadeDir = 0;
  }

  // Farmer movement.
  const f = world.farmer;
  if (f.swing > 0) f.swing -= dt;
  const speed = 195;
  let mx = 0, my = 0;
  if (move.left) mx -= 1;
  if (move.right) mx += 1;
  if (move.up) my -= 1;
  if (move.down) my += 1;
  if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my);
    f.x += (mx / len) * speed * dt;
    f.y += (my / len) * speed * dt;
    f.dir = mx !== 0 ? Math.sign(mx) : f.dir;
    f.moving = true;
  } else {
    f.moving = false;
  }
  const minX = FIELD_X - 24, maxX = FIELD_X + FIELD_COLS * TILE + 24;
  const minY = FIELD_Y - 34, maxY = FIELD_Y + world.rows * TILE + 58;
  f.x = Math.max(minX, Math.min(maxX, f.x));
  f.y = Math.max(minY, Math.min(maxY, f.y));

  // Chicken wanders the yard, pecks now and then.
  const c = world.chicken;
  if (c.peck > 0) {
    c.peck -= dt;
  } else {
    const dx = c.tx - c.x, dy = c.ty - c.y;
    const d = Math.hypot(dx, dy);
    if (d < 6) {
      if (world.rng() < 0.3) {
        c.peck = 0.9;
        if (world.rng() < 0.25) sfx.chicken();
      } else {
        c.tx = 900 + world.rng() * 300;
        c.ty = 430 + world.rng() * 150;
      }
    } else {
      c.x += (dx / d) * 34 * dt;
      c.y += (dy / d) * 34 * dt;
      c.dir = dx >= 0 ? 1 : -1;
    }
  }

  // Butterflies drift over the field in the warm seasons.
  const s = seasonOf(world.day);
  for (const b of world.butterflies) {
    b.phase += dt * b.speed;
    b.x += Math.sin(b.phase * 0.9) * 22 * dt;
    b.y += Math.cos(b.phase * 0.7) * 14 * dt;
    if (b.x < 60) b.x = 60;
    if (b.x > 660) b.x = 660;
    if (b.y < 110) b.y = 110;
    if (b.y > 460) b.y = 460;
  }
  world.butterflySeason = s.index === 0 || s.index === 1;

  // Rain falls while it rains.
  if (world.weather === "rainy") {
    for (const drop of world.rainDrops) {
      drop.y += drop.speed * dt;
      drop.x -= drop.speed * 0.18 * dt;
      if (drop.y > 720) { drop.y = -12; drop.x = world.rng() * 1400; }
      if (drop.x < -20) drop.x = 1280 + world.rng() * 100;
    }
  }
}
