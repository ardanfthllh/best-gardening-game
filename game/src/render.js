// The renderer: everything the player sees, painted on one canvas — the sky
// and lawn, the beds with crops at every growth stage, the watering can that
// follows the mouse, the tool and seed panels, the season calendar, the
// harvest inventory and the title / pause / season-end screens.
//
// Screens the game moves between.
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

// Layout: the fixed regions of the 1280x800 canvas, in pixels.
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 64 },
  leftPanel: { x: 8, y: 72, w: 264, h: 720 },
  garden: { x: 288, y: 76, w: 700, h: 612 },
  rightPanel: { x: 1004, y: 72, w: 268, h: 720 },
  help: { x: 288, y: 700, w: 700, h: 88 },
};

import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CROPS,
  DAYS_PER_SEASON,
  GRID_COLS,
  GRID_ROWS,
  SEASONS,
  STAGE_NAMES,
  TOOL_NAMES,
  TOTAL_DAYS,
  WEATHER,
  WIN_TARGET_COINS,
} from './config.js';
import { dayInSeason, harvestValue, pestCount, readyCount, seasonOf, sellPriceOf, stageOf } from './world.js';

/** Plot size and gap inside the garden region. */
const PLOT_GAP = 12;
const PLOT_W = (LAYOUT.garden.w - (GRID_COLS - 1) * PLOT_GAP) / GRID_COLS;
const PLOT_H = (LAYOUT.garden.h - (GRID_ROWS - 1) * PLOT_GAP) / GRID_ROWS;

/** The rectangle of one plot, by its index in the plots array. */
export function plotRect(index) {
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  return {
    x: LAYOUT.garden.x + col * (PLOT_W + PLOT_GAP),
    y: LAYOUT.garden.y + row * (PLOT_H + PLOT_GAP),
    w: PLOT_W,
    h: PLOT_H,
  };
}

/** The plot index under canvas point (x, y), or -1 when it is not a plot. */
export function plotIndexAt(x, y) {
  for (let index = 0; index < GRID_COLS * GRID_ROWS; index += 1) {
    const rect = plotRect(index);
    if (x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h) return index;
  }
  return -1;
}

/** Rows of the left panel: 4 tool rows, then 5 seed rows, then 2 buttons. */
export function toolRect(index) {
  return { x: 20, y: 148 + index * 46, w: 240, h: 40 };
}
export function seedRect(index) {
  return { x: 20, y: 386 + index * 46, w: 240, h: 40 };
}
export function endDayRect() {
  return { x: 20, y: 632, w: 240, h: 46 };
}
export function sellRect() {
  return { x: 20, y: 686, w: 240, h: 46 };
}

/** True when canvas point (x, y) is inside a rectangle. */
function inside(x, y, rect) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

/** A rounded-rectangle path, for panels, plots and buttons. */
function roundRect(ctx, x, y, w, h, radius) {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A tiny leaf drawn at (x, y), rotated `angle`, in `color`. */
function drawLeaf(ctx, x, y, angle, length, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -length / 2, length * 0.28, length / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draw one crop at growth stage 0..4, centred at (x, y), size `size`. */
function drawCrop(ctx, crop, stage, x, y, size) {
  const leaf = crop.leaf;
  const fruit = crop.fruit;
  if (stage === 0) {
    // Seeds: three dots in the soil.
    ctx.fillStyle = '#6d4c41';
    for (const offset of [-size * 0.22, 0, size * 0.22]) {
      ctx.beginPath();
      ctx.arc(x + offset, y + size * 0.12, size * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // Stem.
  ctx.strokeStyle = crop.stem;
  ctx.lineWidth = Math.max(2, size * 0.06);
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.2);
  ctx.lineTo(x, y - size * (stage >= 3 ? 0.42 : 0.25));
  ctx.stroke();
  if (stage === 1) {
    drawLeaf(ctx, x, y - size * 0.1, -0.7, size * 0.3, leaf);
    drawLeaf(ctx, x, y - size * 0.1, 0.7, size * 0.3, leaf);
    return;
  }
  // Bushy leaves for growing and older plants.
  const leaves = stage >= 3 ? 6 : 4;
  for (let index = 0; index < leaves; index += 1) {
    const angle = -Math.PI / 2 + ((index - (leaves - 1) / 2) / leaves) * Math.PI * 1.1;
    drawLeaf(ctx, x, y - size * 0.05, angle + Math.PI / 2, size * (stage === 2 ? 0.34 : 0.42), leaf);
  }
  if (stage >= 3) {
    // Buds, then fruit: coloured circles the player learns to spot.
    const fruits = stage === 4 ? 5 : 3;
    for (let index = 0; index < fruits; index += 1) {
      const angle = (index / fruits) * Math.PI * 2 - Math.PI / 2;
      const fx = x + Math.cos(angle) * size * 0.3;
      const fy = y - size * 0.12 + Math.sin(angle) * size * 0.16;
      ctx.fillStyle = stage === 4 ? fruit : '#aed581';
      ctx.beginPath();
      ctx.arc(fx, fy, size * (stage === 4 ? 0.13 : 0.08), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (stage === 4) {
    // Ready sparkles so a ripe crop is obvious at a glance.
    ctx.fillStyle = '#fff176';
    for (const [sx, sy] of [[-0.42, -0.42], [0.42, -0.5], [0.45, 0.1]]) {
      ctx.beginPath();
      ctx.arc(x + sx * size, y + sy * size, size * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Draw a small wildflower on a plot. */
function drawWildflower(ctx, x, y, size) {
  ctx.strokeStyle = '#2e7d32';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.2);
  ctx.lineTo(x, y - size * 0.2);
  ctx.stroke();
  ctx.fillStyle = '#ba68c8';
  for (let index = 0; index < 5; index += 1) {
    const angle = (index / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(angle) * size * 0.14, y - size * 0.2 + Math.sin(angle) * size * 0.14, size * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffeb3b';
  ctx.beginPath();
  ctx.arc(x, y - size * 0.2, size * 0.08, 0, Math.PI * 2);
  ctx.fill();
}

/** Draw a pest bug (two dark dots with legs) and a warning badge. */
function drawPest(ctx, x, y, size) {
  ctx.fillStyle = '#3e2723';
  ctx.beginPath();
  ctx.arc(x - size * 0.14, y, size * 0.09, 0, Math.PI * 2);
  ctx.arc(x + size * 0.14, y + size * 0.06, size * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d32f2f';
  ctx.beginPath();
  ctx.arc(x + size * 0.42, y - size * 0.42, size * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${Math.round(size * 0.26)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', x + size * 0.42, y - size * 0.4);
}

/** Draw the watering can held at the mouse, with droplets over a plot. */
function drawWateringCan(ctx, x, y, hoveringPlot) {
  ctx.save();
  ctx.translate(x, y);
  // Can body.
  ctx.fillStyle = '#0288d1';
  roundRect(ctx, -16, -8, 34, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#0277bd';
  ctx.fillRect(-16, 10, 34, 5);
  // Spout.
  ctx.strokeStyle = '#0288d1';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(16, 2);
  ctx.lineTo(30, -8);
  ctx.stroke();
  ctx.fillStyle = '#4fc3f7';
  ctx.beginPath();
  ctx.arc(31, -9, 5, 0, Math.PI * 2);
  ctx.fill();
  // Handle.
  ctx.strokeStyle = '#01579b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-18, 3, 9, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  if (hoveringPlot) {
    ctx.fillStyle = 'rgba(79, 195, 247, 0.9)';
    for (const [dx, dy] of [[34, 4], [40, 14], [30, 20]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Build the canvas renderer and return its draw function. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  /** The top bar: title, day and season, weather, coins and target. */
  function drawTopBar(state) {
    const season = SEASONS[seasonOf(state.day)];
    ctx.fillStyle = '#33691e';
    ctx.fillRect(0, 0, CANVAS_WIDTH, 64);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('🌻 Kebun Ceria', 20, 33);
    ctx.font = '20px sans-serif';
    ctx.textAlign = 'center';
    // After the last day the day counter stays at 28, the season's last day.
    const shownDay = Math.min(state.day, TOTAL_DAYS);
    ctx.fillText(
      `${season.emoji} ${season.name} · Hari ${shownDay}/${TOTAL_DAYS} (hari ke-${dayInSeason(shownDay)} dari ${DAYS_PER_SEASON})`,
      640,
      33,
    );
    const weather = WEATHER[state.weather];
    ctx.textAlign = 'right';
    ctx.fillText(
      `${weather.emoji} ${weather.name}   💰 ${state.coins} / ${WIN_TARGET_COINS}`,
      1260,
      33,
    );
    // Target progress bar under the coins.
    const barW = 220;
    const barX = 1260 - barW;
    const progress = Math.min(1, state.coins / WIN_TARGET_COINS);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    roundRect(ctx, barX, 48, barW, 9, 4);
    ctx.fill();
    ctx.fillStyle = '#ffeb3b';
    roundRect(ctx, barX, 48, barW * progress, 9, 4);
    ctx.fill();
  }

  /** One plot: soil, moisture, crop, wildflower, pest and hover outline. */
  function drawPlot(state, index, hoverIndex, selectedTool) {
    const plot = state.plots[index];
    const rect = plotRect(index);
    const hovered = index === hoverIndex;
    ctx.fillStyle = plot.tilled ? (plot.moisture > 0.5 ? '#5d4037' : '#8d6e63') : '#7cb342';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
    ctx.fill();
    if (plot.tilled) {
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 2;
      for (let line = 1; line <= 3; line += 1) {
        const y = rect.y + (rect.h / 4) * line;
        ctx.beginPath();
        ctx.moveTo(rect.x + 8, y);
        ctx.lineTo(rect.x + rect.w - 8, y);
        ctx.stroke();
      }
      // Moisture strip along the bottom of the plot.
      ctx.fillStyle = 'rgba(3, 169, 244, 0.55)';
      ctx.fillRect(rect.x + 6, rect.y + rect.h - 10, (rect.w - 12) * plot.moisture, 4);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.font = '15px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🌱 rumput — cangkul dulu', rect.x + rect.w / 2, rect.y + rect.h / 2);
    }
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2 + 8;
    if (plot.wildflower) drawWildflower(ctx, cx, cy, rect.h * 0.42);
    if (plot.crop) {
      const crop = CROPS.find((c) => c.id === plot.crop);
      if (crop) drawCrop(ctx, crop, stageOf(plot), cx, cy, rect.h * 0.5);
    }
    // The pest sits in the plot's bottom-right corner so it never covers
    // the stage label at the top-left.
    if (plot.pest) drawPest(ctx, rect.x + rect.w - 20, rect.y + rect.h - 24, 34);
    if (plot.crop) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const crop = CROPS.find((c) => c.id === plot.crop);
      const stage = stageOf(plot);
      ctx.fillText(`${crop ? crop.emoji : ''} ${STAGE_NAMES[stage]}`, rect.x + 8, rect.y + 6);
    }
    if (hovered) {
      ctx.strokeStyle = selectedTool === 'harvest' && plot.crop && stageOf(plot) === 4 ? '#ffeb3b' : '#ffffff';
      ctx.lineWidth = 3;
      roundRect(ctx, rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, 10);
      ctx.stroke();
    }
  }

  /** The left panel: tools, seeds, and the End Day / Sell buttons. */
  function drawLeftPanel(state, ui) {
    const panel = LAYOUT.leftPanel;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 14);
    ctx.fill();
    ctx.fillStyle = '#33691e';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('🧰 Perkakas  (klik / tombol)', 20, 84);
    const toolIcons = { water: '🚿', shovel: '⛏️', harvest: '🧺', spray: '🧴' };
    const tools = ['water', 'shovel', 'harvest', 'spray'];
    tools.forEach((tool, index) => {
      const rect = toolRect(index);
      const selected = ui.tool === tool;
      ctx.fillStyle = selected ? '#c8e6c9' : '#f1f8e9';
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = '#33691e';
        ctx.lineWidth = 2;
        roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
        ctx.stroke();
      }
      ctx.fillStyle = '#212121';
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const key = tool === 'water' ? 'C' : tool === 'shovel' ? 'S' : tool === 'harvest' ? 'H' : 'X';
      ctx.fillText(`${toolIcons[tool]} ${TOOL_NAMES[tool]}  [${key}]`, rect.x + 10, rect.y + rect.h / 2);
    });
    ctx.fillStyle = '#33691e';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('🌱 Benih — klik, lalu tanam', 20, 352);
    CROPS.forEach((crop, index) => {
      const rect = seedRect(index);
      const selected = ui.seedId === crop.id;
      const afford = state.coins >= crop.seedCost;
      ctx.fillStyle = selected ? '#fff9c4' : '#fffde7';
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = '#f9a825';
        ctx.lineWidth = 2;
        roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
        ctx.stroke();
      }
      ctx.fillStyle = afford ? '#212121' : '#9e9e9e';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const fav = crop.favSeason !== null ? `  ★ ${SEASONS[crop.favSeason].name}` : '';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(`${index + 1}. ${crop.emoji} ${crop.name}${fav}`, rect.x + 10, rect.y + 13);
      ctx.font = '13px sans-serif';
      ctx.fillText(
        `${crop.seedCost} koin · ${crop.growDays} hari · jual ${sellPriceOf(crop, state.day)} koin`,
        rect.x + 10,
        rect.y + 30,
      );
    });
    const endRect = endDayRect();
    ctx.fillStyle = '#2e7d32';
    roundRect(ctx, endRect.x, endRect.y, endRect.w, endRect.h, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⏭  Akhiri Hari  [Spasi]', endRect.x + endRect.w / 2, endRect.y + endRect.h / 2);
    const sell = sellRect();
    const value = harvestValue(state);
    ctx.fillStyle = value > 0 ? '#f9a825' : '#bdbdbd';
    roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 10);
    ctx.fill();
    ctx.fillStyle = value > 0 ? '#4e342e' : '#616161';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`💰  Jual Panen  [J]  (+${value})`, sell.x + sell.w / 2, sell.y + sell.h / 2);
  }

  /** The right panel: the season calendar, the harvest inventory, the log. */
  function drawRightPanel(state) {
    const panel = LAYOUT.rightPanel;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 14);
    ctx.fill();
    ctx.fillStyle = '#33691e';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('📅 Kalender Musim', 1016, 84);
    // 28 day cells in 7 columns: season bands show which crop is favoured.
    const cellW = 32;
    const cellH = 30;
    const originX = 1016;
    const originY = 112;
    for (let day = 1; day <= TOTAL_DAYS; day += 1) {
      const col = (day - 1) % DAYS_PER_SEASON;
      const row = Math.floor((day - 1) / DAYS_PER_SEASON);
      const x = originX + col * (cellW + 4);
      const y = originY + row * (cellH + 4);
      const season = SEASONS[seasonOf(day)];
      ctx.fillStyle = day < state.day ? '#e0e0e0' : season.sky;
      roundRect(ctx, x, y, cellW, cellH, 6);
      ctx.fill();
      if (day === state.day) {
        ctx.strokeStyle = '#d32f2f';
        ctx.lineWidth = 3;
        roundRect(ctx, x, y, cellW, cellH, 6);
        ctx.stroke();
      }
      ctx.fillStyle = day < state.day ? '#9e9e9e' : '#212121';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(day), x + cellW / 2, y + cellH / 2);
    }
    ctx.fillStyle = '#616161';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Favorit musim: 🌸Stroberi ☀️Tomat🌽 🍂Labu', 1016, 258);
    ctx.fillText('Kotak merah = hari ini.', 1016, 276);
    ctx.fillText('Tanaman favorit tumbuh 1,5x, jual +25%.', 1016, 294);
    ctx.fillStyle = '#33691e';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('🧺 Inventaris Panen', 1016, 322);
    let y = 350;
    ctx.font = '16px sans-serif';
    for (const crop of CROPS) {
      const count = state.harvest[crop.id];
      ctx.fillStyle = '#212121';
      ctx.fillText(`${crop.emoji} ${crop.name}: ${count} × ${sellPriceOf(crop, state.day)} koin`, 1016, y);
      y += 26;
    }
    ctx.fillText(`🌸 Bunga liar: ${state.harvest.wildflower} × 6 koin`, 1016, y);
    y += 34;
    ctx.fillStyle = '#33691e';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('📋 Catatan Kebun', 1016, y);
    y += 28;
    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#424242';
    for (const line of state.log) {
      ctx.fillText(line.length > 34 ? `${line.slice(0, 34)}…` : line, 1016, y);
      y += 22;
    }
    ctx.fillStyle = '#616161';
    ctx.font = '14px sans-serif';
    ctx.fillText(`Siap panen: ${readyCount(state)}  ·  Hama: ${pestCount(state)}`, 1016, 700);
    ctx.fillText(`Ditanam: ${state.planted}  ·  Disiram: ${state.watered}`, 1016, 722);
    ctx.fillText(`Dipanen: ${state.harvested}  ·  Total jual: ${state.earned}`, 1016, 744);
  }

  /** The help strip under the garden: controls at a glance. */
  function drawHelp() {
    const help = LAYOUT.help;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    roundRect(ctx, help.x, help.y, help.w, help.h, 12);
    ctx.fill();
    ctx.fillStyle = '#33691e';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Cara main', help.x + 14, help.y + 10);
    ctx.fillStyle = '#424242';
    ctx.font = '15px sans-serif';
    ctx.fillText('1. Cangkul bedengan  2. Pilih benih, klik bedengan untuk menanam  3. Siram dengan gembor', help.x + 14, help.y + 34);
    ctx.fillText('4. Panen saat tanaman berbunga & berbuah  5. Jual panen, kejar 800 koin sebelum hari ke-28!', help.x + 14, help.y + 56);
    ctx.fillText('Tikus tanah? Bukan — hama! Semprot dengan 🧴. Hujan menyiram gratis.  [P] jeda  [M] suara', help.x + 14, help.y + 76 - 4);
  }

  /** The title screen: the garden behind a welcome card. */
  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(27, 94, 32, 0.55)';
    ctx.fillRect(0, 64, CANVAS_WIDTH, CANVAS_HEIGHT - 64);
    ctx.fillStyle = '#fffde7';
    roundRect(ctx, 340, 180, 600, 380, 20);
    ctx.fill();
    ctx.strokeStyle = '#33691e';
    ctx.lineWidth = 3;
    roundRect(ctx, 340, 180, 600, 380, 20);
    ctx.stroke();
    ctx.fillStyle = '#33691e';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('🌻 Kebun Ceria 🌻', 640, 210);
    ctx.fillStyle = '#424242';
    ctx.font = '20px sans-serif';
    ctx.fillText('Berkebun selama 28 hari, empat musim.', 640, 272);
    ctx.fillText('Tanam, siram, panen, jual — dan raih 800 koin!', 640, 302);
    ctx.font = '17px sans-serif';
    ctx.fillText('Cangkul → tanam benih → siram tiap hari → panen → jual.', 640, 342);
    ctx.fillText('Awas hama! Tanaman musim favorit tumbuh lebih cepat.', 640, 368);
    ctx.fillStyle = '#2e7d32';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('▶  Klik atau tekan Spasi untuk mulai', 640, 420);
    ctx.fillStyle = '#757575';
    ctx.font = '16px sans-serif';
    if (best > 0) ctx.fillText(`Rekor koin terbaik: ${best}`, 640, 462);
    else ctx.fillText('Klik di mana saja untuk mulai berkebun.', 640, 462);
    ctx.fillText('Kontrol: mouse + tombol 1–5, C, S, H, X, Spasi, P, M', 640, 492);
  }

  /** Pause overlay. */
  function drawPaused() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, 64, CANVAS_WIDTH, CANVAS_HEIGHT - 64);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⏸  Jeda — tekan P untuk lanjut', 640, 400);
  }

  /** The season-end screen: win or lose, with the season's totals. */
  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(27, 94, 32, 0.6)';
    ctx.fillRect(0, 64, CANVAS_WIDTH, CANVAS_HEIGHT - 64);
    ctx.fillStyle = '#fffde7';
    roundRect(ctx, 340, 170, 600, 400, 20);
    ctx.fill();
    ctx.strokeStyle = state.won ? '#f9a825' : '#757575';
    ctx.lineWidth = 3;
    roundRect(ctx, 340, 170, 600, 400, 20);
    ctx.stroke();
    ctx.fillStyle = state.won ? '#ef6c00' : '#616161';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(state.won ? '🏆 Panen Raya Berhasil!' : '🥀 Musim Berakhir', 640, 200);
    ctx.fillStyle = '#424242';
    ctx.font = '20px sans-serif';
    ctx.fillText(
      state.won
        ? `Kamu meraih ${state.coins} koin — melewati target ${WIN_TARGET_COINS}!`
        : `Kamu meraih ${state.coins} koin dari target ${WIN_TARGET_COINS}. Coba lagi!`,
      640,
      262,
    );
    ctx.font = '18px sans-serif';
    ctx.fillText(`🌱 Ditanam: ${state.planted}   💧 Disiram: ${state.watered}   🧺 Dipanen: ${state.harvested}`, 640, 312);
    ctx.fillText(`💰 Total penjualan: ${state.earned} koin   ·   Rekor: ${best} koin`, 640, 342);
    ctx.fillStyle = '#2e7d32';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('▶  Klik atau tekan Spasi untuk main lagi', 640, 410);
    ctx.fillStyle = '#757575';
    ctx.font = '16px sans-serif';
    ctx.fillText('Tips: tanam sesuai musim favorit — Stroberi di Semi, Tomat & Jagung di Panas, Labu di Gugur.', 640, 462);
    ctx.fillText('Siram setiap hari dan semprot hama secepatnya agar panen maksimal.', 640, 492);
  }

  /**
   * Paint one frame. `ui` carries the selected tool and seed, the best score,
   * the mute flag and the live mouse position for the watering can.
   */
  function draw(state, screen, ui) {
    const season = SEASONS[seasonOf(Math.min(state.day, TOTAL_DAYS))];
    // Sky and lawn: the season tints the ground, the panels stay readable.
    ctx.fillStyle = season.sky;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = season.ground;
    ctx.fillRect(0, 64, CANVAS_WIDTH, CANVAS_HEIGHT - 64);
    // A few wildflowers dot the lawn at the canvas corners, outside the panels.
    drawWildflower(ctx, 283, 788, 14);
    drawWildflower(ctx, 996, 788, 14);
    // Fence around the garden beds.
    ctx.strokeStyle = '#8d6e63';
    ctx.lineWidth = 4;
    ctx.strokeRect(LAYOUT.garden.x - 8, LAYOUT.garden.y - 8, LAYOUT.garden.w + 16, LAYOUT.garden.h + 16);
    drawTopBar(state);
    const hoverIndex = ui.mouse.inside ? plotIndexAt(ui.mouse.x, ui.mouse.y) : -1;
    for (let index = 0; index < state.plots.length; index += 1) {
      drawPlot(state, index, hoverIndex, ui.tool);
    }
    drawLeftPanel(state, ui);
    drawRightPanel(state);
    drawHelp();
    // The watering can rides in the player's hand while the tool is picked.
    if (screen === SCREEN_PLAY && ui.tool === 'water' && ui.mouse.inside) {
      drawWateringCan(ctx, ui.mouse.x, ui.mouse.y, hoverIndex >= 0);
    }
    if (screen === SCREEN_TITLE) drawTitle(state, ui.best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, ui.best);
    // Mute badge, bottom-right corner.
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(ui.muted ? '🔇 suara mati [M]' : '🔊 suara nyala [M]', 1272, 794);
  }

  return { draw, plotIndexAt };
}
