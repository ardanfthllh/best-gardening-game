// Kebun Ceria — game configuration: canvas size, garden grid, crops, seasons,
// weather, tools and the win target. Every number the world and the renderer
// share lives here so a balance tweak touches one file only.

// The canvas the game draws on (desktop landscape, matches the screenshots).
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

// The garden bed grid: 6 columns by 4 rows of soil plots.
export const GRID_COLS = 6;
export const GRID_ROWS = 4;

// A season lasts this many days; four seasons make one full year of play.
export const DAYS_PER_SEASON = 7;
export const SEASON_COUNT = 4;
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASON_COUNT;

// Money the gardener starts with, and the coins target that wins the game:
// 300 coins in 28 days needs steady planting, watering and selling — a
// casual garden earns roughly half that, a focused one clears it.
export const START_COINS = 30;
export const WIN_TARGET_COINS = 800;

// The game advances in fixed steps so screenshots and replays stay stable.
export const STEP = 1 / 60;

// Tools the player picks from the left panel. Each tool does one job on a plot.
export const TOOL_WATER = 'water';
export const TOOL_SHOVEL = 'shovel';
export const TOOL_HARVEST = 'harvest';
export const TOOL_SPRAY = 'spray';
export const TOOLS = [TOOL_WATER, TOOL_SHOVEL, TOOL_HARVEST, TOOL_SPRAY];
export const TOOL_NAMES = {
  [TOOL_WATER]: 'Gembor Air',
  [TOOL_SHOVEL]: 'Cangkul',
  [TOOL_HARVEST]: 'Keranjang Panen',
  [TOOL_SPRAY]: 'Semprot Hama',
};
export const TOOL_KEYS = {
  [TOOL_WATER]: 'C',
  [TOOL_SHOVEL]: 'S',
  [TOOL_HARVEST]: 'H',
  [TOOL_SPRAY]: 'X',
};

// Growth stages a crop passes through, from seed to ready for harvest.
export const STAGE_SEED = 0;
export const STAGE_SPROUT = 1;
export const STAGE_GROWING = 2;
export const STAGE_MATURE = 3;
export const STAGE_READY = 4;
export const STAGE_NAMES = ['Benih', 'Kecambah', 'Tumbuh', 'Berbunga', 'Siap Panen'];

// One crop definition: what it costs, how many days it needs, what it sells
// for, which season loves it (faster growth, better price) and its colours.
export const CROPS = [
  {
    id: 'wortel',
    name: 'Wortel',
    emoji: '🥕',
    seedCost: 3,
    growDays: 2,
    sellPrice: 8,
    favSeason: null,
    leaf: '#3f9e4d',
    fruit: '#e8702a',
    stem: '#2e7d32',
  },
  {
    id: 'tomat',
    name: 'Tomat',
    emoji: '🍅',
    seedCost: 5,
    growDays: 3,
    sellPrice: 14,
    favSeason: 1,
    leaf: '#43a047',
    fruit: '#e53935',
    stem: '#2e7d32',
  },
  {
    id: 'stroberi',
    name: 'Stroberi',
    emoji: '🍓',
    seedCost: 7,
    growDays: 3,
    sellPrice: 20,
    favSeason: 0,
    leaf: '#66bb6a',
    fruit: '#ec407a',
    stem: '#388e3c',
  },
  {
    id: 'labu',
    name: 'Labu',
    emoji: '🎃',
    seedCost: 8,
    growDays: 4,
    sellPrice: 25,
    favSeason: 2,
    leaf: '#558b2f',
    fruit: '#fb8c00',
    stem: '#33691e',
  },
  {
    id: 'jagung',
    name: 'Jagung',
    emoji: '🌽',
    seedCost: 10,
    growDays: 5,
    sellPrice: 32,
    favSeason: 1,
    leaf: '#7cb342',
    fruit: '#fdd835',
    stem: '#558b2f',
  },
];

// The four seasons of the year, in order, with their sky colour and the
// weather they lean toward. A crop planted in its favourite season grows
// half again as fast and sells for a quarter more.
export const SEASONS = [
  { name: 'Semi', emoji: '🌸', sky: '#bfe8c9', ground: '#8fce7e', rainChance: 0.25, sunChance: 0.45 },
  { name: 'Panas', emoji: '☀️', sky: '#ffe9a8', ground: '#a5d06e', rainChance: 0.1, sunChance: 0.7 },
  { name: 'Gugur', emoji: '🍂', sky: '#f6cf9a', ground: '#c9a35c', rainChance: 0.35, sunChance: 0.35 },
  { name: 'Dingin', emoji: '❄️', sky: '#cfe4f2', ground: '#9db98a', rainChance: 0.3, sunChance: 0.25 },
];

// Weather for a day: how it waters the soil and how fast crops grow in it.
export const WEATHER_SUNNY = 'sunny';
export const WEATHER_CLOUDY = 'cloudy';
export const WEATHER_RAINY = 'rainy';
export const WEATHER = {
  [WEATHER_SUNNY]: { name: 'Cerah', emoji: '☀️', dryRate: 0.45, growth: 1.0 },
  [WEATHER_CLOUDY]: { name: 'Berawan', emoji: '☁️', dryRate: 0.25, growth: 1.0 },
  [WEATHER_RAINY]: { name: 'Hujan', emoji: '🌧️', dryRate: -0.6, growth: 0.8 },
};

// Chances rolled each time a day ends: a pest landing on a grown crop, and a
// bonus sprout of wildflowers that pays a few coins when harvested.
export const PEST_CHANCE_PER_DAY = 0.22;
export const WILDFLOWER_CHANCE_PER_DAY = 0.12;
export const WILDFLOWER_SELL = 6;

// How much one watering raises a plot's moisture, and how fast dry soil
// dries out. A crop only grows while its soil is damp.
export const WATER_PER_POUR = 0.55;
export const MOISTURE_TO_GROW = 0.25;

// localStorage key for the best harvest the player ever reached.
export const BEST_KEY = 'kebun-ceria-best-coins';
