// Golden Acre Farm — tuning and content tables.
// Every number that shapes the game lives here so balance can change in one place.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// The field grid. Expansions add rows, never columns.
export const FIELD_COLS = 12;
export const FIELD_ROWS_START = 6;
export const FIELD_ROWS_MAX = 10;
export const TILE = 52;
export const FIELD_X = 48;
export const FIELD_Y = 96;

// A full in-game day lasts this many real seconds before night falls.
export const DAY_LENGTH_SEC = 75;
export const DAYS_PER_SEASON = 10;

export const SEASONS = [
  { name: "Spring", tint: "#7ec850", grass: "#69b34c", sky: "#bfe8ff", leaf: "#5da83f" },
  { name: "Summer", tint: "#ffd94d", grass: "#4da63a", sky: "#a8dcff", leaf: "#3f8f33" },
  { name: "Autumn", tint: "#ff9a3d", grass: "#a8893f", sky: "#ffd9a8", leaf: "#c07a2a" },
  { name: "Winter", tint: "#cfe8ff", grass: "#8fae7e", sky: "#dfeefc", leaf: "#7d9b6d" },
];

// Five crops. growthNights = watered nights from planting to ripe.
// buy = seed price, sell = harvest price. stageColors drive the plant drawings.
export const CROPS = {
  wheat: {
    name: "Wheat", buy: 5, sell: 10, growthNights: 2,
    seedColor: "#e8c86a", sprout: "#7cc24a", mid: "#a8c94a", ripe: "#e8b93a",
  },
  carrot: {
    name: "Carrot", buy: 8, sell: 18, growthNights: 3,
    seedColor: "#e8a86a", sprout: "#58b368", mid: "#3f9e57", ripe: "#e87a2a",
  },
  tomato: {
    name: "Tomato", buy: 12, sell: 28, growthNights: 3,
    seedColor: "#d96a5a", sprout: "#4da85e", mid: "#2f8f4a", ripe: "#d9382a",
  },
  pumpkin: {
    name: "Pumpkin", buy: 15, sell: 42, growthNights: 4,
    seedColor: "#e8b25a", sprout: "#5da83f", mid: "#3f8f33", ripe: "#e87a1a",
  },
  sunflower: {
    name: "Sunflower", buy: 20, sell: 50, growthNights: 4,
    seedColor: "#d8c25a", sprout: "#6ab84a", mid: "#4a9e3f", ripe: "#f2c21a",
  },
};
export const CROP_ORDER = ["wheat", "carrot", "tomato", "pumpkin", "sunflower"];

export const FERTILIZER_PRICE = 25;
export const EXPANSIONS = [120, 260]; // coins to add +2 rows, twice

export const START_COINS = 60;
export const START_SEEDS = { wheat: 4, carrot: 2, tomato: 1, pumpkin: 0, sunflower: 0 };
export const START_HARVEST = { wheat: 0, carrot: 0, tomato: 0, pumpkin: 0, sunflower: 0 };

// Tools: 1 hoe, 2 plant, 3 water, 4 harvest, 5 fertilizer.
export const TOOLS = [
  { id: "hoe", key: "1", label: "Hoe", hint: "Till grass into soil" },
  { id: "plant", key: "2", label: "Plant", hint: "Sow the selected seed" },
  { id: "water", key: "3", label: "Water", hint: "Water tilled soil" },
  { id: "harvest", key: "4", label: "Harvest", hint: "Pick ripe crops" },
  { id: "fertilizer", key: "5", label: "Feed", hint: "Feed a crop +1 night" },
];

// Weather roll for a new day: sunny most days, rain waters everything.
export const WEATHER_TABLE = [
  { id: "sunny", weight: 0.6, label: "Sunny" },
  { id: "cloudy", weight: 0.25, label: "Cloudy" },
  { id: "rainy", weight: 0.15, label: "Rainy" },
];

// Deterministic random numbers (decor, chicken walks, screenshot scenes).
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
