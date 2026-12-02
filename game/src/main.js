// Boot and the one loop: clicks and keys are read every frame, the world
// advances when the player ends a day, and the renderer paints what is
// there. The game moves between four screens: title, play, paused and
// season over. The watering can is the default tool, so the first screenshot
// already shows it in hand.
//
// ?seed=N fixes the weather and pest pattern. ?shot=start|play|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.

import { BEST_KEY, CROPS, STEP, TOOL_HARVEST, TOOL_SHOVEL, TOOL_SPRAY, TOOL_WATER } from './config.js';
import { createRandom } from './random.js';
import { EVENT_GAME_OVER, EVENT_WIN, createWorld, harvestValue, readyCount } from './world.js';
import { ACTION_CONFIRM, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE, ACTION_SELL, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, endDayRect, plotIndexAt, sellRect, seedRect, toolRect } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

/** Read the best coins total ever reached, stored in this browser. */
function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

/** Remember a new best coins total in this browser. */
function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit.
  }
}

/** Stage one screenshot scene, paint it twice and flag it ready. */
function runShot(name) {
  const scene = stageShot(name, world);
  const ui = {
    tool: TOOL_WATER,
    seedId: CROPS[1].id,
    best: scene.best,
    muted: true,
    mouse: { x: 620, y: 300, inside: true },
  };
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, ui);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

/** The interactive game: title, play, pause and season over. */
function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let tool = TOOL_WATER;
  let seedId = CROPS[1].id;
  let muted = false;

  /** Announce screen changes for screen readers (and the status line). */
  function announce(message) {
    status.textContent = message;
  }

  /** Begin a fresh season from day one. */
  function startGame() {
    world.reset();
    tool = TOOL_WATER;
    seedId = CROPS[1].id;
    screen = SCREEN_PLAY;
    announce('Berkebun! Cangkul bedengan, tanam benih, siram setiap hari.');
  }

  /** The season ended: keep the best total and play the right sound. */
  function endSeason(won) {
    screen = SCREEN_OVER;
    if (world.state.coins > best) {
      best = world.state.coins;
      saveBest(best);
    }
    audio.play(won ? 'win' : 'lose');
    announce(won ? `Menang! ${world.state.coins} koin.` : `Musim berakhir dengan ${world.state.coins} koin.`);
  }

  /** Handle one click: panels first, then a plot under the cursor. */
  function handleClick(point) {
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const tools = [TOOL_WATER, TOOL_SHOVEL, TOOL_HARVEST, TOOL_SPRAY];
    for (let index = 0; index < tools.length; index += 1) {
      const rect = toolRect(index);
      if (point.x >= rect.x && point.x < rect.x + rect.w && point.y >= rect.y && point.y < rect.y + rect.h) {
        tool = tools[index];
        seedId = null;
        audio.play('select');
        return;
      }
    }
    for (let index = 0; index < CROPS.length; index += 1) {
      const rect = seedRect(index);
      if (point.x >= rect.x && point.x < rect.x + rect.w && point.y >= rect.y && point.y < rect.y + rect.h) {
        seedId = CROPS[index].id;
        tool = 'seed';
        audio.play('select');
        return;
      }
    }
    const end = endDayRect();
    if (point.x >= end.x && point.x < end.x + end.w && point.y >= end.y && point.y < end.y + end.h) {
      endDay();
      return;
    }
    const sell = sellRect();
    if (point.x >= sell.x && point.x < sell.x + sell.w && point.y >= sell.y && point.y < sell.y + sell.h) {
      sellHarvest();
      return;
    }
    const plotIndex = plotIndexAt(point.x, point.y);
    if (plotIndex < 0) return;
    const plot = world.state.plots[plotIndex];
    const message = world.useTool(tool, plot, seedId);
    if (message) {
      world.note(message);
      return;
    }
    if (tool === 'water') audio.play('water');
    else if (tool === 'shovel') audio.play('till');
    else if (tool === 'harvest') audio.play('harvest');
    else if (tool === 'spray') audio.play('spray');
    else if (tool === 'seed') audio.play('plant');
  }

  /** End the day: grow crops, roll weather, maybe meet a pest. */
  function endDay() {
    if (screen !== SCREEN_PLAY) return;
    const event = world.endDay();
    audio.play('day');
    if (event & EVENT_WIN) endSeason(true);
    else if (event & EVENT_GAME_OVER) endSeason(false);
    else announce(`Hari ${world.state.day} — ${readyCount(world.state)} tanaman siap panen.`);
  }

  /** Sell the harvest inventory for coins. */
  function sellHarvest() {
    if (screen !== SCREEN_PLAY) return;
    if (harvestValue(world.state) <= 0) {
      world.note('Keranjang panen masih kosong.');
      return;
    }
    world.sellAll();
    audio.play('coin');
  }

  /** One frame: actions, clicks, then paint. */
  function frame() {
    requestAnimationFrame(frame);
    const { actions, seedIndex, tool: keyTool } = input.takeActions();
    if (actions & ACTION_MUTE) {
      muted = audio.toggleMute();
    }
    if (seedIndex >= 0 && seedIndex < CROPS.length) {
      seedId = CROPS[seedIndex].id;
      tool = 'seed';
    }
    if (keyTool) {
      tool = keyTool;
      seedId = null;
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Lanjut berkebun.');
      } else if (screen === SCREEN_PLAY) endDay();
    } else if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Jeda.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Lanjut berkebun.');
      }
    }
    if (actions & ACTION_SELL) sellHarvest();
    if (actions & ACTION_END_DAY) endDay();
    for (const point of input.takeClicks()) handleClick(point);
    renderer.draw(world.state, screen, { tool, seedId, best, muted, mouse: input.mouse });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    }
  });

  announce('Kebun Ceria. Klik atau tekan Spasi untuk mulai.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
