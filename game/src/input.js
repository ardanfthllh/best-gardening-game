// Keyboard and mouse input: the canvas listens, queues every click and key
// press, and the main loop takes them once a frame so nothing is missed or
// handled twice. Coordinates are canvas pixels, scaled for the canvas size.

// Action bits the main loop reads from the input queue.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_SELL = 8;
export const ACTION_MUTE = 16;

/** Keys that select a seed by its number in the seed shop (1..5). */
const SEED_KEYS = ['1', '2', '3', '4', '5'];

/** Build the input handler on `canvas`; returns the queues and live mouse. */
export function createInput(canvas) {
  const clicks = [];
  const keys = [];
  const mouse = { x: -1, y: -1, inside: false };

  /** Convert a pointer event to canvas pixels, whatever the page scale. */
  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const point = toCanvas(event);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('click', (event) => {
    clicks.push(toCanvas(event));
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.push(event.key.toLowerCase());
    if (event.key === ' ') event.preventDefault();
  });

  /** All clicks since the last call, oldest first; the queue is emptied. */
  function takeClicks() {
    return clicks.splice(0, clicks.length);
  }

  /** All key presses since the last call, oldest first; emptied as taken. */
  function takeKeys() {
    return keys.splice(0, keys.length);
  }

  /**
   * Turn queued keys into action bits plus a seed/tool choice, for one frame:
   * Space/Enter confirms or ends the day, P pauses, M mutes, J sells the
   * harvest, digits pick a seed, C/S/H/X pick a tool.
   */
  function takeActions() {
    const pressed = takeKeys();
    let actions = 0;
    let seedIndex = -1;
    let tool = null;
    for (const key of pressed) {
      if (key === ' ' || key === 'enter') actions |= ACTION_CONFIRM;
      else if (key === 'e') actions |= ACTION_END_DAY;
      else if (key === 'p' || key === 'escape') actions |= ACTION_PAUSE;
      else if (key === 'm') actions |= ACTION_MUTE;
      else if (key === 'j') actions |= ACTION_SELL;
      else if (SEED_KEYS.includes(key)) seedIndex = Number.parseInt(key, 10) - 1;
      else if (key === 'c') tool = 'water';
      else if (key === 's') tool = 'shovel';
      else if (key === 'h') tool = 'harvest';
      else if (key === 'x') tool = 'spray';
    }
    return { actions, seedIndex, tool };
  }

  return { mouse, takeClicks, takeKeys, takeActions };
}
