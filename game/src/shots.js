// Screenshot scenes behind ?shot=start|play|end. Each scene plays the real
// rules forward from a fresh garden for a fixed number of days, steered by a
// simple autopilot (till every bed, plant the season's best seed, water the
// dry beds, harvest what is ripe, spray pests, sell the harvest), so the
// frame is what a real game looks like and the same seed always gives the
// same frame. The cover shows the title over a young garden; play shows a
// busy mid-season garden; end shows the finished season.

import { CROPS, SEASONS, TOOL_HARVEST, TOOL_SHOVEL, TOOL_SPRAY, TOOL_WATER } from './config.js';
import { dayInSeason, readyCount, seasonOf, stageOf } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Days the autopilot plays before the play and end scenes are taken. */
const PLAY_DAYS = 9;
const END_DAYS = 28;

/** The cheapest seed that pays back fastest for the current season. */
function bestSeedForSeason(day) {
  const season = seasonOf(day);
  let best = CROPS[0];
  let bestScore = -Infinity;
  for (const crop of CROPS) {
    const seasonBonus = crop.favSeason === season ? 1.5 : 1.0;
    const score = (crop.sellPrice / crop.growDays) * seasonBonus - crop.seedCost * 0.2;
    if (score > bestScore) {
      bestScore = score;
      best = crop;
    }
  }
  return best;
}

/** One autopilot day: till, plant, water, harvest, spray, sell, end day. */
function autopilotDay(world) {
  const { state } = world;
  // Till every untilled bed first.
  state.plots.forEach((plot, index) => {
    if (!plot.tilled) world.useTool(TOOL_SHOVEL, plot, null);
  });
  // Harvest anything ripe before it is watered again.
  state.plots.forEach((plot) => {
    if (plot.crop && stageOf(plot) === 4) world.useTool(TOOL_HARVEST, plot, null);
    if (plot.wildflower) world.useTool(TOOL_HARVEST, plot, null);
  });
  // Spray every pest away.
  state.plots.forEach((plot) => {
    if (plot.pest) world.useTool(TOOL_SPRAY, plot, null);
  });
  // Plant the season's best seed on most free beds, but rotate a third of
  // them through the other crops, so the garden shows several crops at
  // several stages instead of one monoculture.
  const seed = bestSeedForSeason(state.day);
  state.plots.forEach((plot, index) => {
    if (plot.tilled && !plot.crop && !plot.wildflower) {
      const pick = index % 3 === 2 ? CROPS[(index + state.day) % CROPS.length] : seed;
      world.useTool('seed', plot, pick.id);
    }
  });
  // Water every bed that is not damp yet.
  state.plots.forEach((plot) => {
    if (plot.tilled && plot.moisture < 0.6) world.useTool(TOOL_WATER, plot, null);
  });
  world.sellAll();
  world.endDay();
}

/** Play `days` autopilot days from a fresh garden. */
function playDays(world, days) {
  for (let day = 0; day < days; day += 1) {
    if (world.state.over) break;
    autopilotDay(world);
  }
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    // Start: a young garden — most beds tilled and planted a few days in, so
    // the title card sits over crops at several growth stages. The staged
    // garden starts with extra coins so every bed can take a seed.
    world.state.coins = 150;
    world.state.plots.forEach((plot, index) => {
      if (index % 4 !== 3) world.useTool(TOOL_SHOVEL, plot, null);
    });
    world.state.plots.forEach((plot, index) => {
      if (plot.tilled) world.useTool('seed', plot, CROPS[index % CROPS.length].id);
    });
    world.state.plots.forEach((plot) => world.useTool(TOOL_WATER, plot, null));
    world.endDay();
    world.endDay();
    world.state.plots.forEach((plot) => {
      if (plot.tilled && plot.moisture < 0.6) world.useTool(TOOL_WATER, plot, null);
    });
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    playDays(world, PLAY_DAYS);
    // Water once more so the moisture strips read clearly in the frame.
    world.state.plots.forEach((plot) => {
      if (plot.tilled && plot.moisture < 0.6) world.useTool(TOOL_WATER, plot, null);
    });
    return { screen: SCREEN_PLAY, best: world.state.earned };
  }
  playDays(world, END_DAYS);
  return { screen: SCREEN_OVER, best: Math.max(world.state.coins, world.state.earned) };
}
