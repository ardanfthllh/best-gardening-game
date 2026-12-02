// The garden world: plots, crops, water, pests, days, seasons, weather and
// money. Everything the player can do to a plot goes through here, and every
// day-end runs the same growth rules, so the game and its screenshots agree.

// Events the step function can report back to the main loop.
export const EVENT_NONE = 0;
export const EVENT_DAY_DONE = 1;
export const EVENT_GAME_OVER = 2;
export const EVENT_WIN = 4;

import {
  CROPS,
  DAYS_PER_SEASON,
  GRID_COLS,
  GRID_ROWS,
  MOISTURE_TO_GROW,
  PEST_CHANCE_PER_DAY,
  SEASON_COUNT,
  SEASONS,
  START_COINS,
  TOTAL_DAYS,
  WATER_PER_POUR,
  WEATHER,
  WEATHER_CLOUDY,
  WEATHER_RAINY,
  WEATHER_SUNNY,
  WILDFLOWER_CHANCE_PER_DAY,
  WILDFLOWER_SELL,
  WIN_TARGET_COINS,
} from './config.js';
import { chance, intBetween, pickOne } from './random.js';

/** Look a crop up by id; null when the id is not a crop. */
export function cropById(id) {
  for (const crop of CROPS) if (crop.id === id) return crop;
  return null;
}

/** The season index (0..3) a day number (1-based) falls in. */
export function seasonOf(day) {
  return Math.min(SEASON_COUNT - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

/** The day inside its season, 1-based. */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** Growth multiplier for a crop on a given day: 1.5 in its favourite season. */
export function seasonGrowth(crop, day) {
  return crop.favSeason === seasonOf(day) ? 1.5 : 1.0;
}

/** Sell price of one harvested crop on a given day, with the season bonus. */
export function sellPriceOf(crop, day) {
  const bonus = crop.favSeason === seasonOf(day) ? 1.25 : 1.0;
  return Math.round(crop.sellPrice * bonus);
}

/** A fresh empty plot: untilled, dry, no crop, no pest. */
function freshPlot() {
  return { tilled: false, crop: null, growth: 0, moisture: 0, pest: false, wildflower: false };
}

/** Build a brand-new garden world from a seeded random generator. */
export function createWorld(random) {
  const state = {
    day: 1,
    coins: START_COINS,
    earned: 0,
    harvested: 0,
    planted: 0,
    watered: 0,
    weather: WEATHER_SUNNY,
    plots: [],
    harvest: {},
    log: [],
    over: false,
    won: false,
    dayJustEnded: false,
  };
  for (let index = 0; index < GRID_COLS * GRID_ROWS; index += 1) state.plots.push(freshPlot());
  for (const crop of CROPS) state.harvest[crop.id] = 0;
  state.harvest.wildflower = 0;

  /** Remember a short message for the log panel (newest first, at most 5). */
  function note(message) {
    state.log.unshift(`Hari ${state.day}: ${message}`);
    if (state.log.length > 5) state.log.length = 5;
  }

  /** Roll today's weather from the current season's leanings. */
  function rollWeather() {
    const season = SEASONS[seasonOf(state.day)];
    const roll = random();
    if (roll < season.rainChance) return WEATHER_RAINY;
    if (roll < season.rainChance + season.sunChance) return WEATHER_SUNNY;
    return WEATHER_CLOUDY;
  }

  /** The plot at column `col`, row `row`, or null outside the grid. */
  function plotAt(col, row) {
    if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return null;
    return state.plots[row * GRID_COLS + col];
  }

  /** Till an untilled plot so it can take a seed. Tilling also clears any
   * pest hiding in the grass, so a fresh bed starts clean. Returns a message or null. */
  function till(plot) {
    if (plot.tilled) return 'Sudah dicangkul.';
    plot.tilled = true;
    plot.moisture = 0.3;
    plot.pest = false;
    note('Bedengan dicangkul, siap ditanami.');
    return null;
  }

  /** Plant `cropId` on a tilled empty plot, paying its seed cost. */
  function plant(plot, cropId) {
    const crop = cropById(cropId);
    if (!crop) return 'Benih tidak dikenal.';
    if (!plot.tilled) return 'Cangkul dulu bedengannya.';
    if (plot.crop || plot.wildflower) return 'Bedengan sudah ada tanamannya.';
    if (state.coins < crop.seedCost) return `Koin kurang: benih ${crop.name} butuh ${crop.seedCost}.`;
    state.coins -= crop.seedCost;
    plot.crop = crop.id;
    plot.growth = 0;
    state.planted += 1;
    note(`Menanam ${crop.name} (${crop.seedCost} koin).`);
    return null;
  }

  /** Pour water on a plot: raises moisture, never above full. */
  function water(plot) {
    if (!plot.tilled) return 'Cangkul dulu bedengannya.';
    if (plot.moisture >= 0.99) return 'Tanahnya sudah basah.';
    plot.moisture = Math.min(1, plot.moisture + WATER_PER_POUR);
    state.watered += 1;
    return null;
  }

  /** Harvest a ready crop (or wildflower) into the inventory. */
  function harvest(plot) {
    if (plot.wildflower) {
      plot.wildflower = false;
      state.harvest.wildflower += 1;
      state.harvested += 1;
      note(`Memanen bunga liar (+${WILDFLOWER_SELL} koin saat dijual).`);
      return null;
    }
    if (!plot.crop) return 'Tidak ada tanaman di sini.';
    const crop = cropById(plot.crop);
    if (stageOf(plot) < 4) return `${crop.name} belum siap panen.`;
    plot.crop = null;
    plot.growth = 0;
    plot.moisture = 0.2;
    state.harvest[crop.id] += 1;
    state.harvested += 1;
    note(`Memanen ${crop.name}!`);
    return null;
  }

  /** Spray a pest off a plot so its crop can grow again. */
  function spray(plot) {
    if (!plot.pest) return 'Tidak ada hama di sini.';
    plot.pest = false;
    note('Hama disemprot, tanaman aman lagi.');
    return null;
  }

  /** Use `tool` on a plot, optionally with a seed id; returns a message or null. */
  function useTool(tool, plot, seedId) {
    if (!plot) return null;
    if (tool === 'shovel') return till(plot);
    if (tool === 'water') return water(plot);
    if (tool === 'harvest') return harvest(plot);
    if (tool === 'spray') return spray(plot);
    if (tool === 'seed') return plant(plot, seedId);
    return null;
  }

  /** Sell everything in the harvest inventory for coins. */
  function sellAll() {
    let total = 0;
    for (const crop of CROPS) {
      const count = state.harvest[crop.id];
      if (count > 0) {
        total += count * sellPriceOf(crop, state.day);
        state.harvest[crop.id] = 0;
      }
    }
    if (state.harvest.wildflower > 0) {
      total += state.harvest.wildflower * WILDFLOWER_SELL;
      state.harvest.wildflower = 0;
    }
    if (total === 0) return 'Keranjang panen masih kosong.';
    state.coins += total;
    state.earned += total;
    note(`Menjual panen: +${total} koin.`);
    return null;
  }

  /** Grow every crop one day, dry the soil, maybe invite a pest or a flower. */
  function endDay() {
    if (state.over) return EVENT_NONE;
    const weather = WEATHER[state.weather];
    for (const plot of state.plots) {
      plot.moisture = Math.max(0, Math.min(1, plot.moisture - weather.dryRate));
      if (plot.crop && !plot.pest && plot.moisture >= MOISTURE_TO_GROW) {
        const crop = cropById(plot.crop);
        plot.growth += (seasonGrowth(crop, state.day) * weather.growth) / crop.growDays;
        if (plot.growth > 1) plot.growth = 1;
      }
    }
    // A pest may settle on a random grown crop; a wildflower may sprout free.
    if (chance(random, PEST_CHANCE_PER_DAY)) {
      const grown = state.plots.filter((p) => p.crop && stageOf(p) >= 1);
      if (grown.length > 0) {
        const victim = pickOne(random, grown);
        victim.pest = true;
        note('Hama datang! Semprot sebelum tanaman layu.');
      }
    }
    if (chance(random, WILDFLOWER_CHANCE_PER_DAY)) {
      const free = state.plots.filter((p) => p.tilled && !p.crop && !p.wildflower);
      if (free.length > 0) pickOne(random, free).wildflower = true;
    }
    state.day += 1;
    state.dayJustEnded = true;
    if (state.day > TOTAL_DAYS) {
      state.over = true;
      state.won = state.coins >= WIN_TARGET_COINS;
      note(state.won ? 'Musim selesai — target tercapai!' : 'Musim selesai — target belum tercapai.');
      return state.won ? EVENT_WIN : EVENT_GAME_OVER;
    }
    state.weather = rollWeather();
    if (state.weather === WEATHER_RAINY) {
      for (const plot of state.plots) if (plot.tilled) plot.moisture = 1;
      note('Hujan turun, semua bedengan basah.');
    }
    return EVENT_DAY_DONE;
  }

  /** Start over with the same seed: a fresh garden on day one. */
  function reset() {
    state.day = 1;
    state.coins = START_COINS;
    state.earned = 0;
    state.harvested = 0;
    state.planted = 0;
    state.watered = 0;
    state.weather = WEATHER_SUNNY;
    state.plots = [];
    for (let index = 0; index < GRID_COLS * GRID_ROWS; index += 1) state.plots.push(freshPlot());
    for (const crop of CROPS) state.harvest[crop.id] = 0;
    state.harvest.wildflower = 0;
    state.log = [];
    state.over = false;
    state.won = false;
    state.dayJustEnded = false;
  }

  return { state, note, rollWeather, plotAt, useTool, sellAll, endDay, reset };
}

/** Growth stage (0..4) of a plot's crop from its 0..1 growth value. */
export function stageOf(plot) {
  if (!plot.crop) return STAGE_SEED;
  if (plot.growth >= 1) return 4;
  if (plot.growth >= 0.75) return 3;
  if (plot.growth >= 0.45) return 2;
  if (plot.growth > 0) return 1;
  return 0;
}

/** How many plots currently hold a ready-to-harvest crop. */
export function readyCount(state) {
  return state.plots.filter((p) => p.crop && stageOf(p) === 4).length;
}

/** How many plots currently carry a pest. */
export function pestCount(state) {
  return state.plots.filter((p) => p.pest).length;
}

/** Coins the harvest inventory would fetch if sold right now. */
export function harvestValue(state) {
  let total = 0;
  for (const crop of CROPS) total += state.harvest[crop.id] * sellPriceOf(crop, state.day);
  total += state.harvest.wildflower * WILDFLOWER_SELL;
  return total;
}

/** A random unused plot index, for the autopilot's planting. */
export function randomFreePlot(state, random) {
  const free = [];
  state.plots.forEach((plot, index) => {
    if (plot.tilled && !plot.crop && !plot.wildflower) free.push(index);
  });
  if (free.length === 0) return -1;
  return free[intBetween(random, 0, free.length - 1)];
}
